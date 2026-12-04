#!/bin/zsh
set -eu
cd -- "$(dirname -- "$0")"
if ! command -v node >/dev/null 2>&1; then
  print 'Node.js 24 이상을 공식 사이트 https://nodejs.org/ 에서 설치해주세요.'
  read '?Enter를 누르면 종료합니다. '
  exit 1
fi
exec node server.mjs "$@"
