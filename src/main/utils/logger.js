/**
 * Registro simple en archivo para diagnosticar problemas en la app instalada
 * (donde no hay consola). Escribe en <userData>/logs/main.log y rota el
 * archivo cuando pasa de 1 MB.
 */

const fs = require('fs');
const path = require('path');
const util = require('util');

const MAX_SIZE = 1024 * 1024;

function createFileLogger(app, name = 'main') {
  const dir = path.join(app.getPath('userData'), 'logs');
  const file = path.join(dir, `${name}.log`);

  function write(level, args) {
    try {
      fs.mkdirSync(dir, { recursive: true });
      try {
        if (fs.statSync(file).size > MAX_SIZE) {
          fs.renameSync(file, `${file}.old`);
        }
      } catch {}
      const line = `[${new Date().toISOString()}] [${level}] ${util.format(...args)}\n`;
      fs.appendFileSync(file, line);
    } catch {}
  }

  return {
    file,
    log: (...args) => { console.log(...args); write('info', args); },
    info: (...args) => { console.log(...args); write('info', args); },
    warn: (...args) => { console.warn(...args); write('warn', args); },
    error: (...args) => { console.error(...args); write('error', args); }
  };
}

module.exports = { createFileLogger };
