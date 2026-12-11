/**
 * Ferrex · API + servidor estático
 * Base de datos JSON persistente 100% funcional
 */
const express = require("express");
const session = require("express-session");
const cors = require("cors");
const path = require("path");
const db = require("./db");

const PORT = process.env.PORT || 3000;
const app = express();

app.use(cors({ origin: true, credentials: true }));
app.use(express.json());
app.use(
  session({
    secret: "ferrex-secreto-inventario-2024",
    resave: false,
    saveUninitialized: false,
    cookie: { maxAge: 8 * 60 * 60 * 1000 },
  })
);

function requireAuth(req, res, next) {
  if (!req.session.user) return res.status(401).json({ error: "No autenticado" });
  next();
}

function fmtFecha(ts) {
  const d = new Date(ts);
  const pad = (n) => String(n).padStart(2, "0");
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
}

function mapMov(m) {
  return {
    id: m.id,
    ts: m.ts,
    fecha: fmtFecha(m.ts),
    tipo: m.tipo,
    productoId: m.productoId,
    producto: m.producto,
    cantidad: m.cantidad,
    nota: m.nota || "",
  };
}

// ---------- Auth ----------
app.post("/api/login", (req, res) => {
  const { usuario, clave } = req.body || {};
  if (!usuario || !clave) return res.status(400).json({ error: "Usuario y contraseña requeridos" });
  const data = db.get();
  const row = data.usuarios.find(
    (u) => u.usuario.toLowerCase() === String(usuario).trim().toLowerCase() && u.clave === clave
  );
  if (!row) return res.status(401).json({ error: "Usuario o contraseña incorrectos" });
  req.session.user = { id: row.id, usuario: row.usuario, nombre: row.nombre };
  res.json({ ok: true, nombre: row.nombre });
});

app.post("/api/logout", (req, res) => {
  req.session.destroy(() => res.json({ ok: true }));
});

app.get("/api/me", (req, res) => {
  if (!req.session.user) return res.status(401).json({ error: "No autenticado" });
  res.json(req.session.user);
});

// ---------- Productos ----------
app.get("/api/productos", requireAuth, (req, res) => {
  const data = db.get();
  res.json(data.productos.slice().sort((a, b) => a.nombre.localeCompare(b.nombre, "es")));
});

app.get("/api/productos/:id", requireAuth, (req, res) => {
  const p = db.get().productos.find((x) => x.id === +req.params.id);
  if (!p) return res.status(404).json({ error: "Producto no encontrado" });
  res.json(p);
});

app.post("/api/productos", requireAuth, (req, res) => {
  const { nombre, categoria, precio, stock, minimo } = req.body || {};
  if (!nombre || !String(nombre).trim()) return res.status(400).json({ error: "Nombre requerido" });
  const data = db.get();
  const nuevo = {
    id: db.nextId(data, "productos"),
    nombre: String(nombre).trim(),
    categoria: (categoria || "Sin categoría").trim(),
    precio: Number(precio) || 0,
    stock: Math.max(0, parseInt(stock, 10) || 0),
    minimo: Math.max(0, parseInt(minimo, 10) || 0),
  };
  data.productos.push(nuevo);
  db.persist();
  res.status(201).json(nuevo);
});

app.put("/api/productos/:id", requireAuth, (req, res) => {
  const data = db.get();
  const p = data.productos.find((x) => x.id === +req.params.id);
  if (!p) return res.status(404).json({ error: "Producto no encontrado" });
  const { nombre, categoria, precio, stock, minimo } = req.body || {};
  if (nombre != null) p.nombre = String(nombre).trim() || p.nombre;
  if (categoria != null) p.categoria = String(categoria).trim() || "Sin categoría";
  if (precio != null) p.precio = Number(precio) || 0;
  if (stock != null) p.stock = Math.max(0, parseInt(stock, 10) || 0);
  if (minimo != null) p.minimo = Math.max(0, parseInt(minimo, 10) || 0);
  // actualizar nombre en movimientos
  data.movimientos.forEach((m) => {
    if (m.productoId === p.id) m.producto = p.nombre;
  });
  db.persist();
  res.json(p);
});

app.delete("/api/productos/:id", requireAuth, (req, res) => {
  const data = db.get();
  const id = +req.params.id;
  const idx = data.productos.findIndex((x) => x.id === id);
  if (idx < 0) return res.status(404).json({ error: "Producto no encontrado" });
  const movs = data.movimientos.filter((m) => m.productoId === id).length;
  if (movs > 0) return res.status(400).json({ error: "No se puede eliminar: tiene movimientos registrados" });
  data.productos.splice(idx, 1);
  db.persist();
  res.json({ ok: true });
});

