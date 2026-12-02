/**
 * Arreglo de una sola vez: quita de la bodega lo que sumo el cierre del
 * tianguis del 2 de diciembre de 2026.
 *
 * Ese cierre regreso a bodega todo lo que el sistema tenia en el tianguis,
 * pero esas piezas no existen: la bodega quedo inflada. Aqui se resta de
 * la bodega exactamente lo que sumo el cierre en cada modelo. El tianguis
 * se queda en 0. No se borra nada del historial: en cada modelo queda una
 * "Correccion en bodega" que dice por que.
 *
 * No se tocan el 004 (ya lo corrigieron a mano ese dia) ni los modelos que
 * quedarian en negativo; esos se corrigen a mano con un conteo.
 *
 *   node scripts/deshacer-cierre-tianguis-2dic.mjs            solo ensena lo que haria
 *   node scripts/deshacer-cierre-tianguis-2dic.mjs --aplicar  respalda la base y lo hace
 *
 * Se corre desde la carpeta del sistema de bodega. La base se toma de
 * VENUS_DB, o de .env.local, o de data/venus.db, igual que el sistema.
 * Correrlo dos veces no resta dos veces.
 */
import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const RAIZ = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const APLICAR = process.argv.includes("--aplicar");

const DIA = "2026-12-02";
const NOTA_CIERRE = "Cierre del tianguis";
const NOTA = "Se quita lo que sumo el cierre del tianguis del 2-dic: esas piezas no existen";

/** 004 (ya corregido a mano) y los que quedarian en negativo. */
const SALTAR = new Map([
  [148, "004: ya lo corrigieron a mano el 2-dic"],
  [301, "VD 629"],
  [332, "VD 567"],
  [419, "VD 380"],
  [457, "VD 258"],
  [717, "VD 066"],
  [808, "VD 027"],
  [235, "PD 411"],
]);

function rutaDeLaBase() {
  if (process.env.VENUS_DB) return process.env.VENUS_DB;
  const env = path.join(RAIZ, ".env.local");
  if (fs.existsSync(env)) {
    for (const renglon of fs.readFileSync(env, "utf8").split(/\r?\n/)) {
      const m = renglon.match(/^\s*VENUS_DB\s*=\s*(.+?)\s*$/);
      if (m) return m[1].replace(/^["']|["']$/g, "");
    }
  }
  return path.join(RAIZ, "data", "venus.db");
}

const RUTA = rutaDeLaBase();
if (!fs.existsSync(RUTA)) {
  console.error(`No encontre la base en ${RUTA}`);
  process.exit(1);
}
console.log(`Base: ${RUTA}`);
console.log(APLICAR ? "Modo: APLICAR\n" : "Modo: solo ensenar (para hacerlo, agrega --aplicar)\n");

const db = new Database(RUTA, { readonly: !APLICAR, fileMustExist: true });
db.pragma("busy_timeout = 10000");

const delCierre = db
  .prepare(
    `SELECT m.id, m.codigo, m.existencia, m.en_tianguis, SUM(mv.cantidad) AS cierre
       FROM movimientos mv JOIN modelos m ON m.id = mv.modelo_id
      WHERE mv.tipo = 'retorno_tianguis' AND mv.nota = ?
        AND mv.fecha >= ? AND mv.fecha < date(?, '+1 day')
      GROUP BY m.id
      ORDER BY m.codigo`
  )
  .all(NOTA_CIERRE, DIA, DIA);

const yaHecho = db.prepare("SELECT 1 FROM movimientos WHERE modelo_id = ? AND nota = ? LIMIT 1");

const hacer = [];
const saltados = [];
for (const r of delCierre) {
  if (SALTAR.has(r.id)) saltados.push([r, SALTAR.get(r.id)]);
  else if (yaHecho.get(r.id, NOTA)) saltados.push([r, "ya se habia quitado antes"]);
  else if (r.existencia - r.cierre < 0) saltados.push([r, `quedaria en ${r.existencia - r.cierre}`]);
  else hacer.push(r);
}

console.log(`El cierre del ${DIA} toco ${delCierre.length} modelos.`);
console.log(`Se quitan de bodega: ${hacer.length} modelos, ${hacer.reduce((s, r) => s + r.cierre, 0)} piezas.\n`);
for (const r of hacer) {
  console.log(`  ${r.codigo.padEnd(12)} bodega ${String(r.existencia).padStart(4)} -> ${String(r.existencia - r.cierre).padStart(4)}   (-${r.cierre})`);
}
if (saltados.length) {
  console.log(`\nNo se tocan (${saltados.length}):`);
  for (const [r, por] of saltados) console.log(`  ${r.codigo.padEnd(12)} bodega ${r.existencia}, el cierre sumo ${r.cierre}: ${por}`);
}

if (!APLICAR) {
  db.close();
  console.log("\nNo se cambio nada. Si la lista esta bien, corre lo mismo con --aplicar.");
  process.exit(0);
}
if (!hacer.length) {
  db.close();
  console.log("\nNo hay nada que quitar.");
  process.exit(0);
}

// Respaldo completo antes de tocar nada, junto a la base.
const respaldo = path.join(path.dirname(RUTA), `venus-antes-de-quitar-cierre-${DIA}-${Date.now()}.db`);
await db.backup(respaldo);
console.log(`\nRespaldo: ${respaldo}`);

const restar = db.prepare(
  "UPDATE modelos SET existencia = existencia - ?, actualizado_en = datetime('now','localtime') WHERE id = ?"
);
const escribir = db.prepare(
  `INSERT INTO movimientos (modelo_id, tipo, cantidad, existencia_antes, existencia_despues, persona, nota)
   VALUES (?, 'ajuste', ?, ?, ?, 'Konekt', ?)`
);
const leer = db.prepare("SELECT existencia FROM modelos WHERE id = ?");

db.transaction(() => {
  for (const r of hacer) {
    // Se relee dentro de la transaccion: si alguien movio algo mientras se
    // corria esto, se resta sobre lo de ese momento.
    const antes = leer.get(r.id).existencia;
    if (antes - r.cierre < 0) throw new Error(`${r.codigo} quedaria en negativo (${antes - r.cierre}). No se cambio nada.`);
    restar.run(r.cierre, r.id);
    escribir.run(r.id, -r.cierre, antes, antes - r.cierre, NOTA);
  }
}).immediate();

db.close();
console.log(`Listo: se quitaron ${hacer.reduce((s, r) => s + r.cierre, 0)} piezas de bodega en ${hacer.length} modelos.`);
