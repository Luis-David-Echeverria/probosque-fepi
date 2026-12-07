@echo off
cd /d "%~dp0"
where node >nul 2>nul || (echo Falta instalar Node.js 20 o mas reciente: https://nodejs.org & pause & exit /b 1)
if not exist node_modules (echo Instalando por primera vez, tarda unos minutos... & call npm run instalar || (pause & exit /b 1))
if not exist client\dist (call npm run build || (pause & exit /b 1))
start "" http://localhost:3001
call npm start
pause
