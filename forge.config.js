const { FusesPlugin } = require('@electron-forge/plugin-fuses');
const { FuseV1Options, FuseVersion } = require('@electron/fuses');

module.exports = {
  packagerConfig: {
    // Empaqueta el código en un solo archivo app.asar (instala y actualiza más rápido)
    asar: true,
    icon: './assets/icon',
    // Lo que NO va dentro de la app instalada. Las dependencias de desarrollo
    // (Electron, Forge, Tailwind...) se quitan solas porque prune está activo.
    ignore: [
      /^\/\.git/,
      /^\/\.gitignore$/,
      /^\/\.claude/,
      /^\/README\.md$/,
      /^\/PUBLICAR\.md$/,
      /^\/\.env/,
      /^\/scripts/,
      /^\/out/,
      /^\/formato_pdf/,
      /^\/header\.html$/,
      /^\/src\/input\.css$/,
      /^\/excel_imagenes/,
      /^\/imagenes/,
      /\.db$/,
      /^\/postcss\.config\.js$/,
      /^\/tailwind\.config\.js$/
    ],
    // Squirrel usa CompanyName (o, si falta, los autores de package.json) como
    // carpeta del acceso directo en el menú Inicio: Inicio > Cotizador > Cotizador.
    win32metadata: {
      CompanyName: 'Cotizador',
      ProductName: 'Cotizador',
      FileDescription: 'Cotizador'
    }
  },
  rebuildConfig: {},
  makers: [
    {
      // IMPORTANTE: no cambiar 'name' ni el "name" de package.json; de ellos
      // depende la carpeta de instalación y la de datos (userData) donde vive la BD.
      name: '@electron-forge/maker-squirrel',
      config: {
        name: 'cotizador',
        setupIcon: './assets/icon.ico',
        // Icono que aparece en "Agregar o quitar programas"
        iconUrl: 'https://raw.githubusercontent.com/naomirobles/cotizador_final/main/assets/icon.ico'
      }
    },
    {
      name: '@electron-forge/maker-zip',
      platforms: ['win32']
    }
  ],
  publishers: [
    {
      // Sube el instalador a GitHub Releases; la app instalada descarga las
      // actualizaciones desde ahí (vía update.electronjs.org).
      // Requiere la variable de entorno GITHUB_TOKEN. Se crea como BORRADOR:
      // los clientes no reciben nada hasta que se publique en GitHub (ver PUBLICAR.md).
      name: '@electron-forge/publisher-github',
      config: {
        repository: { owner: 'naomirobles', name: 'cotizador_final' },
        prerelease: false,
        draft: true
      }
    }
  ],
  plugins: [
    // Saca los módulos nativos (sqlite3) del app.asar para que puedan cargarse
    {
      name: '@electron-forge/plugin-auto-unpack-natives',
      config: {}
    },
    // Endurece el ejecutable: la app no puede usarse como un Node.js genérico
    new FusesPlugin({
      version: FuseVersion.V1,
      [FuseV1Options.RunAsNode]: false,
      [FuseV1Options.EnableCookieEncryption]: true,
      [FuseV1Options.EnableNodeOptionsEnvironmentVariable]: false,
      [FuseV1Options.EnableNodeCliInspectArguments]: false,
      [FuseV1Options.EnableEmbeddedAsarIntegrityValidation]: true,
      [FuseV1Options.OnlyLoadAppFromAsar]: true
    })
  ]
};
