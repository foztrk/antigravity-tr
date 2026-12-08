@echo off
chcp 65001 >nul
cd /d "%~dp0"

where node >nul 2>&1
if errorlevel 1 (
    echo Hata: Node.js 22.12 veya ustu gerekiyor.
    pause
    exit /b 1
)

if not exist "node_modules\@electron\asar" (
    call npm.cmd ci --omit=dev --ignore-scripts
    if errorlevel 1 (
        echo Hata: Bagimliliklar kurulamadi.
        pause
        exit /b 1
    )
)

node "bin\antigravity-tr.js" install-desktop
if errorlevel 1 (
    echo.
    echo Yama tamamlanamadi. Antigravity uygulamasinin tamamen kapali oldugundan emin olun.
    pause
    exit /b 1
)

echo.
echo Yama tamamlandi! Antigravity uygulamasini acabilirsiniz.
pause
