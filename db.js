/**
 * Ferrex DB — almacén JSON persistente atómico (base de datos funcional)
 * Archivo: data/ferrex.json
 */
const fs = require("fs");
const path = require("path");

const DB_PATH = path.join(__dirname, "data", "ferrex.json");
const LOCK_PATH = DB_PATH + ".lock";

function seed() {
  const ahora = Date.now();
  const dia = 86400000;
  const productos = [
    { id: 1, nombre: 'Tornillos 1"', categoria: "Tornillería", precio: 0.8, stock: 5, minimo: 20 },
    { id: 2, nombre: "Martillo 10 oz", categoria: "Herramienta", precio: 145, stock: 18, minimo: 5 },
    { id: 3, nombre: "Cemento 50 kg", categoria: "Construcción", precio: 235, stock: 6, minimo: 15 },
    { id: 4, nombre: "Pintura vinílica 4 L", categoria: "Pintura", precio: 420, stock: 2, minimo: 5 },
    { id: 5, nombre: 'Clavos 2"', categoria: "Tornillería", precio: 0.5, stock: 150, minimo: 50 },
    { id: 6, nombre: 'Disco de corte 4 1/2"', categoria: "Herramienta", precio: 38, stock: 4, minimo: 10 },
    { id: 7, nombre: 'Taladro 3/8"', categoria: "Herramienta", precio: 890, stock: 1, minimo: 5 },
    { id: 8, nombre: "Cable calibre 12 (m)", categoria: "Eléctrico", precio: 14, stock: 120, minimo: 40 },
  ];
  const movs = [
    [9, "Entrada", 1, 100, "Ferretera del Norte"],
    [8, "Salida", 2, 3, "Venta"],
    [6, "Entrada", 3, 20, "Ferretera del Norte"],
    [4, "Salida", 4, 5, "Venta"],
    [3, "Entrada", 5, 200, "Ferretera del Norte"],
    [2, "Salida", 8, 30, "Venta"],
    [1, "Salida", 6, 6, "Uso interno"],
    [0, "Entrada", 8, 50, "Electro Sinaloa"],
  ].map((m, i) => {
    const ts = ahora - m[0] * dia - i * 60000;
    return {
      id: i + 1,
      ts,
      tipo: m[1],
      productoId: m[2],
      producto: productos[m[2] - 1].nombre,
      cantidad: m[3],
      nota: m[4],
    };
  });
  return {
    usuarios: [
      { id: 1, usuario: "admin", clave: "1234", nombre: "Administrador" },
      { id: 2, usuario: "cajero", clave: "1234", nombre: "Cajero" },
    ],
    productos,
    movimientos: movs,
    proveedores: [
      { id: 1, nombre: "Ferretera del Norte", contacto: "Luis Ramírez", telefono: "669 555 0101" },
      { id: 2, nombre: "Pinturas y Más", contacto: "Ana Torres", telefono: "669 555 0102" },
      { id: 3, nombre: "Electro Sinaloa", contacto: "Marco Beltrán", telefono: "669 555 0103" },
    ],
    _seq: { productos: 8, movimientos: 8, proveedores: 3, usuarios: 2 },
  };
}

function ensureDir() {
  fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
}

function load() {
  ensureDir();
  if (!fs.existsSync(DB_PATH)) {
    const data = seed();
    save(data);
    return data;
  }
  try {
    return JSON.parse(fs.readFileSync(DB_PATH, "utf8"));
  } catch (e) {
    console.error("Error leyendo DB, reseeding:", e.message);
    const data = seed();
    save(data);
    return data;
  }
}

function save(data) {
  ensureDir();
  const tmp = DB_PATH + ".tmp." + process.pid;
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2), "utf8");
  fs.renameSync(tmp, DB_PATH);
}

function nextId(data, key) {
  if (!data._seq) data._seq = {};
  data._seq[key] = (data._seq[key] || 0) + 1;
  return data._seq[key];
}

let cache = null;

function get() {
  if (!cache) cache = load();
  return cache;
}

function persist() {
  if (cache) save(cache);
}

function reset() {
  cache = seed();
  save(cache);
  return cache;
}

module.exports = { get, persist, reset, nextId, seed };
