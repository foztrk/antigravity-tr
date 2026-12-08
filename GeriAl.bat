@echo off
chcp 65001 >nul
cd /d "%~dp0"

where node >nul 2>&1
if errorlevel 1 (
    echo Hata: Node.js 22.12 veya ustu gerekiyor.
    pause
    exit /b 1
)

node "bin\antigravity-tr.js" restore-desktop
if errorlevel 1 (
    echo.
    echo Geri alma tamamlanamadi. Antigravity uygulamasinin tamamen kapali oldugundan emin olun.
    pause
    exit /b 1
)

echo.
echo Geri alma tamamlandi! Antigravity uygulamasini acabilirsiniz.
pause