// ---------- Proveedores ----------
app.get("/api/proveedores", requireAuth, (req, res) => {
  res.json(db.get().proveedores.slice().sort((a, b) => a.nombre.localeCompare(b.nombre, "es")));
});

app.post("/api/proveedores", requireAuth, (req, res) => {
  const { nombre, contacto, telefono } = req.body || {};
  if (!nombre || !String(nombre).trim()) return res.status(400).json({ error: "Nombre de empresa requerido" });
  const data = db.get();
  const nuevo = {
    id: db.nextId(data, "proveedores"),
    nombre: String(nombre).trim(),
    contacto: (contacto || "").trim(),
    telefono: (telefono || "").trim(),
  };
  data.proveedores.push(nuevo);
  db.persist();
  res.status(201).json(nuevo);
});

app.put("/api/proveedores/:id", requireAuth, (req, res) => {
  const data = db.get();
  const p = data.proveedores.find((x) => x.id === +req.params.id);
  if (!p) return res.status(404).json({ error: "Proveedor no encontrado" });
  const { nombre, contacto, telefono } = req.body || {};
  if (nombre != null) p.nombre = String(nombre).trim() || p.nombre;
  if (contacto != null) p.contacto = String(contacto).trim();
  if (telefono != null) p.telefono = String(telefono).trim();
  db.persist();
  res.json(p);
});

app.delete("/api/proveedores/:id", requireAuth, (req, res) => {
  const data = db.get();
  const idx = data.proveedores.findIndex((x) => x.id === +req.params.id);
  if (idx < 0) return res.status(404).json({ error: "Proveedor no encontrado" });
  data.proveedores.splice(idx, 1);
  db.persist();
  res.json({ ok: true });
});

// ---------- Movimientos ----------
app.get("/api/movimientos", requireAuth, (req, res) => {
  let lista = db.get().movimientos.slice();
  if (req.query.tipo === "Entrada" || req.query.tipo === "Salida") {
    lista = lista.filter((m) => m.tipo === req.query.tipo);
  }
  lista.sort((a, b) => b.ts - a.ts);
  res.json(lista.map(mapMov));
});

app.post("/api/movimientos", requireAuth, (req, res) => {
  const { tipo, productoId, cantidad, nota } = req.body || {};
  if (!tipo || !["Entrada", "Salida"].includes(tipo)) {
    return res.status(400).json({ error: "Tipo debe ser Entrada o Salida" });
  }
  const cant = parseInt(cantidad, 10);
  if (!cant || cant <= 0) return res.status(400).json({ error: "Cantidad debe ser mayor a cero" });

  const data = db.get();
  const prod = data.productos.find((p) => p.id === +productoId);
  if (!prod) return res.status(404).json({ error: "Producto no encontrado" });

  if (tipo === "Salida" && cant > prod.stock) {
    return res.status(400).json({
      error: `No hay suficiente existencia de ${prod.nombre} (hay ${prod.stock})`,
    });
  }

  const delta = tipo === "Entrada" ? cant : -cant;
  prod.stock += delta;
  const ts = Date.now();
  const mov = {
    id: db.nextId(data, "movimientos"),
    ts,
    tipo,
    productoId: prod.id,
    producto: prod.nombre,
    cantidad: cant,
    nota: (nota || "").trim(),
  };
  data.movimientos.push(mov);
  db.persist();
  res.status(201).json(mapMov(mov));
});

// ---------- Resumen ----------
app.get("/api/resumen", requireAuth, (req, res) => {
  const data = db.get();
  const productos = data.productos;
  const totalUnidades = productos.reduce((s, p) => s + p.stock, 0);
  const valorInventario = productos.reduce((s, p) => s + p.stock * p.precio, 0);
  const bajos = productos
    .filter((p) => p.stock <= p.minimo)
    .sort((a, b) => a.stock / (a.minimo || 1) - b.stock / (b.minimo || 1));
  const ultimos = data.movimientos
    .slice()
    .sort((a, b) => b.ts - a.ts)
    .slice(0, 8)
    .map(mapMov);
  res.json({
    totalProductos: productos.length,
    totalUnidades,
    valorInventario,
    bajos,
    ultimos,
  });
});

// ---------- Reset ----------
app.post("/api/reset", requireAuth, (req, res) => {
  if (req.session.user.usuario.toLowerCase() !== "admin") {
    return res.status(403).json({ error: "Solo el administrador puede restablecer" });
  }
  db.reset();
  res.json({ ok: true });
});

// Estáticos
app.use(express.static(path.join(__dirname, "public")));
app.get("*", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

app.listen(PORT, () => {
  console.log(`\n🔧 Ferrex corriendo en http://localhost:${PORT}`);
  console.log(`   Usuario: admin / 1234   (también: cajero / 1234)`);
  console.log(`   Base de datos: data/ferrex.json\n`);
});
