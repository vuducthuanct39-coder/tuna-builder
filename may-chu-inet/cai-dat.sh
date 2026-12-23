#!/usr/bin/env bash
# TUNA BUILDER ALL IN ONE - cài máy chủ tài khoản và dự án trên Ubuntu 24.04.
#   cai-dat.sh xem                  chỉ xem máy đang có gì, không thay đổi
#   cai-dat.sh cai [tên miền]       cài hoặc cập nhật (chạy lại được, giữ nguyên dữ liệu)
# Không có tên miền thì dùng tạm địa chỉ <ip>.sslip.io. Không đụng tới phần mềm khác trên máy; cổng 80/443 đang có
# chương trình khác dùng thì dừng lại và báo.
set -euo pipefail
export LC_ALL=C.UTF-8
NGUON=${TUNA_NGUON:-https://raw.githubusercontent.com/vuducthuanct39-coder/tuna-builder/main/may-chu-inet}
APP=/opt/tuna DATA=/var/lib/tuna LUU=/var/backups/tuna

loi() { echo "LỖI: $*" >&2; exit 1; }
cong() { ss -Hltnp "( sport = :$1 )" 2>/dev/null | grep -o '"[^"]*"' | sort -u | tr -d '"' | paste -sd, || true; }

xem() {
  echo "== HĐH:  $(. /etc/os-release; echo "$PRETTY_NAME")"
  echo "== RAM:  $(free -m | awk '/Mem/{print $2" MB, còn dùng được "$7" MB"}')   Ổ đĩa: $(df -h / | awk 'NR==2{print $2", trống "$4}')"
  echo "== Cổng đang mở:"; ss -Hltnp | awk '{print "   "$4"  "$6}' | sort -u
  echo "== Dịch vụ tự chạy ngoài mặc định:"; systemctl list-units --type=service --state=running --no-legend --plain 2>/dev/null | awk '{print $1}' | grep -vE '^(systemd|dbus|cron|ssh|getty|serial-getty|polkit|rsyslog|snapd|multipathd|unattended|networkd|qemu|chrony|ModemManager|udisks2|user@|fwupd|packagekit)' | paste -sd' ' || true
}

cai() {
  [ "$(id -u)" = 0 ] || loi "cần chạy bằng root"
  . /etc/os-release; [ "$ID" = ubuntu ] && [ "$VERSION_ID" = 24.04 ] || loi "chỉ hỗ trợ Ubuntu 24.04"
  local p c
  for p in 80 443; do c=$(cong $p); [ -z "$c" ] || [ "$c" = nginx ] || loi "cổng $p đang do '$c' dùng"; done

  export DEBIAN_FRONTEND=noninteractive NEEDRESTART_MODE=l
  apt-get update -q
  apt-get install -y -q --no-install-recommends nginx php8.3-fpm php8.3-sqlite3 php8.3-mbstring certbot python3-certbot-nginx sqlite3 rsync curl ca-certificates

  local ten=${1:-}
  if [ -z "$ten" ] && [ -f $APP/ten-mien ]; then ten=$(cat $APP/ten-mien); fi
  if [ -z "$ten" ]; then
    local ip; ip=$(ip -4 route get 1.1.1.1 | grep -oP 'src \K\S+'); ten="${ip//./-}.sslip.io"
  fi
  [[ $ten =~ ^[a-z0-9]([a-z0-9.-]*[a-z0-9])?\.[a-z]{2,}$ ]] || loi "tên miền không đúng: $ten"

  id tuna >/dev/null 2>&1 || useradd --system --home-dir $DATA --shell /usr/sbin/nologin tuna
  install -d -o tuna -g tuna -m 750 $DATA $DATA/du-an
  install -d -m 755 $APP $APP/api
  install -d -m 700 $LUU
  local t; t=$(mktemp); curl -fsSL "$NGUON/api/index.php" -o "$t"; php -l "$t" >/dev/null || loi "tải mã máy chủ không thành công"
  install -m 644 "$t" $APP/api/index.php; rm -f "$t"
  echo "$ten" > $APP/ten-mien

  cat > /etc/php/8.3/fpm/pool.d/tuna.conf <<E
[tuna]
user = tuna
group = tuna
listen = /run/php/tuna.sock
listen.owner = www-data
listen.group = www-data
pm = ondemand
pm.max_children = 5
pm.process_idle_timeout = 30s
pm.max_requests = 500
env[TUNA_DATA] = $DATA
php_admin_value[memory_limit] = 192M
php_admin_value[post_max_size] = 32M
php_admin_value[open_basedir] = $APP:$DATA:/tmp
php_admin_value[expose_php] = Off
php_admin_value[display_errors] = Off
php_admin_value[log_errors] = On
E
  systemctl restart php8.3-fpm
  runuser -u tuna -- env TUNA_DATA=$DATA php $APP/api/index.php khoi-tao

  if ! grep -qs "server_name $ten;" /etc/nginx/sites-available/tuna; then
    cat > /etc/nginx/sites-available/tuna <<E
server {
    listen 80;
    server_name $ten;
    server_tokens off;
    client_max_body_size 32m;
    location = / { return 302 https://vuducthuanct39-coder.github.io/tuna-builder/; }
    location = /api/ {
        gzip on; gzip_types application/json; gzip_min_length 1000;
        include fastcgi_params;
        fastcgi_param SCRIPT_FILENAME $APP/api/index.php;
        fastcgi_read_timeout 60s;
        fastcgi_pass unix:/run/php/tuna.sock;
    }
    location / { return 404; }
}
E
  fi
  ln -sfn ../sites-available/tuna /etc/nginx/sites-enabled/tuna
  nginx -t -q; systemctl enable -q nginx php8.3-fpm; systemctl reload-or-restart nginx
  if command -v ufw >/dev/null && ufw status | grep -q '^Status: active'; then ufw allow 80/tcp >/dev/null; ufw allow 443/tcp >/dev/null; fi

  cat > /etc/cron.daily/tuna-sao-luu <<'E'
#!/bin/bash
# Sao lưu hằng ngày, giữ 14 bản; tệp dự án không đổi giữa hai bản được dùng chung chỗ trên ổ đĩa.
set -euo pipefail
D=/var/lib/tuna; L=/var/backups/tuna; H=$(date +%Y%m%d)
runuser -u tuna -- env TUNA_DATA=$D php /opt/tuna/api/index.php don-dep
C=$(ls -1 $L | grep -E '^[0-9]{8}$' | grep -v "^$H$" | tail -1 || true)
rm -rf "$L/$H.dang"; mkdir "$L/$H.dang"
sqlite3 $D/tuna.db ".backup '$L/$H.dang/tuna.db'"
rsync -a ${C:+--link-dest="$L/$C/du-an"} $D/du-an/ "$L/$H.dang/du-an/"
rm -rf "$L/$H"; mv "$L/$H.dang" "$L/$H"
ls -1 $L | grep -E '^[0-9]{8}$' | head -n -14 | while read -r x; do rm -rf "${L:?}/$x"; done
E
  chmod 755 /etc/cron.daily/tuna-sao-luu; /etc/cron.daily/tuna-sao-luu

  if [ "${TUNA_BO_QUA_HTTPS:-}" != 1 ]; then
    certbot --nginx -d "$ten" --non-interactive --agree-tos --register-unsafely-without-email --redirect --keep-until-expiring || loi "chưa xin được chứng chỉ HTTPS cho $ten (kiểm tra tên miền trỏ về máy này và cổng 80 mở ra ngoài)"
    curl -fsS "https://$ten/api/" ; echo
    echo "XONG. Địa chỉ máy chủ: https://$ten/api/"
  else
    curl -fsS -H "Host: $ten" http://127.0.0.1/api/; echo; echo "XONG (chưa HTTPS)"
  fi
}

case "${1:-xem}" in
  xem) xem ;;
  cai) shift; cai "$@" ;;
  *) loi "dùng: cai-dat.sh xem | cai [tên miền]" ;;
esac
