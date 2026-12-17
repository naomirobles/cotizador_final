/**
 * Esquema y migraciones de la base de datos
 *
 * REGLAS para futuras actualizaciones (la BD del cliente ya tiene datos):
 *  - NUNCA modificar una migración que ya se publicó; agregar una nueva al final.
 *  - Solo cambios aditivos: CREATE TABLE IF NOT EXISTS, ALTER TABLE ... ADD COLUMN
 *    (con DEFAULT), CREATE INDEX IF NOT EXISTS.
 *  - NUNCA usar DROP TABLE, DELETE masivos ni recrear tablas con datos.
 *  - Cada migración corre dentro de una transacción: si falla, no se aplica nada.
 *
 * La versión aplicada se guarda en PRAGMA user_version.
 */

const MIGRATIONS = [
  // v1: esquema original entregado al cliente (idempotente: no toca BDs existentes)
  [
    `CREATE TABLE IF NOT EXISTS Cotizaciones (
      id_cotizacion INTEGER PRIMARY KEY AUTOINCREMENT,
      empresa TEXT NOT NULL,
      fecha TEXT NOT NULL,
      nombre_contacto TEXT NOT NULL,
      telefono TEXT NOT NULL,
      email TEXT NOT NULL,
      proyecto_servicio TEXT NOT NULL,
      ordenar TEXT DEFAULT ('id_desc'),
      terminos_condiciones TEXT DEFAULT ('El tiempo de entrega es de 2 días hábiles contados a partir de la autorización correspondiente y de la recepción del anticipo correspondiente.
                La forma de pago es 50% de anticipo y 50% contra entrega del material terminado')
    )`,
    `CREATE TABLE IF NOT EXISTS Productos(
      id_producto INTEGER PRIMARY KEY AUTOINCREMENT,
      id_cotizacion INTEGER NOT NULL,
      nombre_producto TEXT NOT NULL,
      precio_unitario REAL NOT NULL,
      concepto TEXT NOT NULL,
      unidades INTEGER NOT NULL,
      imagen TEXT,
      orden INTEGER DEFAULT 0,
      FOREIGN KEY(id_cotizacion) REFERENCES Cotizaciones(id_cotizacion)
    )`,
    `CREATE INDEX IF NOT EXISTS idx_cotizaciones_fecha ON Cotizaciones(fecha DESC)`,
    `CREATE INDEX IF NOT EXISTS idx_cotizaciones_empresa ON Cotizaciones(empresa)`,
    `CREATE INDEX IF NOT EXISTS idx_cotizaciones_proyecto ON Cotizaciones(proyecto_servicio)`,
    `CREATE INDEX IF NOT EXISTS idx_productos_cotizacion ON Productos(id_cotizacion)`
  ],

  // v2: ejemplo de cómo agregar cambios en el futuro (descomentar y adaptar):
  // [
  //   `ALTER TABLE Cotizaciones ADD COLUMN notas TEXT DEFAULT ''`
  // ],
];

function run(db, sql) {
  return new Promise((resolve, reject) => {
    db.run(sql, err => (err ? reject(err) : resolve()));
  });
}

function get(db, sql) {
  return new Promise((resolve, reject) => {
    db.get(sql, (err, row) => (err ? reject(err) : resolve(row)));
  });
}

async function runMigrations(db) {
  const { user_version: current } = await get(db, 'PRAGMA user_version');
  const target = MIGRATIONS.length;

  for (let version = current + 1; version <= target; version++) {
    const statements = MIGRATIONS[version - 1];
    await run(db, 'BEGIN');
    try {
      for (const sql of statements) {
        await run(db, sql);
      }
      await run(db, `PRAGMA user_version = ${version}`);
      await run(db, 'COMMIT');
      console.log(`✓ Migración de BD v${version} aplicada`);
    } catch (err) {
      await run(db, 'ROLLBACK').catch(() => {});
      throw new Error(`Falló la migración v${version}: ${err.message}`);
    }
  }
}

module.exports = { runMigrations };
