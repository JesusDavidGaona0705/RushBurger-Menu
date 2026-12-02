// Datos del menú de RushBurger (39 productos).
// Fuente: index.html del sitio original. Los precios son números en pesos colombianos (COP).
//
// Campos: id, categoria, grupo (solo Bebidas), nombre, descripcion, precio, imagen (ruta o null), etiquetas
//   imagen: null  -> se muestra un placeholder "Foto pendiente" (el original cargaba esa foto de otro sitio).
//   fit: "contain" -> para fotos verticales de botellas/latas, se muestran completas en vez de recortadas.
//
// DUDAS PENDIENTES DEL DUEÑO (se dejaron tal cual a propósito):
//   - Coca-Cola Litro y Medio a $8.000 (las demás de litro y medio cuestan $7.000).
//   - Patacón Coloso lleva "salsa rosada" (los demás patacones llevan salsa tártara).
//   - El nombre "Tropikrunch" (la foto original se llama "Tropikunch").
//
// ETIQUETAS DE EJEMPLO: "Más pedido" está puesta en Burger Sencilla, Salchipapa a la Francesa y
// Patacón Ranchero SOLO como ejemplo. El dueño debe confirmar cuáles son realmente los más pedidos.

export const CATEGORIAS = [
  { id: 'hamburguesas', nombre: 'Hamburguesas', nota: 'Todas nuestras hamburguesas incluyen porción de papas a la francesa.' },
  { id: 'perros', nombre: 'Perros Calientes' },
  { id: 'salchipapas', nombre: 'Salchipapas' },
  { id: 'patacones', nombre: 'Patacones' },
  { id: 'picadas', nombre: 'Picadas y demás' },
  { id: 'bebidas', nombre: 'Bebidas', grupos: ['Personales', 'Grupales'] },
];

const MAS_PEDIDO = 'Más pedido'; // ejemplo, ver comentario arriba

