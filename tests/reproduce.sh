#!/bin/bash
set -eu
mkdir -p experiments dist
timeout 30 node tests/check.cjs
node tests/replay.cjs
sha256sum -c deps/expected.sha256
python3 build.py
if [ "${1:-}" = "--browser" ];then bash tests/webcheck.sh;fi
