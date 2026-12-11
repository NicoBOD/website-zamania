#!/bin/bash
set -u
W="${W:?chemin du dossier de travail}"
export PW="${PW:?chemin de node_modules/playwright}"
python3 -m http.server 18093 --bind 127.0.0.1 --directory "$W/main-snap" >/dev/null 2>&1 & P=$!
trap 'kill $P 2>/dev/null || true' EXIT
sleep 1
for v in "$@"; do node "$W/tools/maquettes.mjs" http://127.0.0.1:18093 "$W/maquettes/out/$v" "$v" "$W/maquettes/variantes" || echo "ÉCHEC $v"; done
