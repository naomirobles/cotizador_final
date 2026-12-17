# Cómo publicar una versión nueva del Cotizador

Las apps instaladas buscan actualizaciones **cada hora** (y 10 s después de abrir)
en `update.electronjs.org`, que lee los **Releases publicados** de este repositorio
de GitHub. Si hay una versión mayor, la descargan en segundo plano y le muestran
al usuario el aviso "Actualización lista → Reiniciar ahora / Más tarde".
Si elige "Más tarde", se aplica la próxima vez que abra la app.

## Requisitos (una sola vez)

1. Node.js 20 o superior y `npm ci` en la carpeta del proyecto.
2. Un token de GitHub con permiso para crear Releases en el repo (ver abajo).

### Cómo obtener el token de GitHub

El repositorio es de la cuenta `naomirobles`. GitHub solo deja que un token
"fine-grained" acceda a repos **de tu propia cuenta**, así que depende de quién publique:

**Si publica la dueña del repo (`naomirobles`)** — token fine-grained (recomendado):

1. GitHub → foto de perfil → **Settings** → **Developer settings** →
   **Personal access tokens** → **Fine-grained tokens** → **Generate new token**.
2. Nombre: `cotizador-publicar`. Expiración: 90 días o 1 año.
3. **Repository access** → *Only select repositories* → `cotizador_final`.
4. **Permissions** → *Repository permissions* → **Contents: Read and write**
   (Metadata: Read-only se agrega sola).
5. **Generate token** y copiarlo (empieza con `github_pat_`). GitHub no lo vuelve a mostrar.

**Si publica un colaborador (otra cuenta con acceso al repo)** — token clásico:

1. Misma ruta, pero **Tokens (classic)** → **Generate new token (classic)**.
2. Nombre: `cotizador-publicar`. Expiración: 90 días o 1 año.
3. Marcar solo el permiso **`public_repo`** (basta porque el repo es público).
4. **Generate token** y copiarlo (empieza con `ghp_`).

El token es una contraseña: no lo subas al repo, no lo pegues en archivos del
proyecto ni lo compartas por chat. Si se filtra, bórralo en esa misma página y crea otro.

## Pasos para cada versión

Todo se hace en una **PC con Windows** (el instalador de Windows no se puede generar
bien desde Mac), con Node.js y Git instalados.

### 1. Tener el código al día

Abrir **PowerShell** dentro de la carpeta del proyecto (en el Explorador de archivos:
clic en la barra de dirección, escribir `powershell` y Enter) y ejecutar:

```powershell
git pull
npm ci
```

`npm ci` solo hace falta la primera vez o cuando cambian las dependencias.

### 2. Subir el número de versión

En `package.json` cambiar la línea `"version"`, por ejemplo de `"1.0.1"` a `"1.0.2"`.

- Tiene que ser **mayor** que la última publicada; si se repite o es menor,
  los clientes no reciben la actualización.
- Arreglos pequeños: sube el último número (`1.0.1` → `1.0.2`).
  Funciones nuevas: el de en medio (`1.0.2` → `1.1.0`).

Si cambiaste estilos de Tailwind, regenera el CSS:

```powershell
npx tailwindcss -i ./src/input.css -o ./src/output.css
```

### 3. Probar antes de publicar

```powershell
npm start
```

Revisar que abra, que se vean las cotizaciones y que genere un PDF. Cerrar la app.

### 4. Guardar el cambio de versión en GitHub

```powershell
git add -A
git commit -m "Versión 1.0.2"
git push
```

### 5. Publicar

Cargar el token (solo dura mientras esa ventana de PowerShell esté abierta;
si la cierras, vuelve a ejecutar esta línea):

```powershell
$env:GITHUB_TOKEN = "pega_aquí_tu_token"
```

Y publicar (tarda unos minutos):

```powershell
npm run publish
```

Esto genera el instalador y lo sube a GitHub → **Releases** como **borrador**
llamado `v1.0.2`.

### 6. Hacer pública la actualización

1. Entrar a `https://github.com/naomirobles/cotizador_final/releases`.
2. Abrir el borrador `v1.0.2` y revisar que tenga estos archivos:
   - `cotizador-1.0.2 Setup.exe` (instalador para equipos nuevos)
   - `cotizador-1.0.2-full.nupkg` y `RELEASES` (los usa la actualización automática)
3. Opcional: escribir en la descripción qué cambió.
4. Pulsar **Publish release**.

**Mientras siga como borrador, ningún cliente recibe la actualización.**

### 7. Comprobar que los clientes la van a recibir

Abrir en el navegador esta dirección, cambiando el número del final por la versión
**que tiene el cliente** (la anterior, no la nueva):

`https://update.electronjs.org/naomirobles/cotizador_final/win32-x64/1.0.1/RELEASES`

Si muestra una línea con `cotizador-1.0.2-full.nupkg`, ya está. Las apps instaladas
la descargan en menos de una hora y le muestran al usuario el aviso
"Actualización lista → Reiniciar ahora / Más tarde".

### Si algo sale mal

- `401` o `Bad credentials` al publicar: el token está mal copiado, venció o no tiene
  permiso. Crea otro (ver arriba).
- `GITHUB_TOKEN` vacío: volviste a abrir PowerShell; carga el token otra vez (paso 5).
- Ya existe un release `v1.0.2`: sube otra vez la versión o borra ese borrador en GitHub.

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
