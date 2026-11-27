@echo off
setlocal
cd /d "%~dp0"
echo Iniciando Outfitly...
echo.
where node >nul 2>nul
if errorlevel 1 (
  echo No se encontro Node.js. Instala Node.js y vuelve a abrir este archivo.
  pause
  exit /b 1
)
node server.mjs %*
echo.
echo El servidor termino. Revisa los mensajes anteriores.
echo Mantener esta ventana abierta no reinicia el servidor.
pause
