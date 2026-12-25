@echo off
rem Abre o sisMobilidade no navegador deste computador.
cd /d "%~dp0"
if not exist node_modules call npm install
call npm run dev -- --open
pause
