#!/usr/bin/env bash
# Gỡ OpenClaw khỏi máy chủ, giữ nguyên phần mềm và tệp khác.
#   go-claw.sh          chỉ liệt kê những gì thuộc OpenClaw, không xóa
#   go-claw.sh xoa      xóa hẳn những mục đã liệt kê (không lấy lại được)
# (Tên tệp cố ý không chứa "openclaw" để lệnh dừng tiến trình không dừng nhầm chính nó.)
# Node.js, Docker, n8n, trang web... được giữ lại.
set -uo pipefail
export LC_ALL=C.UTF-8
[ "$(id -u)" = 0 ] || { echo "Cần chạy bằng root" >&2; exit 1; }
TEN='openclaw|clawdbot|moltbot'

mapfile -t NHA < <(getent passwd | awk -F: '($3==0||$3>=1000)&&$3<65000{print $1":"$6}')
UNIT=() UUNIT=() THUMUC=() CT=() GOI=()
for f in /etc/systemd/system/*.service; do [[ $(basename "$f") =~ ^($TEN) ]] && [ -e "$f" ] && UNIT+=("$f"); done
for n in "${NHA[@]}"; do
  u=${n%%:*} h=${n#*:}
  for f in "$h"/.config/systemd/user/*.service; do [[ $(basename "$f") =~ ^($TEN) ]] && [ -e "$f" ] && UUNIT+=("$u:$f"); done
  for d in "$h"/.openclaw "$h"/.openclaw-* "$h"/.clawdbot "$h"/.moltbot; do [ -d "$d" ] && [ ! -L "$d" ] && THUMUC+=("$d"); done
done
if command -v docker >/dev/null; then mapfile -t CT < <(docker ps -a --format '{{.ID}} {{.Names}} {{.Image}}' 2>/dev/null | grep -Ei "$TEN"); fi
if command -v npm >/dev/null; then mapfile -t GOI < <(ls "$(npm root -g 2>/dev/null)" 2>/dev/null | grep -Ex "$TEN"); fi

echo "== Dịch vụ:";            printf '   %s\n' "${UNIT[@]}" "${UUNIT[@]}"
echo "== Thư mục dữ liệu:";    for d in "${THUMUC[@]}"; do echo "   $(du -sh "$d" | cut -f1)  $d"; ls -A "$d" | head -40 | paste -sd' ' | sed 's/^/      /'; done
echo "== Vùng chứa Docker:";   printf '   %s\n' "${CT[@]}"
echo "== Gói npm:";            printf '   %s\n' "${GOI[@]}"
echo "== Tiến trình:";         pgrep -af "$TEN" | cut -c1-150 | sed 's/^/   /'
echo "== Tệp cấu hình khác có nhắc tới (không tự xóa):"; grep -rlEi "$TEN" /etc/nginx /etc/caddy /etc/cron* /var/spool/cron /opt/*/docker-compose.y*ml 2>/dev/null | sed 's/^/   /'
[ "${1:-}" = xoa ] || { echo; echo "Mới liệt kê, chưa xóa gì."; exit 0; }

for f in "${UNIT[@]}"; do systemctl disable --now "$(basename "$f")"; rm -f "$f"; done
for x in "${UUNIT[@]}"; do
  u=${x%%:*} f=${x#*:}
  systemctl --user -M "$u@" disable --now "$(basename "$f")" 2>/dev/null || pkill -u "$u" -f "$TEN"
  rm -f "$f" "$f.bak"; systemctl --user -M "$u@" daemon-reload 2>/dev/null
done
systemctl daemon-reload
for c in "${CT[@]}"; do docker rm -f "${c%% *}"; done
for g in "${GOI[@]}"; do npm uninstall -g "$g"; done
for d in "${THUMUC[@]}"; do rm -rf --one-file-system "$d"; done
echo; echo "Đã gỡ. Tiến trình còn lại:"; pgrep -af "$TEN" || echo "   không có"
