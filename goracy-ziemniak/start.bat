@echo off
chcp 65001 >nul
cd /d "%~dp0"
where node >nul 2>nul || (echo Brak Node.js. Zainstaluj wersje LTS z https://nodejs.org i uruchom ponownie. & pause & exit /b)
node server.mjs
pause
