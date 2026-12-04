const path = require('node:path');
const { execFileSync } = require('node:child_process');

function findRunningDarwinTargets(psOutput, bundlePaths) {
  const prefixes = bundlePaths.filter(Boolean).map(p => p.replace(/\/+$/, '') + '/');
  return String(psOutput || '')
    .split(/\r?\n/)
    .map(line => line.trim())
    .filter(line => prefixes.some(prefix => line.startsWith(prefix)));
}

function assertStopped(paths, includeIde = false) {
  if (process.platform === 'darwin') {
    const bundles = [paths.desktop.appPath];
    if (includeIde && paths.ide?.appPath) bundles.push(paths.ide.appPath);
    let output;
    try {
      output = execFileSync('ps', ['-axo', 'comm='], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
    } catch {
      throw new Error('Çalışan uygulamalar denetlenemedi; hiçbir değişiklik yapılmadı.');
    }
    if (findRunningDarwinTargets(output, bundles).length > 0) {
      throw new Error('Yamayı uygulamadan önce Antigravity pencerelerini kapatın.');
    }
    return;
  }

  if (process.platform !== 'win32') throw new Error('Bu sürüm yalnızca Windows ve macOS üzerinde desteklenir.');
  const targets = [path.join(paths.desktop.appPath, 'Antigravity.exe')];
  if (includeIde) targets.push(path.join(paths.ide.appPath, 'Antigravity.exe'), path.join(paths.ide.appPath, 'Antigravity IDE.exe'));
  const script = '$paths = $env:ANTIGRAVITY_TR_TARGETS | ConvertFrom-Json; $running = Get-CimInstance Win32_Process -ErrorAction Stop | Where-Object { $_.ExecutablePath -and ($paths -contains $_.ExecutablePath) }; if ($running) { exit 9 }';
  try {
    execFileSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', script], {
      env: { ...process.env, ANTIGRAVITY_TR_TARGETS: JSON.stringify(targets) }, windowsHide: true, stdio: 'pipe'
    });
  } catch (error) {
    if (error.status === 9) throw new Error('Yamayı uygulamadan önce Antigravity pencerelerini kapatın.');
    throw new Error('Çalışan uygulamalar denetlenemedi; hiçbir değişiklik yapılmadı.');
  }
}
module.exports = { assertStopped, findRunningDarwinTargets };
