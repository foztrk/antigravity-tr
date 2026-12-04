#!/usr/bin/env bash
# Antigravity Türkçe kurulum yardımcısı (macOS). Kaynak klasöründen çalıştırın.
set -euo pipefail

TARGET="${1:-desktop}"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

if ! command -v node >/dev/null 2>&1; then
  echo "Hata: Node.js 22.12 veya üstü gerekiyor." >&2
  exit 1
fi
if ! command -v npm >/dev/null 2>&1; then
  echo "Hata: npm bulunamadı." >&2
  exit 1
fi

case "$TARGET" in
  desktop) TASK_CMD="install-desktop" ;;
  full)    TASK_CMD="install" ;;
  repair)  TASK_CMD="repair-desktop" ;;
  *)
    echo "Kullanım: ./install.sh [desktop|full|repair]" >&2
    exit 1
    ;;
esac

cd "$SCRIPT_DIR"
npm ci --omit=dev --ignore-scripts
node "$SCRIPT_DIR/bin/antigravity-tr.js" "$TASK_CMD"
echo "Yama tamamlandı. Antigravity uygulamasını açabilirsiniz."
