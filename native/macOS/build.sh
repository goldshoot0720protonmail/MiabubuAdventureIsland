#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
out="$(mktemp -d)"
trap 'rm -rf "$out"' EXIT
name=MiabubuAdventureIsland
app="$out/$name.app"
resources="$app/Contents/Resources"
mkdir -p "$app/Contents/MacOS" "$resources" "$out/AppIcon.iconset"
for arch in arm64 x86_64; do
  xcrun swiftc -O -target "$arch-apple-macosx14.0" main.swift -o "$out/$arch"
done
binary="$app/Contents/MacOS/$name"
xcrun lipo -create "$out/arm64" "$out/x86_64" -output "$binary"
for arch in arm64 x86_64; do
  xcrun lipo -archs "$binary" | grep -qw "$arch"
done
for size in 16 32 128 256 512; do
  for scale in 1 2; do
    suffix=""
    if [ "$scale" = 2 ]; then suffix="@2x"; fi
    sips -Z "$((size * scale))" ../iOS/Assets.xcassets/AppIcon.appiconset/AppIcon.png \
      --out "$out/AppIcon.iconset/icon_${size}x${size}$suffix.png" >/dev/null
  done
done
iconutil -c icns "$out/AppIcon.iconset" -o "$resources/AppIcon.icns"
cp Info.plist "$app/Contents/"
sh ../bundle-game.sh "$resources/Game"
codesign --force --sign - "$app"
codesign --verify --strict "$app"
ditto -c -k --keepParent "$app" "$name-macOS-universal.zip"
