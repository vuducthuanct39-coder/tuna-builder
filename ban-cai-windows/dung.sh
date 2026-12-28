#!/usr/bin/env bash
# Dựng bộ cài Windows. Cần mạng để tải thư viện, mô hình giọng nói; cần node, go (từ 1.24), nsis (apt-get install nsis).
# Cách dùng: ./dung.sh [năm.tháng.ngày.lần]   Kết quả nằm trong ra/
set -euo pipefail
cd "$(dirname "$0")"
ban=${1:-$(date +%Y.%-m.%-d).0}
npm ci --ignore-scripts --no-audit --no-fund
./tai-mo-hinh.sh
node chuan-bi.mjs
mkdir -p ra
go run github.com/tc-hib/go-winres@v0.3.3 make --arch amd64 --file-version "$ban" --product-version "$ban"
GOOS=windows GOARCH=amd64 CGO_ENABLED=0 go build -trimpath -tags desktop,production -ldflags "-s -w -H windowsgui" -o ra/TUNA_BUILDER.exe .
(cd cai-dat && makensis -V2 -INPUTCHARSET UTF8 "-DBAN=$ban" "-DRA=../ra/Cai_dat_TUNA_BUILDER_ALL_IN_ONE.exe" cai-dat.nsi)
ls -l ra
