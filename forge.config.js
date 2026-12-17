const { FusesPlugin } = require('@electron-forge/plugin-fuses');
const { FuseV1Options, FuseVersion } = require('@electron/fuses');

module.exports = {
  packagerConfig: {
    asar: false,
    icon: './assets/icon', // Si tienes icono
    extraResource: [
      './node_modules/puppeteer/.local-chromium'
    ],
    extraSource: [
      // Incluir archivos CSS explícitamente
      './src/output.css'
    ],
    ignore: [
      /^\/\.git/,
      /^\/\.gitignore$/,
      /^\/README\.md$/,
      /^\/\.env/,
      /^\/scripts/,
      // NO ignorar estos archivos CSS:
      // /^\/src\/.*\.css$/,
      /^\/postcss\.config\.js$/,
      /^\/tailwind\.config\.js$/
    ],
    // Configuración específica para Windows
    win32metadata: {
      CompanyName: "Tu Empresa",
      ProductName: "Cotizador"
    },
    // NUEVO: Configuraciones para evitar colgado
    protocols: [],
    prune: false, // No eliminar dependencias "no utilizadas"
    derefSymlinks: false
  },
  rebuildConfig: {
    // Configuración específica para rebuild
    force: true
  },
  makers: [
    {
      // IMPORTANTE: no cambiar 'name' ni el "name" de package.json; de ellos
      // depende la carpeta de datos (userData) donde vive la base de datos.
      name: '@electron-forge/maker-squirrel',
      config: {
        name: 'cotizador',
        setupIcon: './assets/icon.ico'
      }
    },
    {
      name: '@electron-forge/maker-zip',
      platforms: ['win32']
    }
  ],
  publishers: [
    {
      // Publica el instalador en GitHub Releases; la app instalada descarga
      // las actualizaciones desde ahí (vía update.electronjs.org).
      // Requiere la variable de entorno GITHUB_TOKEN al ejecutar `npm run publish`.
      name: '@electron-forge/publisher-github',
      config: {
        repository: { owner: 'naomirobles', name: 'cotizador_final' },
        prerelease: false,
        draft: true
      }
    }
  ],
  plugins: [
    // TEMPORAL: Remover todos los plugins que puedan causar problemas
    // Se pueden agregar de vuelta uno por uno después
  ]
};