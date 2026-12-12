#!/bin/sh
set -eu
root="$(cd "$(dirname "$0")/.." && pwd)"
game="${1:?missing game destination}"
mkdir -p "$game/assets" "$game/arcade"
cp "$root/index.html" "$root/style.css" "$root/"*.js "$game/"
cp "$root/assets/"*.png "$root/assets/"*.webp "$root/assets/"*.woff2 "$root/assets/font-license.txt" "$game/assets/"
cp "$root/arcade/"*.webp "$game/arcade/"
for entry in "$root"/*/index.html; do
  dir=$(dirname "$entry")
  dest="$game/$(basename "$dir")"
  mkdir -p "$dest"
  cp "$entry" "$dir/"*.js "$dir/"*.css "$dest/"
  for file in "$dir/"*.svg "$dir"/assets/* "$dir"/art/*; do
    [ -f "$file" ] || continue
    case "$file" in
      *.svg|*.webp|*.png|*.woff2|*/font-license.txt|*/anton-OFL.txt)
        target="$dest/${file#"$dir/"}"
        mkdir -p "$(dirname "$target")"
        cp "$file" "$target" ;;
    esac
  done
done
