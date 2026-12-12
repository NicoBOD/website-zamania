#!/usr/bin/env bash
# Rejoue l'analyse nested-cards de la page rendue : branche, main, et branche sans le fond de la section .approach.
# Usage : preuve-nested.sh <racine branche> <racine main> <dossier de travail>
set -u; BR=$1; MA=$2; WK=$3
CH=${IMPECCABLE_BROWSER:-$(ls -d ${PLAYWRIGHT_BROWSERS_PATH:-$HOME/.cache/ms-playwright}/chromium-*/chrome-linux*/chrome | head -1)}
IMP=${IMP:-$(ls -d $HOME/.npm/_npx/*/node_modules/impeccable/cli/bin/cli.js | head -1)}
rm -rf "$WK" && mkdir -p "$WK" && cp -r "$BR"/{index.html,css,js,images,fonts} "$WK"/
echo '.approach{background:none!important}' >> "$WK/css/demo.css"
python3 -m http.server 18091 --bind 127.0.0.1 --directory "$BR" >/dev/null 2>&1 & P1=$!
python3 -m http.server 18092 --bind 127.0.0.1 --directory "$MA" >/dev/null 2>&1 & P2=$!
python3 -m http.server 18093 --bind 127.0.0.1 --directory "$WK" >/dev/null 2>&1 & P3=$!
trap 'kill $P1 $P2 $P3 2>/dev/null' EXIT; sleep 1
for x in "branche:18091" "main:18092" "branche-sans-fond-de-section:18093"; do
  printf '%s : ' "${x%%:*}"; IMPECCABLE_BROWSER="$CH" node "$IMP" detect "http://127.0.0.1:${x#*:}/" 2>&1 | grep -o 'Card inside card.*' | tr '\n' ' ' ; echo
done
