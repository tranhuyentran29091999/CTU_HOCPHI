#!/usr/bin/env bash
# Chạy demo trên localhost. Dùng: ./start.sh [cổng]   (mặc định 8000)
cd "$(dirname "$0")"
PORT="${1:-${PORT:-8000}}"
URL="http://localhost:$PORT"
echo "Demo học phí QR – CTU đang chạy tại: $URL"
echo "  Nhà trường: $URL/admin/   ·   Gmail SV: $URL/gmail/"
echo "Nhấn Ctrl+C để dừng."
( sleep 1; command -v open >/dev/null && open "$URL" || (command -v xdg-open >/dev/null && xdg-open "$URL") ) >/dev/null 2>&1 &
if command -v python3 >/dev/null; then
  exec python3 -m http.server "$PORT" --bind 127.0.0.1
elif command -v npx >/dev/null; then
  exec npx --yes http-server -p "$PORT" -a 127.0.0.1 -c-1
else
  echo "Cần cài python3 hoặc Node.js để chạy server." >&2; exit 1
fi
