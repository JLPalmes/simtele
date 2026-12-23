#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
version="$(node -p 'require("./package.json").version')"
mkdir -p dist/macOS
work="$(mktemp -d "$PWD/dist/dmg.XXXXXX")"
cleanup() {
  if mount | grep -Fq " on $work/volumen ("; then
    hdiutil detach -quiet "$work/volumen" || return 1
  fi
  rm -rf "$work"
}
trap cleanup EXIT

for edition in Docente Alumno; do
  EDITION="$edition" node_modules/.bin/electron-builder --config escritorio/mac-build.cjs --mac dir --arm64 --publish never
  name="SIMTELE 3 $edition"
  app="dist/mac-$edition/mac-arm64/$name.app"
  codesign --force --deep --sign - --timestamp=none "$app"
  mkdir "$work/$edition"
  mv "$app" "$work/$edition/"
  ln -s /Applications "$work/$edition/Aplicaciones"
  dmg="dist/macOS/SIMTELE-$edition-$version-macOS-arm64.dmg"
  hdiutil create -quiet -ov -volname "$name" -srcfolder "$work/$edition" -format UDZO -fs HFS+ "$dmg"
  hdiutil verify -quiet "$dmg"
  hdiutil attach -quiet -readonly -nobrowse -mountpoint "$work/volumen" "$dmg"
  installed="$work/volumen/$name.app"
  codesign --verify --deep --strict --verbose=1 "$installed"
  test "$(plutil -extract CFBundleShortVersionString raw "$installed/Contents/Info.plist")" = "$version"
  test "$(lipo -archs "$installed/Contents/MacOS/$name")" = arm64
  test -L "$work/volumen/Aplicaciones"
  hdiutil detach -quiet "$work/volumen"
done
