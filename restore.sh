#!/usr/bin/env bash
# Antigravity Türkçe geri alma yardımcısı (macOS). Kaynak klasöründen çalıştırın.
set -euo pipefail

TARGET="${1:-desktop}"
BACKUP="${2:-}"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

if ! command -v node >/dev/null 2>&1; then
  echo "Hata: Node.js 22.12 veya üstü gerekiyor." >&2
  exit 1
fi

case "$TARGET" in
  desktop) TASK_CMD="restore-desktop" ;;
  full)    TASK_CMD="restore" ;;
  *)
    echo "Kullanım: ./restore.sh [desktop|full] [yedek_yolu]" >&2
    exit 1
    ;;
esac

if [[ -n "$BACKUP" && "$TARGET" != "desktop" ]]; then
  echo "Hata: Belirli yedek yalnızca Desktop geri alma için kullanılabilir." >&2
  exit 1
fi

cd "$SCRIPT_DIR"
if [[ -n "$BACKUP" ]]; then
  node "$SCRIPT_DIR/bin/antigravity-tr.js" "$TASK_CMD" "$BACKUP"
else
  node "$SCRIPT_DIR/bin/antigravity-tr.js" "$TASK_CMD"
fi
echo "Geri alma tamamlandı. Antigravity uygulamasını açabilirsiniz."
