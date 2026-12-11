#!/bin/bash
set -u
here="$(cd "$(dirname "$0")" && pwd)" || exit 1
node_bin="$(command -v node || true)"
for candidate in /opt/homebrew/bin/node /usr/local/bin/node "$HOME"/.local/share/fnm/node-versions/v22.*/installation/bin/node; do
  if [[ -z "$node_bin" && -x "$candidate" ]]; then node_bin="$candidate"; fi
done
if [[ -z "$node_bin" ]]; then
  printf '%s\n' 'No se encontró Node.js. Pulsa Intro para cerrar.'
  read -r
  exit 1
fi
"$node_bin" "$here/inicio-local.cjs"
result=$?
if [[ "$result" -ne 0 ]]; then
  printf '%s\n' 'Pulsa Intro para cerrar.'
  read -r
fi
exit "$result"
