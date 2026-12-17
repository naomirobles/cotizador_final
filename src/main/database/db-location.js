/**
 * Ubicación persistente de la base de datos SQLite
 *
 * Problema: versiones anteriores abrían 'cotizaciones_productos.db' con ruta
 * relativa, por lo que el archivo quedaba en el directorio de trabajo del
 * proceso (normalmente la carpeta de la versión instalada, p. ej.
 * %LOCALAPPDATA%\cotizador\app-1.0.0). Squirrel borra esas carpetas al
 * actualizar, así que la BD se perdería.
 *
 * Solución:
 *  - La BD vive ahora en app.getPath('userData'), que NO se toca al actualizar.
 *  - Si ahí no hay datos, se busca la BD antigua con cotizaciones y se COPIA
 *    (nunca se mueve ni se borra el original, que queda como respaldo).
 *  - Antes de abrir la BD tras un cambio de versión se guarda un respaldo.
 */

const path = require('path');
const fs = require('fs');

const DB_FILENAME = 'cotizaciones_productos.db';
const MAX_BACKUPS = 15;

function isUsableDb(file) {
  try {
    const stat = fs.statSync(file);
    return stat.isFile() && stat.size > 0;
  } catch {
    return false;
  }
}

/**
 * Lugares donde pudo quedar la BD de versiones anteriores.
 */
function legacyCandidates(app) {
  const candidates = new Set();
  const exeDir = path.dirname(process.execPath);

  candidates.add(path.resolve(process.cwd(), DB_FILENAME));
  candidates.add(path.join(exeDir, DB_FILENAME));
  candidates.add(path.join(app.getAppPath(), DB_FILENAME));
  candidates.add(path.join(exeDir, 'resources', 'app', DB_FILENAME));

  // Instalación Squirrel: %LOCALAPPDATA%\cotizador\app-x.y.z\
  // Revisar todas las carpetas app-* hermanas (la versión anterior sigue ahí
  // justo después de actualizar) y la raíz de la instalación.
  const squirrelRoot = path.dirname(exeDir);
  candidates.add(path.join(squirrelRoot, DB_FILENAME));
  try {
    for (const entry of fs.readdirSync(squirrelRoot)) {
      if (/^app-\d/.test(entry)) {
        const dir = path.join(squirrelRoot, entry);
        candidates.add(path.join(dir, DB_FILENAME));
        candidates.add(path.join(dir, 'resources', 'app', DB_FILENAME));
      }
    }
  } catch {
    // no es instalación Squirrel o sin permisos: ignorar
  }

  return [...candidates];
}

function copyDbWithSidecars(src, dest) {
  fs.copyFileSync(src, dest);
  for (const suffix of ['-wal', '-shm', '-journal']) {
    if (fs.existsSync(src + suffix)) {
      fs.copyFileSync(src + suffix, dest + suffix);
    }
  }
}

/**
 * Cuenta las cotizaciones de una BD (0 si no se puede leer o no tiene la tabla).
 */
function countCotizaciones(sqlite3, file) {
  return new Promise(resolve => {
    const db = new sqlite3.Database(file, sqlite3.OPEN_READONLY, err => {
      if (err) return resolve(0);
      db.get('SELECT COUNT(*) AS n FROM Cotizaciones', (err2, row) => {
        db.close(() => resolve(err2 || !row ? 0 : row.n));
      });
    });
  });
}

/**
 * Copia a userData la BD de una versión anterior (la más reciente que tenga
 * cotizaciones) si en userData todavía no hay datos. Solo se intenta una vez
 * por instalación (archivo marcador), para nunca pisar datos que el usuario
 * haya borrado a propósito después. Devuelve la ruta copiada o null.
 *
 * También cubre el caso en que ya exista una BD vacía en userData (por
 * ejemplo, creada al abrir la app en modo desarrollo): se respalda y se
 * reemplaza por la BD antigua con datos.
 */