export const PRODUCTOS = [
  // ---- Hamburguesas ----
  { id: 'burger-sencilla', categoria: 'hamburguesas', nombre: 'Burger Sencilla', descripcion: 'La clásica de la casa con ingredientes frescos y nuestras salsas clásicas.', precio: 15000, imagen: 'img/burger_sencilla.webp', etiquetas: [MAS_PEDIDO] },
  { id: 'burger-mixta', categoria: 'hamburguesas', nombre: 'Burger Mixta', descripcion: 'Combinación perfecta de carne de res y pollo para un sabor único.', precio: 19000, imagen: 'img/burger_mixta.webp', etiquetas: [] },
  { id: 'burger-doble-carne', categoria: 'hamburguesas', nombre: 'Burger Doble Carne', descripcion: 'Para los que no se conforman. Doble porción de nuestra carne.', precio: 20000, imagen: 'img/burger_doble_carne.webp', etiquetas: [] },
  { id: 'burger-pollo', categoria: 'hamburguesas', nombre: 'Burger de Pollo', descripcion: 'Pechuga de pollo a la plancha, jugosa y llena de sabor.', precio: 15000, imagen: 'img/burger_pollo.webp', etiquetas: [] },

  // ---- Perros Calientes ----
  { id: 'perro-sencillo', categoria: 'perros', nombre: 'Perro Sencillo', descripcion: 'Salchicha en pan suave con nuestras salsas clásicas.', precio: 6000, imagen: 'img/perro_sencillo.webp', etiquetas: [] },
  { id: 'perro-doble-salchicha', categoria: 'perros', nombre: 'Perro Doble Salchicha', descripcion: 'Doble sabor, doble placer. ¡No te quedes con hambre!', precio: 7000, imagen: 'img/perro_doble_salchicha.webp', etiquetas: [] },
  { id: 'perro-carne', categoria: 'perros', nombre: 'Perro con Carne', descripcion: 'Deliciosa carne desmechada sobre nuestra salchicha especial.', precio: 10000, imagen: 'img/perro_carne.webp', etiquetas: [] },
  { id: 'perro-pollo', categoria: 'perros', nombre: 'Perro con Pollo', descripcion: 'Jugoso pollo desmechado para una combinación irresistible.', precio: 10000, imagen: 'img/perro_pollo.webp', etiquetas: [] },

  // ---- Salchipapas ----
  { id: 'salchipapa-francesa', categoria: 'salchipapas', nombre: 'Salchipapa a la Francesa', descripcion: 'Papas a la francesa crujientes con salchicha y salsas clásicas.', precio: 15000, imagen: 'img/salchipapa_francesa.webp', etiquetas: [MAS_PEDIDO] },
  { id: 'salchipapa-criolla', categoria: 'salchipapas', nombre: 'Salchipapa Papa Criolla', descripcion: 'El sabor de nuestra tierra con papa criolla amarilla, salchicha, queso y vegetales.', precio: 17000, imagen: 'img/salchipapa_amarilla.webp', etiquetas: [] },
  { id: 'salchipollo-francesa', categoria: 'salchipapas', nombre: 'Salchipollo a la Francesa', descripcion: 'Papas a la francesa con pollo desmechado, salchicha, queso y vegetales.', precio: 21000, imagen: 'img/salchipollo_papa_francesa.webp', etiquetas: [] },
  { id: 'salchipollo-criolla', categoria: 'salchipapas', nombre: 'Salchipollo Papa Criolla', descripcion: 'La combinación perfecta con papa criolla, pollo, salchicha, queso y vegetales.', precio: 23000, imagen: 'img/salchipollo_papa_amarilla.webp', etiquetas: [] },
  { id: 'choripapa', categoria: 'salchipapas', nombre: 'Choripapa', descripcion: 'Papas crujientes acompañadas de chorizo criollo ahumado y queso.', precio: 23000, imagen: 'img/choripapa.webp', etiquetas: [] },
  { id: 'choripollo', categoria: 'salchipapas', nombre: 'Choripollo', descripcion: 'Deliciosa combinación de papas, pollo desmechado y auténticos chorizos criollos ahumados.', precio: 30000, imagen: null, etiquetas: [] },

  // ---- Patacones ----
  { id: 'patacon-campesino', categoria: 'patacones', nombre: 'Patacón Campesino', descripcion: 'Vegetales, pollo desmechado, queso fundido, maíz, huevos de codorniz, salsa tártara.', precio: 25000, imagen: 'img/patacon_campesino.webp', etiquetas: [] },
  { id: 'patacon-ranchero', categoria: 'patacones', nombre: 'Patacón Ranchero', descripcion: 'Carne desmechada, pico de gallo, queso fundido, chorizo santarrosano, tocineta, salsa tártara.', precio: 30000, imagen: 'img/patacon_ranchero.webp', etiquetas: [MAS_PEDIDO] },
  { id: 'patacon-mixto', categoria: 'patacones', nombre: 'Patacón Mixto', descripcion: 'Pollo, carne, chorizo, queso fundido, salsa tártara.', precio: 30000, imagen: 'img/patacon_mixto.webp', etiquetas: [] },
  { id: 'patacon-tropikrunch', categoria: 'patacones', nombre: 'Patacón Tropikrunch', descripcion: 'Pollo, salchicha ranchera premium, maíz, queso fundido, salsa tártara.', precio: 27000, imagen: 'img/patacon_tropikunch.webp', etiquetas: [] },
  { id: 'patacon-pataki', categoria: 'patacones', nombre: 'Patacón Pataki', descripcion: 'Pollo, queso fundido, maíz, chorizo santarrosano, salsa tártara.', precio: 25000, imagen: 'img/patacon_pataki.webp', etiquetas: [] },
  { id: 'patacon-coloso', categoria: 'patacones', nombre: 'Patacón Coloso', descripcion: 'Pollo, huevos de codorniz, queso fundido, salchicha ranchera, tocineta, salsa rosada.', precio: 25000, imagen: 'img/patacon_coloso.webp', etiquetas: [] },
  { id: 'patacon-burger', categoria: 'patacones', nombre: 'Patacón Burger', descripcion: 'Para los que desean una hamburguesa, pero al estilo patacón: no lleva croqueta de carne, sino carne desmechada.', precio: 16000, imagen: 'img/patacon_burger.webp', etiquetas: [] },

  // ---- Picadas y demás ----
  { id: 'alitas-bbq', categoria: 'picadas', nombre: 'Alitas a la BBQ', descripcion: 'Jugosas alitas bañadas en nuestra salsa BBQ, con papas fritas.', precio: 14000, imagen: 'img/alitas.webp', etiquetas: [] },
  { id: 'costillas-bbq', categoria: 'picadas', nombre: 'Costillas a la BBQ', descripcion: 'Tiernas costillas de cerdo bañadas en salsa BBQ, con papa frita.', precio: 15000, imagen: 'img/costillas.webp', etiquetas: [] },
  { id: 'canastas-platano', categoria: 'picadas', nombre: 'Canastas de Plátano', descripcion: 'Carne desmechada, queso, pico de gallo y salsa tártara sobre canastas de patacón.', precio: 18000, imagen: 'img/canastas_platano.webp', etiquetas: [] },
  { id: 'maicito', categoria: 'picadas', nombre: 'Maicito', descripcion: 'Maíz, queso fundido, pollo desmechado, tocineta, chorizo, salsa tártara.', precio: 25000, imagen: 'img/maicito.webp', etiquetas: [] },
  { id: 'picada-2', categoria: 'picadas', nombre: 'Picada (2 personas)', descripcion: 'Una selección de nuestras mejores carnes de cerdo, pechuga de pollo y acompañantes como salchicha y chorizo, para compartir.', precio: 40000, imagen: 'img/picada_de_40.webp', etiquetas: ['Para 2'] },
  { id: 'picada-3', categoria: 'picadas', nombre: 'Picada (3 personas)', descripcion: 'Más grande, para que nadie se quede con ganas. ¡Ideal para grupos!', precio: 50000, imagen: 'img/picada_de_50.webp', etiquetas: ['Para 3'] },

  // ---- Bebidas: Personales ----
  { id: 'coca-cola-400', categoria: 'bebidas', grupo: 'Personales', nombre: 'Coca Cola 400 ml', descripcion: 'La clásica para acompañar tu comida.', precio: 4000, imagen: 'img/coca_personal.webp', fit: 'contain', etiquetas: [] },
  { id: 'postobon-500', categoria: 'bebidas', grupo: 'Personales', nombre: 'Postobón 500 ml', descripcion: 'Elige tu sabor favorito.', precio: 3500, imagen: 'img/postobon_personal.webp', etiquetas: [] },
  { id: 'quatro-400', categoria: 'bebidas', grupo: 'Personales', nombre: 'Quatro 400 ml', descripcion: 'El sabor original de la toronja, pero más refrescante.', precio: 3500, imagen: null, etiquetas: [] },
  { id: 'jugo-hit-500', categoria: 'bebidas', grupo: 'Personales', nombre: 'Jugo Hit 500 ml', descripcion: 'Refrescante jugo de frutas.', precio: 3000, imagen: null, etiquetas: [] },
  { id: 'agua-pool-600', categoria: 'bebidas', grupo: 'Personales', nombre: 'Agua Pool 600 ml', descripcion: 'Para hidratarte.', precio: 2000, imagen: null, etiquetas: [] },
  { id: 'cerveza-poker', categoria: 'bebidas', grupo: 'Personales', nombre: 'Cerveza Poker 269 ml', descripcion: 'El amigo que une a los amigos.', precio: 5000, imagen: null, etiquetas: [] },
  { id: 'cerveza-aguila', categoria: 'bebidas', grupo: 'Personales', nombre: 'Cerveza Águila 269 ml', descripcion: 'La cerveza que celebra lo que somos.', precio: 5000, imagen: 'img/aguila.webp', fit: 'contain', etiquetas: [] },

  // ---- Bebidas: Grupales ----
  { id: 'coca-cola-1500', categoria: 'bebidas', grupo: 'Grupales', nombre: 'Coca Cola Litro y Medio', descripcion: 'Para compartir en la mesa.', precio: 8000, imagen: 'img/coca_litro_y_medio.webp', fit: 'contain', etiquetas: [] },
  { id: 'postobon-1500', categoria: 'bebidas', grupo: 'Grupales', nombre: 'Postobón Litro y Medio', descripcion: 'El sabor que te gusta, en tamaño grande.', precio: 7000, imagen: null, etiquetas: [] },
  { id: 'jugo-hit-1500', categoria: 'bebidas', grupo: 'Grupales', nombre: 'Jugo Hit Litro y Medio', descripcion: 'Jugo de frutas para toda la familia.', precio: 7000, imagen: 'img/jugo_hit_litro_y_medio.webp', etiquetas: [] },
  { id: 'pony-malta-1500', categoria: 'bebidas', grupo: 'Grupales', nombre: 'Pony Malta Litro y Medio', descripcion: 'La bebida de los campeones, para compartir.', precio: 7000, imagen: 'img/pony_malta_litro_y_medio.webp', etiquetas: [] },
  { id: 'quatro-1500', categoria: 'bebidas', grupo: 'Grupales', nombre: 'Quatro Litro y Medio', descripcion: 'El clásico que nunca pasa de moda.', precio: 7000, imagen: 'img/quatro_litro_y_medio.webp', etiquetas: [] },
];

export const CONTACTO = {
  telefono: '321 291 5763',
  telefonoTel: '+573212915763',
  whatsapp: '573212915763',
  costoDomicilio: 1000,
};
