// store.js - Capa de datos de pedidos de RushBurger (PROTOTIPO).
//
// API (todo asíncrono, devuelve Promesas, así el resto de la app no cambia al pasar a Firebase):
//   createOrder(order)              -> Promise<pedido>   crea un pedido (estado "recibido")
//   subscribeOrders(cb)             -> unsubscribe()     cb(listaDePedidos) ahora y en cada cambio
//   subscribeOrder(id, cb)          -> unsubscribe()     cb(pedido|null) ahora y en cada cambio
//   updateOrderStatus(id, estado)   -> Promise<pedido>   cambia el estado
//   getActiveOrderId()              -> string|null       pedido que el cliente está siguiendo (síncrono, es local)
//   setActiveOrderId(id|null)       -> void
//   seedDemoOrders()                -> Promise<number>   crea pedidos de ejemplo para el panel
//   clearOrders()                   -> Promise<void>     borra todos los pedidos (solo prototipo)
//   checkPin(pin) / isPanelUnlocked() / unlockPanel() / lockPanel()
//
// IMPLEMENTACIÓN DE PROTOTIPO
//   Los pedidos viven en localStorage ("rb_orders") y los cambios se avisan entre pestañas del MISMO
//   navegador con BroadcastChannel (y el evento "storage" como respaldo). Sirve para demostrar el
//   flujo menú <-> panel en una sola computadora. NO sirve en producción: un cliente en su celular y
//   el panel en la cocina son navegadores distintos y no comparten localStorage.
//
// CÓMO PASAR A FIREBASE FIRESTORE (no implementado aquí)
//   1. Cargar el SDK modular de Firebase (v10+) por módulos ES desde la CDN de gstatic y hacer
//      initializeApp({...}) con la configuración del proyecto. Con `getFirestore()`:
//   2. createOrder(order)            -> addDoc(collection(db, 'orders'), { ...order, estado: 'recibido',
//                                       creadoEn: serverTimestamp() }); el número de pedido diario se
//                                       asigna con una transacción (runTransaction) sobre un documento
//                                       "counters/AAAA-MM-DD", o con una Cloud Function.
//   3. subscribeOrders(cb)           -> onSnapshot(query(collection(db, 'orders'), orderBy('creadoEn', 'desc')),
//                                       snap => cb(snap.docs.map(d => ({ id: d.id, ...d.data() }))))
//   4. subscribeOrder(id, cb)        -> onSnapshot(doc(db, 'orders', id), d => cb(d.exists() ? { id: d.id, ...d.data() } : null))
//   5. updateOrderStatus(id, estado) -> updateDoc(doc(db, 'orders', id), { estado, actualizadoEn: serverTimestamp() })
//   6. getActiveOrderId/setActiveOrderId se quedan en localStorage (es solo del dispositivo del cliente).
//   7. Reglas de seguridad de Firestore: cualquiera puede crear un pedido y leer SOLO el suyo por id;
//      solo el dueño autenticado puede listar todos y cambiar estados.
//   8. checkPin() desaparece: el panel usa Firebase Auth (signInWithEmailAndPassword) y las reglas
//      verifican request.auth.
//
// ---------------------------------------------------------------------------------------------
// PIN DEL PANEL - ATENCIÓN: ESTO NO ES SEGURIDAD REAL.
//   El PIN está escrito aquí, en un archivo público que cualquiera puede leer en el navegador.
//   Solo evita que un cliente curioso entre por error al panel. En producción se REEMPLAZA por
//   Firebase Auth (inicio de sesión del dueño) y por reglas de Firestore en el servidor.
// ---------------------------------------------------------------------------------------------
const PANEL_PIN = '1234';