async function migrateLegacyDb(app, sqlite3, targetPath) {
  const userData = app.getPath('userData');
  const marker = path.join(userData, 'legacy-db-migrated.txt');
  if (fs.existsSync(marker)) return null;

  const targetHasData = isUsableDb(targetPath) &&
    (await countCotizaciones(sqlite3, targetPath)) > 0;

  let copied = null;
  if (!targetHasData) {
    const found = [];
    for (const p of legacyCandidates(app)) {
      if (path.resolve(p) === path.resolve(targetPath) || !isUsableDb(p)) continue;
      const n = await countCotizaciones(sqlite3, p);
      if (n > 0) found.push({ p, n, mtime: fs.statSync(p).mtimeMs });
    }
    found.sort((a, b) => b.mtime - a.mtime);

    if (found.length > 0) {
      const source = found[0].p;
      if (fs.existsSync(targetPath)) {
        const backupDir = path.join(userData, 'backups');
        fs.mkdirSync(backupDir, { recursive: true });
        const stamp = new Date().toISOString().replace(/[:.]/g, '-');
        copyDbWithSidecars(targetPath, path.join(backupDir, `cotizaciones_productos_vacia_${stamp}.db`));
        for (const suffix of ['-wal', '-shm', '-journal']) {
          fs.rmSync(targetPath + suffix, { force: true });
        }
      }
      copyDbWithSidecars(source, targetPath);
      console.log(`✓ Base de datos migrada (copiada) desde ${source} a ${targetPath} (${found[0].n} cotizaciones)`);
      copied = source;
    }
  }

  fs.writeFileSync(marker, `${new Date().toISOString()} ${copied ? `copiada desde ${copied}` : (targetHasData ? 'userData ya tenía datos; no se copió nada' : 'no se encontró BD antigua con datos')}\n`);
  return copied;
}

/**
 * Respaldo automático cuando cambia la versión de la app.
 */
function backupOnVersionChange(app, dbPath) {
  if (!isUsableDb(dbPath)) return;

  const userData = app.getPath('userData');
  const versionFile = path.join(userData, 'last-version.txt');
  const currentVersion = app.getVersion();
  let lastVersion = null;
  try {
    lastVersion = fs.readFileSync(versionFile, 'utf8').trim();
  } catch {}

  if (lastVersion === currentVersion) return;

  const backupDir = path.join(userData, 'backups');
  fs.mkdirSync(backupDir, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const backupPath = path.join(
    backupDir,
    `cotizaciones_productos_v${lastVersion || 'previa'}_${stamp}.db`
  );
  copyDbWithSidecars(dbPath, backupPath);
  console.log('✓ Respaldo de BD creado:', backupPath);

  // Conservar solo los respaldos más recientes
  const backups = fs.readdirSync(backupDir)
    .filter(f => f.endsWith('.db'))
    .map(f => ({ f, t: fs.statSync(path.join(backupDir, f)).mtimeMs }))
    .sort((a, b) => b.t - a.t);
  for (const { f } of backups.slice(MAX_BACKUPS)) {
    for (const suffix of ['', '-wal', '-shm', '-journal']) {
      fs.rmSync(path.join(backupDir, f + suffix), { force: true });
    }
  }

  fs.writeFileSync(versionFile, currentVersion);
}

/**
 * Devuelve la ruta definitiva de la BD, migrando y respaldando si aplica.
 * @param {Electron.App} app
 * @param {typeof import('sqlite3')} sqlite3
 */
async function resolveDatabasePath(app, sqlite3) {
  const userData = app.getPath('userData');
  fs.mkdirSync(userData, { recursive: true });
  const dbPath = path.join(userData, DB_FILENAME);

  try {
    await migrateLegacyDb(app, sqlite3, dbPath);
  } catch (err) {
    console.error('Error migrando la BD antigua:', err);
  }
  try {
    backupOnVersionChange(app, dbPath);
  } catch (err) {
    console.error('Error creando respaldo de la BD:', err);
  }

  return dbPath;
}

module.exports = { resolveDatabasePath, DB_FILENAME };
