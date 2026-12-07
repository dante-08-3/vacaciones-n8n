// API de vacaciones: sustituye a los nodos de Postgres del flujo de n8n.
// Sin dependencias externas (solo Node.js).
const http = require("http");
const fs = require("fs");
const path = require("path");

const PORT = process.env.PORT || 3000;
const API_KEY = process.env.API_KEY || ""; // si se define, se exige el header x-api-key
const DATA_FILE = process.env.DATA_FILE || path.join(__dirname, "data", "empleados.json");

// ---------- almacenamiento ----------
function cargar() {
  try {
    return JSON.parse(fs.readFileSync(DATA_FILE, "utf8"));
  } catch {
    // Primer arranque: se toma la semilla de la variable SEED_JSON o de seed.json
    let semilla = [];
    try {
      semilla = process.env.SEED_JSON
        ? JSON.parse(process.env.SEED_JSON)
        : JSON.parse(fs.readFileSync(path.join(__dirname, "seed.json"), "utf8"));
    } catch {}
    guardar(semilla);
    return semilla;
  }
}
function guardar(lista) {
  fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true });
  fs.writeFileSync(DATA_FILE, JSON.stringify(lista, null, 2));
}
const norm = (e) => String(e || "").trim().toLowerCase();

// ---------- utilidades http ----------
function responder(res, status, body) {
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type, x-api-key",
    "Access-Control-Allow-Methods": "GET, POST, PUT, PATCH, DELETE, OPTIONS",
  });
  res.end(JSON.stringify(body));
}
function leerBody(req) {
  return new Promise((ok) => {
    let d = "";
    req.on("data", (c) => (d += c));
    req.on("end", () => {
      try { ok(d ? JSON.parse(d) : {}); } catch { ok(null); }
    });
  });
}

// ---------- rutas ----------
const server = http.createServer(async (req, res) => {
  if (req.method === "OPTIONS") return responder(res, 204, {});
  const url = new URL(req.url, "http://x");
  const partes = url.pathname.split("/").filter(Boolean).map(decodeURIComponent);

  if (partes.length === 0) {
    return responder(res, 200, {
      api: "vacaciones-api",
      rutas: [
        "GET    /empleados",
        "GET    /empleados/:email",
        "POST   /empleados            {nombre, email, dias_vacaciones}",
        "PUT    /empleados/:email     {nombre?, dias_vacaciones?}",
        "PATCH  /empleados/:email/descontar  {dias}",
        "DELETE /empleados/:email",
      ],
    });
  }
  if (partes[0] === "health") return responder(res, 200, { ok: true });
  if (partes[0] !== "empleados") return responder(res, 404, { error: "Ruta no encontrada" });

  if (API_KEY && req.headers["x-api-key"] !== API_KEY)
    return responder(res, 401, { error: "Falta o es incorrecto el header x-api-key" });

  const lista = cargar();
  const email = partes[1] ? norm(partes[1]) : null;
  const idx = email ? lista.findIndex((e) => norm(e.email) === email) : -1;

  // GET /empleados
  if (req.method === "GET" && !email) return responder(res, 200, lista);

  // GET /empleados/:email
  if (req.method === "GET" && email && partes.length === 2) {
    if (idx < 0) return responder(res, 404, { error: "Empleado no encontrado", email });
    return responder(res, 200, lista[idx]);
  }

  // POST /empleados
  if (req.method === "POST" && !email) {
    const b = await leerBody(req);
    if (!b || !b.email) return responder(res, 400, { error: "Se requiere email" });
    if (lista.some((e) => norm(e.email) === norm(b.email)))
      return responder(res, 409, { error: "Ese email ya existe" });
    const nuevo = {
      id: lista.reduce((m, e) => Math.max(m, e.id || 0), 0) + 1,
      nombre: b.nombre || "",
      email: norm(b.email),
      dias_vacaciones: Number(b.dias_vacaciones) || 0,
    };
    lista.push(nuevo);
    guardar(lista);
    return responder(res, 201, nuevo);
  }

  // PUT /empleados/:email
  if (req.method === "PUT" && email && partes.length === 2) {
    if (idx < 0) return responder(res, 404, { error: "Empleado no encontrado", email });
    const b = await leerBody(req);
    if (!b) return responder(res, 400, { error: "JSON inválido" });
    if (b.nombre !== undefined) lista[idx].nombre = b.nombre;
    if (b.dias_vacaciones !== undefined) lista[idx].dias_vacaciones = Number(b.dias_vacaciones);
    guardar(lista);
    return responder(res, 200, lista[idx]);
  }

  // PATCH /empleados/:email/descontar
  if (req.method === "PATCH" && email && partes[2] === "descontar") {
    if (idx < 0) return responder(res, 404, { error: "Empleado no encontrado", email });
    const b = await leerBody(req);
    const dias = Number(b && b.dias);
    if (!dias || dias < 0) return responder(res, 400, { error: "dias debe ser un número positivo" });
    if (dias > lista[idx].dias_vacaciones)
      return responder(res, 400, { error: "No tiene suficientes días", disponibles: lista[idx].dias_vacaciones });
    lista[idx].dias_vacaciones -= dias;
    guardar(lista);
    return responder(res, 200, { ...lista[idx], dias_descontados: dias });
  }

  // DELETE /empleados/:email
  if (req.method === "DELETE" && email && partes.length === 2) {
    if (idx < 0) return responder(res, 404, { error: "Empleado no encontrado", email });
    const [borrado] = lista.splice(idx, 1);
    guardar(lista);
    return responder(res, 200, borrado);
  }

  responder(res, 405, { error: "Método no permitido" });
});

server.listen(PORT, () => console.log(`vacaciones-api escuchando en puerto ${PORT}`));
