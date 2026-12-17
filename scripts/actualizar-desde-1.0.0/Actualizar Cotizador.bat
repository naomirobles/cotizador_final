@echo off
rem Para equipos que tienen la version 1.0.0 (sin actualizaciones automaticas).
rem Poner este archivo, migrar-datos.ps1 y el "cotizador-X.Y.Z Setup.exe" en la
rem misma carpeta y hacer doble clic aqui. Primero rescata la base de datos y
rem despues ejecuta el instalador. Desde esa version, las actualizaciones
rem llegan solas.
setlocal
cd /d "%~dp0"

echo Rescatando la base de datos de la version anterior...
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0migrar-datos.ps1"
if errorlevel 1 (
  echo.
  echo ERROR: no se pudo copiar la base de datos. NO se ejecuto el instalador.
  pause
  exit /b 1
)

set "SETUP="
for %%S in ("%~dp0*Setup.exe") do set "SETUP=%%~fS"
if not defined SETUP (
  echo.
  echo No se encontro el instalador ^(*Setup.exe^) en esta carpeta.
  pause
  exit /b 1
)

echo Ejecutando %SETUP% ...
start "" "%SETUP%"
exit /b 0
