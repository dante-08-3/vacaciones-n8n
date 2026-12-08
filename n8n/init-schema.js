// Crea el esquema de Postgres para n8n 1.x antes de arrancar (si no existe).
const paths = ["/usr/local/lib/node_modules/n8n", "/usr/local/lib/node_modules/n8n/node_modules/@n8n/db"];
let pg;
try { pg = require(require.resolve("pg", { paths })); } catch (e) { console.log("init-schema: pg no encontrado, se omite"); process.exit(0); }
const schema = process.env.DB_POSTGRESDB_SCHEMA;
if (!schema || process.env.DB_TYPE !== "postgresdb") process.exit(0);
const c = new pg.Client({
  host: process.env.DB_POSTGRESDB_HOST, port: process.env.DB_POSTGRESDB_PORT,
  database: process.env.DB_POSTGRESDB_DATABASE, user: process.env.DB_POSTGRESDB_USER,
  password: process.env.DB_POSTGRESDB_PASSWORD,
});
c.connect()
  .then(() => c.query(`CREATE SCHEMA IF NOT EXISTS "${schema.replace(/"/g, "")}"`))
  .then(() => { console.log("init-schema: esquema listo:", schema); return c.end(); })
  .catch((e) => { console.log("init-schema: error", e.message); process.exit(0); });
