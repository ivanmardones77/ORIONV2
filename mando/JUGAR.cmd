@echo off
rem Arranca Alto Mando y lo abre en el navegador. Deja esta ventana abierta mientras juegas.
cd /d "%~dp0.."
start "" http://127.0.0.1:8773/mando/
node mando\servidor.mjs
