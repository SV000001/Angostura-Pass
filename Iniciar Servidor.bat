@echo off
setlocal
title AngosturaPASS 3.0 - Servidor Local
color 0A

cd /d "%~dp0"

echo ========================================================
echo         INICIANDO SERVIDOR ANGOSTURAPASS
echo ========================================================
echo.

if not exist "package.json" (
    echo [ERROR] No se encontro package.json en:
    echo "%~dp0"
    pause
    exit /b 1
)

where node >nul 2>nul
if errorlevel 1 (
    echo [ERROR] Node.js no esta instalado o no esta agregado al PATH.
    pause
    exit /b 1
)

where npm >nul 2>nul
if errorlevel 1 (
    echo [ERROR] npm no esta disponible. Revisa la instalacion de Node.js.
    pause
    exit /b 1
)

node -e "const v=process.versions.node.split('.').map(Number); if(v[0]<24 || (v[0]===24 && v[1]<12)) process.exit(1)"
if errorlevel 1 (
    echo [ERROR] Esta version del proyecto requiere Node.js 24.12 o superior.
    echo Instala una version LTS reciente de Node.js y vuelve a intentarlo.
    pause
    exit /b 1
)

netstat -ano | findstr /R /C:":5173 .*LISTENING" >nul
if not errorlevel 1 (
    echo [AVISO] El puerto 5173 ya esta ocupado. Se abrira la aplicacion existente.
    start "" http://localhost:5173/
    exit /b 0
)

if not exist "node_modules\vite\bin\vite.js" (
    echo Instalando dependencias del proyecto...
    if exist "package-lock.json" (
        call npm ci --no-audit --no-fund
    ) else (
        call npm install --no-audit --no-fund
    )
    if errorlevel 1 (
        echo [ERROR] No se pudieron instalar las dependencias.
        pause
        exit /b 1
    )
    echo.
)

if not exist ".env.local" (
    echo [AVISO] No se encontro .env.local.
    echo Copia .env.example como .env.local y configura Firebase.
    echo.
)

echo Abriendo http://localhost:5173/ cuando Vite este listo...
start "" powershell.exe -NoProfile -WindowStyle Hidden -Command "$url='http://localhost:5173/'; for($i=0; $i -lt 60; $i++){ $tcp=New-Object System.Net.Sockets.TcpClient; try { $tcp.Connect('127.0.0.1',5173); $tcp.Close(); Start-Process $url; exit 0 } catch { $tcp.Dispose(); Start-Sleep -Milliseconds 500 } }"
echo.
echo Para abrirlo en tu celular (conectado al mismo Wi-Fi), utiliza la direccion Network que aparecera abajo.
echo Presiona Ctrl + C para detener el servidor cuando termines.
echo ========================================================
echo.

call npm run dev -- --host 0.0.0.0 --port 5173 --strictPort

pause
