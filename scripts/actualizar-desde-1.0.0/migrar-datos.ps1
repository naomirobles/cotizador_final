# Copia la base de datos de la version 1.0.0 (que la guardaba dentro de la
# carpeta de instalacion) al lugar donde la buscan las versiones nuevas,
# ANTES de ejecutar el instalador nuevo. El instalador borra por completo
# %LOCALAPPDATA%\cotizador, asi que sin este paso los datos se perderian.
#
# Ademas deja un respaldo en Documentos\Cotizador\Respaldos.
# No borra ni modifica la base de datos original.

$ErrorActionPreference = 'Stop'
$nombre = 'cotizaciones_productos.db'
$instalacion = Join-Path $env:LOCALAPPDATA 'cotizador'
$datos = Join-Path $env:APPDATA 'cotizador'
$respaldos = Join-Path ([Environment]::GetFolderPath('MyDocuments')) 'Cotizador\Respaldos'
$stamp = Get-Date -Format 'yyyyMMdd-HHmmss'

# Cerrar el Cotizador si esta abierto (para copiar la BD completa)
Get-Process cotizador -ErrorAction SilentlyContinue | Stop-Process -Force
Start-Sleep -Seconds 2

# Buscar la BD de la version anterior (la modificada mas recientemente)
$candidatas = @()
if (Test-Path $instalacion) {
  $candidatas += Get-ChildItem -Path $instalacion -Filter $nombre -Recurse -File -ErrorAction SilentlyContinue |
    Where-Object { $_.Length -gt 0 }
}
$vieja = $candidatas | Sort-Object LastWriteTime -Descending | Select-Object -First 1

if (-not $vieja) {
  Write-Host 'No se encontro una base de datos de la version anterior. Nada que migrar.'
  exit 0
}

Write-Host "Base de datos encontrada: $($vieja.FullName)"

# 1. Respaldo en Documentos
New-Item -ItemType Directory -Force -Path $respaldos | Out-Null
$respaldo = Join-Path $respaldos "cotizaciones_productos_v1.0.0_$stamp.db"
Copy-Item -LiteralPath $vieja.FullName -Destination $respaldo
Write-Host "Respaldo guardado en: $respaldo"

# 2. Copiarla a la carpeta de datos que usan las versiones nuevas
New-Item -ItemType Directory -Force -Path $datos | Out-Null
$destino = Join-Path $datos $nombre
if (Test-Path $destino) {
  $previa = Join-Path $respaldos "cotizaciones_productos_previa_$stamp.db"
  Copy-Item -LiteralPath $destino -Destination $previa
  Write-Host "Ya existia una BD en $destino; se respaldo en $previa"
}
Copy-Item -LiteralPath $vieja.FullName -Destination $destino -Force
foreach ($sufijo in '-wal', '-shm', '-journal') {
  if (Test-Path ($vieja.FullName + $sufijo)) {
    Copy-Item -LiteralPath ($vieja.FullName + $sufijo) -Destination ($destino + $sufijo) -Force
  }
}
Write-Host "Base de datos copiada a: $destino"