// ---------------------------------------------------------------------------------------------
// CANAL DE PEDIDOS (lo lee app.js)
//   "whatsapp": el botón "Enviar pedido" abre WhatsApp del dueño con el pedido escrito. No se guarda
//               nada en este archivo ni hay seguimiento de estado. Es lo que se usa mientras no exista
//               Firebase, porque un pedido guardado en el celular del cliente nunca llega a la cocina.
//   "panel":    el pedido se guarda con createOrder() y el cliente ve el seguimiento (Recibido,
//               Preparando...). Requiere Firebase y que alguien actualice el estado desde el panel.
//   Para cambiar de modo basta con cambiar este valor.
// ---------------------------------------------------------------------------------------------
export const ORDER_CHANNEL = 'whatsapp'; // 'whatsapp' | 'panel'

export const ESTADOS = ['recibido', 'preparando', 'listo', 'entregado'];
export const ESTADO_NOMBRE = {
  recibido: 'Recibido',
  preparando: 'Preparando',
  listo: 'Listo',
  entregado: 'Entregado',
  cancelado: 'Cancelado',
};

const K_ORDERS = 'rb_orders';
const K_ACTIVE = 'rb_active_order';
const K_SEQ = 'rb_order_seq';
const K_PANEL = 'rb_panel_ok';
const CHANNEL = 'rb-orders';

const listeners = new Set();
let channel = null;
try { channel = new BroadcastChannel(CHANNEL); } catch { channel = null; }

