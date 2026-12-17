# Cómo publicar una versión nueva del Cotizador

Las apps instaladas buscan actualizaciones **cada hora** (y 10 s después de abrir)
en `update.electronjs.org`, que lee los **Releases publicados** de este repositorio
de GitHub. Si hay una versión mayor, la descargan en segundo plano y le muestran
al usuario el aviso "Actualización lista → Reiniciar ahora / Más tarde".
Si elige "Más tarde", se aplica la próxima vez que abra la app.

## Requisitos (una sola vez)

1. Node.js 20 o superior y `npm ci` en la carpeta del proyecto.
2. Un token de GitHub con permiso de escritura en el repo
   (GitHub → Settings → Developer settings → Fine-grained tokens →
   repositorio `cotizador_final`, permiso **Contents: Read and write**).

## Pasos para cada versión

1. **Subir el número de versión** en `package.json` (por ejemplo `1.0.1` → `1.0.2`).
   Tiene que ser **mayor** que la anterior; si se repite, los clientes no la reciben.
2. Si cambiaste estilos de Tailwind, regenera el CSS: `npx tailwindcss -i ./src/input.css -o ./src/output.css`.
3. Probar localmente: `npm start`.
4. Publicar (crea el instalador y lo sube a GitHub como **borrador**):

   ```powershell
   $env:GITHUB_TOKEN = "<tu token>"
   npm run publish
   ```

5. En GitHub → Releases, abrir el borrador `v1.0.2`, revisar que tenga estos archivos
   y pulsar **Publish release**:
   - `cotizador-1.0.2 Setup.exe` (instalador para equipos nuevos)
   - `cotizador-1.0.2-full.nupkg` y `RELEASES` (los usa la actualización automática)

   **Mientras siga como borrador, ningún cliente recibe la actualización.**

6. Verificar que el servicio ya la ve: esta dirección debe mostrar una línea con el `.nupkg` nuevo (no un error 404):
   `https://update.electronjs.org/naomirobles/cotizador_final/win32-x64/1.0.1/RELEASES`
   (el número del final es la versión *que tiene el cliente*).

## Base de datos: reglas para no perder datos

- La BD vive en `%APPDATA%\cotizador\cotizaciones_productos.db`; las actualizaciones
  no la tocan. Al cambiar de versión se guarda un respaldo en `%APPDATA%\cotizador\backups`
  (se conservan los 15 más recientes).
- Para cambiar el esquema, **agregar una migración nueva** al final de
  `src/main/database/schema.js`. Nunca editar una ya publicada ni borrar tablas o columnas.
- No cambiar el `name` de `package.json` ni el `name` del maker de Squirrel en
  `forge.config.js`: de ellos dependen la carpeta de instalación y la de datos.

## Clientes que tienen la versión 1.0.0 (la de febrero de 2026)

Esa versión **no tiene actualizaciones automáticas** y guardaba la BD *dentro* de la
carpeta de instalación. El instalador nuevo borra esa carpeta completa antes de
instalar, así que **no basta con ejecutar el Setup.exe nuevo: se perderían los datos.**

Para esos equipos, una sola vez:

1. Poner en una misma carpeta (USB, Drive…) los archivos de
   `scripts/actualizar-desde-1.0.0/` y el `cotizador-X.Y.Z Setup.exe` nuevo.
2. Hacer doble clic en **`Actualizar Cotizador.bat`**. Primero copia la BD a
   `%APPDATA%\cotizador` (y deja un respaldo en `Documentos\Cotizador\Respaldos`),
   y después ejecuta el instalador.

A partir de ahí, ese equipo recibe las actualizaciones solo.

## Diagnóstico

- Registro de la app instalada: `%APPDATA%\cotizador\logs\main.log`
  (arranques, ubicación de la BD, búsquedas y errores del actualizador).
- Registro del instalador/actualizador de Squirrel: `%LOCALAPPDATA%\cotizador\*.log`
  y `%LOCALAPPDATA%\SquirrelTemp\Squirrel-Install.log`.
- Un `404` del actualizador en el log es normal mientras no haya un Release publicado.
