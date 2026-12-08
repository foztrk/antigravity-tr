# Antigravity Türkçe kurulum yardımcısı. Kaynak klasöründen çalıştırın.
[CmdletBinding()]
param([ValidateSet('desktop','full','repair')][string]$Target = 'desktop')
$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$exitCode = 0
Push-Location -LiteralPath $PSScriptRoot
try {
    if (-not (Get-Command node -ErrorAction SilentlyContinue)) { throw 'Node.js 22.12 veya üstü gerekiyor.' }
    $asarDir = Join-Path $PSScriptRoot 'node_modules\@electron\asar'
    if (-not (Test-Path -LiteralPath $asarDir)) {
        $npmCmd = Get-Command npm.cmd -ErrorAction SilentlyContinue
        if (-not $npmCmd) { throw 'npm bulunamadı.' }
        & $npmCmd.Source ci --omit=dev --ignore-scripts
        if ($LASTEXITCODE -ne 0) { throw 'Bağımlılıklar kurulamadı.' }
    }
    $taskCommand = switch ($Target) { 'full' { 'install' } 'repair' { 'repair-desktop' } default { 'install-desktop' } }
    & node (Join-Path $PSScriptRoot 'bin\antigravity-tr.js') $taskCommand
    if ($LASTEXITCODE -ne 0) { throw 'Yama tamamlanamadı. Yukarıdaki hata mesajını inceleyin.' }
    Write-Host 'Yama tamamlandı. Antigravity uygulamasını açabilirsiniz.' -ForegroundColor Green
} catch {
    Write-Host ("Hata: " + $_.Exception.Message) -ForegroundColor Red
    $exitCode = 1
} finally {
    Pop-Location
    if ($Host.Name -eq 'ConsoleHost' -and -not [Console]::IsInputRedirected) {
        Read-Host 'Kapatmak için Enter tuşuna basın'
    }
}
exit $exitCode
