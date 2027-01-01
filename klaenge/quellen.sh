#!/bin/bash
# Holt die Aufnahmen, aus denen die Klänge gemischt sind, nach klaenge/quellen/. Der Ordner kommt nicht ins Repo
set -e; cd "$(dirname "$0")"; mkdir -p quellen/clonia; cd quellen
hole(){ [ -d "$1" ] || { mkdir "$1"; curl -fsSL "$2" | tar xz -C "$1" --strip-components=1; }; }
hole game-sound-effects https://registry.npmjs.org/game-sound-effects/-/game-sound-effects-0.2.6.tgz
hole fastmotion-sfx https://registry.npmjs.org/@fastmotion/sfx/-/sfx-0.7.0.tgz
hole media-cut https://registry.npmjs.org/media-cut-workbench-sounds-sfx/-/media-cut-workbench-sounds-sfx-0.1.0.tgz
[ -d mineclonia ] || git clone -q --depth 1 --filter=blob:none --no-checkout https://gitlab.com/EnesOzyurt/mineclonia.git mineclonia
cd mineclonia; git sparse-checkout set --no-cone "/mods/**/sounds/*.ogg"; git checkout -q; cd mods
find . -name "*.ogg" | while read -r f; do n=${f#./}; cp "$f" "../../clonia/${n//\//_}"; done
