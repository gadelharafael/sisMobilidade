@echo off
rem Compila e publica a versao atual no GitHub Pages.
cd /d "%~dp0"
if not exist node_modules call npm install
call npm test
if errorlevel 1 goto erro
call npm run publicar
pause
exit /b
:erro
echo.
echo Os testes falharam. Nada foi publicado.
pause
