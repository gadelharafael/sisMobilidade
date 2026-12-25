@echo off
rem Publica o app na rede Wi-Fi com HTTPS, para usar a camera do celular.
cd /d "%~dp0"
if not exist node_modules call npm install
echo.
echo  1. Celular na mesma rede Wi-Fi do computador.
echo  2. No celular, abra o endereco "Network" que aparecer abaixo (comeca com https).
echo  3. O navegador avisa sobre o certificado: toque em Avancado e continue.
echo  Se o Windows perguntar sobre o firewall, permita apenas em rede privada.
echo.
call npm run celular
pause