function readOrders() {
  try {
    const raw = localStorage.getItem(K_ORDERS);
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

function writeOrders(list) {
  try {
    localStorage.setItem(K_ORDERS, JSON.stringify(list));
  } catch (e) {
    console.warn('No se pudo guardar en localStorage', e);
  }
  notifyLocal();
  try { channel && channel.postMessage({ t: 'orders' }); } catch { /* sin canal */ }
}

function notifyLocal() {
  const list = readOrders();
  listeners.forEach((fn) => {
    try { fn(list); } catch (e) { console.error(e); }
  });
}

// Cambios que vienen de otras pestañas.
if (channel) channel.onmessage = () => notifyLocal();
window.addEventListener('storage', (e) => {
  if (e.key === K_ORDERS || e.key === null) notifyLocal();
});

function dayKey(ms = Date.now()) {
  const d = new Date(ms);
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

function nextNumber() {
  let seq = { dia: dayKey(), n: 0 };
  try {
    const raw = JSON.parse(localStorage.getItem(K_SEQ) || 'null');
    if (raw && raw.dia === seq.dia) seq = raw;
  } catch { /* contador nuevo */ }
  seq.n += 1;
  try { localStorage.setItem(K_SEQ, JSON.stringify(seq)); } catch { /* ignorar */ }
  return seq.n;
}

function newId() {
  return 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

export function isSameDay(ms, ref = Date.now()) {
  return dayKey(ms) === dayKey(ref);
}

export async function createOrder(order, opts = {}) {
  const now = opts.creadoEn || Date.now();
  const items = (order.items || []).map((i) => ({
    id: i.id, nombre: i.nombre, precio: i.precio, cantidad: i.cantidad, nota: i.nota || '',
  }));
  const subtotal = items.reduce((s, i) => s + i.precio * i.cantidad, 0);
  const domicilio = order.tipo === 'domicilio' ? Number(order.domicilio || 0) : 0;
  const estado = opts.estado || 'recibido';
  const pedido = {
    id: newId(),
    numero: nextNumber(),
    tipo: order.tipo === 'domicilio' ? 'domicilio' : 'mesa',
    mesa: order.tipo === 'domicilio' ? null : Number(order.mesa) || null,
    cliente: {
      nombre: (order.cliente && order.cliente.nombre) || '',
      telefono: (order.cliente && order.cliente.telefono) || '',
      direccion: (order.cliente && order.cliente.direccion) || '',
    },
    items,
    subtotal,
    domicilio,
    total: subtotal + domicilio,
    estado,
    creadoEn: now,
    actualizadoEn: now,
    historial: [{ estado, en: now }],
  };
  writeOrders([...readOrders(), pedido]);
  return pedido;
}

export function subscribeOrders(cb) {
  const fn = (list) => cb(list.slice());
  listeners.add(fn);
  queueMicrotask(() => fn(readOrders()));
  return () => listeners.delete(fn);
}

export function subscribeOrder(id, cb) {
  const fn = (list) => cb(list.find((o) => o.id === id) || null);
  listeners.add(fn);
  queueMicrotask(() => fn(readOrders()));
  return () => listeners.delete(fn);
}

export async function updateOrderStatus(id, estado) {
  if (!ESTADO_NOMBRE[estado]) throw new Error('Estado no válido: ' + estado);
  const list = readOrders();
  const o = list.find((x) => x.id === id);
  if (!o) throw new Error('Pedido no encontrado');
  const now = Date.now();
  o.estado = estado;
  o.actualizadoEn = now;
  o.historial = [...(o.historial || []), { estado, en: now }];
  writeOrders(list);
  return o;
}

export function getActiveOrderId() {
  try { return localStorage.getItem(K_ACTIVE); } catch { return null; }
}

export function setActiveOrderId(id) {
  try {
    if (id) localStorage.setItem(K_ACTIVE, id);
    else localStorage.removeItem(K_ACTIVE);
  } catch { /* ignorar */ }
}

export async function clearOrders() {
  writeOrders([]);
  try { localStorage.removeItem(K_SEQ); } catch { /* ignorar */ }
}

// Pedidos de ejemplo para demostrar el tablero. Usa productos reales del menú.
export async function seedDemoOrders() {
  const { PRODUCTOS, CONTACTO } = await import('./menu-data.js');
  const byId = (id) => PRODUCTOS.find((p) => p.id === id);
  const it = (id, cantidad, nota = '') => {
    const p = byId(id);
    return { id: p.id, nombre: p.nombre, precio: p.precio, cantidad, nota };
  };
  const min = 60 * 1000;
  const now = Date.now();
  const demos = [
    { tipo: 'mesa', mesa: 3, cliente: { nombre: 'Laura' }, items: [it('burger-doble-carne', 2, 'sin cebolla'), it('coca-cola-400', 2)], hace: 22, estado: 'preparando' },
    { tipo: 'mesa', mesa: 7, cliente: {}, items: [it('picada-3', 1), it('cerveza-aguila', 3)], hace: 14, estado: 'preparando' },
    { tipo: 'domicilio', domicilio: CONTACTO.costoDomicilio, cliente: { nombre: 'Carlos Pérez', telefono: '3001234567', direccion: 'Calle 10 # 5-20, apto 301' }, items: [it('patacon-ranchero', 1, 'poca sal'), it('salchipapa-francesa', 1)], hace: 9, estado: 'listo' },
    { tipo: 'mesa', mesa: 1, cliente: { nombre: 'Andrés' }, items: [it('perro-doble-salchicha', 2), it('postobon-500', 2)], hace: 3, estado: 'recibido' },
    { tipo: 'domicilio', domicilio: CONTACTO.costoDomicilio, cliente: { nombre: 'Marta Ruiz', telefono: '3109876543', direccion: 'Carrera 4 # 12-08' }, items: [it('burger-mixta', 1, 'sin tomate'), it('alitas-bbq', 1)], hace: 1, estado: 'recibido' },
    { tipo: 'mesa', mesa: 5, cliente: {}, items: [it('choripapa', 1), it('agua-pool-600', 1)], hace: 48, estado: 'entregado' },
  ];
  for (const d of demos) {
    await createOrder(d, { creadoEn: now - d.hace * min, estado: d.estado });
  }
  return demos.length;
}

// ---- PIN del panel (ver advertencia arriba: NO es seguridad real) ----
export function checkPin(pin) {
  return String(pin).trim() === PANEL_PIN;
}
export function isPanelUnlocked() {
  try { return sessionStorage.getItem(K_PANEL) === '1'; } catch { return false; }
}
export function unlockPanel() {
  try { sessionStorage.setItem(K_PANEL, '1'); } catch { /* ignorar */ }
}
export function lockPanel() {
  try { sessionStorage.removeItem(K_PANEL); } catch { /* ignorar */ }
}
