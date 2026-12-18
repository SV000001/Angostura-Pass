@echo off
setlocal
title AngosturaPASS 3.0 - Panel de Administrador
color 0B

cd /d "%~dp0"

echo ========================================================
echo      PANEL DE ADMINISTRADOR - ANGOSTURAPASS 3.0
echo ========================================================
echo.

if not exist "package.json" (
    echo [ERROR] No se encontro package.json en:
    echo "%~dp0"
    echo.
    echo Este archivo debe permanecer en la carpeta raiz de AngosturaPASS.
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

REM Las dependencias de Firebase del lockfile requieren Node 24.12 o superior.
node -e "const v=process.versions.node.split('.').map(Number); if(v[0]<24 || (v[0]===24 && v[1]<12)) process.exit(1)"
if errorlevel 1 (
    echo [ERROR] Esta version del proyecto requiere Node.js 24.12 o superior.
    echo Instala una version LTS reciente de Node.js y vuelve a intentarlo.
    pause
    exit /b 1
)

REM Si el puerto 5174 ya esta en uso, abrir el panel que ya esta ejecutandose.
netstat -ano | findstr /R /C:":5174 .*LISTENING" >nul
if not errorlevel 1 (
    echo [AVISO] El puerto 5174 ya esta ocupado. Se abrira el panel existente.
    start "" http://localhost:5174/admin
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

echo Iniciando el panel en http://localhost:5174/admin ...
REM Espera hasta que Vite acepte conexiones antes de abrir el navegador.
start "" powershell.exe -NoProfile -WindowStyle Hidden -Command "$url='http://localhost:5174/admin'; for($i=0; $i -lt 60; $i++){ $tcp=New-Object System.Net.Sockets.TcpClient; try { $tcp.Connect('127.0.0.1',5174); $tcp.Close(); Start-Process $url; exit 0 } catch { $tcp.Dispose(); Start-Sleep -Milliseconds 500 } }"
echo.
echo No cierres esta ventana mientras uses el administrador.
echo Presiona Ctrl + C para detener el servidor cuando termines.
echo ========================================================
echo.

call npm run dev -- --host 0.0.0.0 --port 5174 --strictPort

pause
