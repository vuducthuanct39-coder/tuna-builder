#!/usr/bin/env bash
# Tải mô hình nhận giọng nói tiếng Việt vào mo-hinh/ (một lần, khoảng 60 MB). Nguồn, giấy phép: giong-noi/GIAY-PHEP.txt
set -euo pipefail
cd "$(dirname "$0")"
goi=sherpa-onnx-zipformer-vi-int8-2025-04-20
ma=48d0fdc9b3515eb9b00c4dfec2883207ee5ebe5c95b1959e7afce87fc3391938
[ -f mo-hinh/tokens.txt ] && exit 0
tam=$(mktemp -d); trap 'rm -rf "$tam"' EXIT
curl -fsSL --retry 4 -o "$tam/goi.tar.bz2" "https://github.com/k2-fsa/sherpa-onnx/releases/download/asr-models/$goi.tar.bz2"
echo "$ma  $tam/goi.tar.bz2" | sha256sum -c -
tar xjf "$tam/goi.tar.bz2" -C "$tam"
mkdir -p mo-hinh
cp "$tam/$goi/encoder-epoch-12-avg-8.int8.onnx" mo-hinh/encoder.onnx
cp "$tam/$goi/decoder-epoch-12-avg-8.onnx" mo-hinh/decoder.onnx
cp "$tam/$goi/joiner-epoch-12-avg-8.int8.onnx" mo-hinh/joiner.onnx
cp "$tam/$goi/tokens.txt" mo-hinh/tokens.txt
