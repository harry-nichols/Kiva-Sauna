#!/bin/bash
# Sets up this Mac to make the gallery's pictures, and starts the helper. Free, and everything goes in ~/KivaRenders (about 3 GB).
#   KIVA_OWNER=<user ID> bash setup-mac.sh ~/Downloads/<the key file from Firebase>.json      set up. Only this person's requests are made, and the key file is moved out of Downloads
#   bash setup-mac.sh                                                    update an earlier set-up: the key and the person stay as they are
#   bash setup-mac.sh                                                    with no key yet: install everything and make one test picture, without starting the helper
#   bash setup-mac.sh stop                                               stop it and don't start it again
# After that it runs whenever you are logged in, looks for work every 20 seconds and keeps the Mac awake only while making a picture.
set -euo pipefail
D="$HOME/KivaRenders"; NAME=kiva.renders; PLIST="$HOME/Library/LaunchAgents/$NAME.plist"; SITE=https://github.com/harry-nichols/Sama-Sauna.git
BY=2026-12-24   # packages published after this day are left alone, also the ones that others bring along
UV=0.14.0; UV_FILE="https://files.pythonhosted.org/packages/4f/b6/53273f03693939d28b735d44d37dadd578187efefab8f91e1b3fdfb5dbfe/uv-$UV-py3-none-macosx_11_0_arm64.whl"; UV_SUM=facb765f1064d5831935155ff350e181a691aeb57671edac3df03e4fc19c43ee
if [ "${1:-}" = stop ]; then launchctl bootout "gui/$(id -u)/$NAME" 2>/dev/null || true; rm -f "$PLIST"; echo "Stopped. Delete $D to remove everything."; exit; fi
[ "$(uname -sm)" = "Darwin arm64" ] || { echo "This is for a Mac with an Apple chip."; exit 1; }
xcode-select -p >/dev/null 2>&1 || { echo "First run: xcode-select --install   Then run this again."; exit 1; }
mkdir -p "$D/bin" "$D/node" "$D/test" "$HOME/Library/LaunchAgents"
if [ -n "${KIVA_OWNER:-}" ]; then [[ "$KIVA_OWNER" =~ ^[A-Za-z0-9]+$ ]] || { echo "KIVA_OWNER is the User UID in the Firebase console, under Authentication > Users."; exit 1; }; echo "$KIVA_OWNER" > "$D/owner.txt"; fi
if [ -n "${1:-}" ]; then grep -q '"private_key"' "$1" || { echo "$1 is not a Firebase key file."; exit 1; }; chmod 600 "$1"; mv "$1" "$D/key.json"; fi
if [ -f "$D/key.json" ] && [ ! -s "$D/owner.txt" ]; then echo "Say whose requests to make: KIVA_OWNER=<their User UID in the Firebase console, under Authentication > Users> bash setup-mac.sh"; exit 1; fi

echo "1/4 The site"; [ -d "$D/site" ] || git clone -q --depth 1 "$SITE" "$D/site"
git -C "$D/site" remote set-url origin "$SITE"; git -C "$D/site" fetch -q --depth 1 origin "${KIVA_BRANCH:-main}"; git -C "$D/site" reset -q --hard FETCH_HEAD   # a copy of its own, always the same as the live site
H="$D/helper.new"; rm -rf "$H"; mkdir "$H"; cp -R "$D/site/tools/render" "$D/site/tools/serve.cjs" "$H/"   # the scripts that run on this Mac have their own folder, which nothing but this set-up changes
echo "2/4 Blender (a big download)"
export UV_PYTHON_INSTALL_DIR="$D/python" UV_CACHE_DIR="$D/cache" PLAYWRIGHT_BROWSERS_PATH="$D/browsers" npm_config_cache="$D/cache/npm" MODULES="$D/node/node_modules" SITE_REPO="$D/site"
if [ "$("$D/bin/uv" --version 2>/dev/null | cut -d' ' -f2)" != "$UV" ]; then
  curl -fsSL -o "$D/uv.zip" "$UV_FILE"; echo "$UV_SUM  $D/uv.zip" | shasum -a 256 -c - >/dev/null; unzip -qjo "$D/uv.zip" '*/uv' -d "$D/bin"; chmod +x "$D/bin/uv"; rm "$D/uv.zip"
fi
[ -d "$D/v" ] || "$D/bin/uv" venv -q --python 3.13 "$D/v"
"$D/bin/uv" pip install -q --python "$D/v/bin/python" --exclude-newer "$BY" -r "$H/render/requirements.txt"
NODE="$("$D/v/bin/python" -c 'import nodejs_wheel, os; print(os.path.join(os.path.dirname(nodejs_wheel.__file__), "bin", "node"))')"
echo "3/4 The site's 3D library and a browser to read it with"
[ -f "$D/node/package.json" ] || echo '{"private":true}' > "$D/node/package.json"
NPM="$(dirname "$NODE")/../lib/node_modules/npm/bin/npm-cli.js"
(cd "$D/node" && PATH="$(dirname "$NODE"):$PATH" "$NODE" "$NPM" install --silent --no-audit --no-fund --ignore-scripts --before "$BY" three@0.187.0 3d-tiles-renderer@0.5.5 playwright@1.61.0 && "$NODE" node_modules/playwright/cli.js install chromium >/dev/null)
echo "4/4 Sky and ground pictures"; "$D/v/bin/python" "$H/render/fetch.py" "$D/work" >/dev/null; ln -sfn "$D/work/ph" "$D/test/ph"
"$NODE" "$H/render/export.cjs" "$D/site" "$D/test/exp/phase1" phase1 > "$D/test/log.txt" 2>&1 || { cat "$D/test/log.txt"; echo "The site could not be read here, so the helper stays as it was."; exit 1; }
launchctl bootout "gui/$(id -u)/$NAME" 2>/dev/null || true; rm -rf "$D/helper"; mv "$H" "$D/helper"

if [ ! -f "$D/key.json" ]; then
  echo "Test picture"
  time caffeinate -i "$D/v/bin/python" "$D/helper/render/render.py" --work "$D/test" --phase phase1 --view veranda --width 2048 --samples 40 --device auto --out "$D/test/test.png" | grep '^>>'
  echo "Installed, and the test picture is $D/test/test.png. To start the helper: KIVA_OWNER=<user ID> bash setup-mac.sh ~/Downloads/<key file>.json"; exit
fi

cat > "$PLIST" <<P
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
 <key>Label</key><string>$NAME</string>
 <key>ProgramArguments</key><array><string>$D/v/bin/python</string><string>$D/helper/render/worker.py</string><string>--site</string><string>$D/site</string><string>--work</string><string>$D/work</string><string>--key</string><string>$D/key.json</string><string>--owner</string><string>$(cat "$D/owner.txt")</string><string>--node</string><string>$NODE</string><string>--modules</string><string>$MODULES</string><string>--follow</string></array>
 <key>EnvironmentVariables</key><dict><key>PLAYWRIGHT_BROWSERS_PATH</key><string>$D/browsers</string><key>PATH</key><string>/usr/bin:/bin:/usr/sbin:/sbin</string></dict>
 <key>RunAtLoad</key><true/><key>KeepAlive</key><true/><key>ThrottleInterval</key><integer>60</integer><key>LowPriorityIO</key><true/><key>Nice</key><integer>5</integer>
 <key>StandardOutPath</key><string>$D/helper.log</string><key>StandardErrorPath</key><string>$D/helper.log</string>
</dict></plist>
P
sleep 1; launchctl bootstrap "gui/$(id -u)" "$PLIST"
echo "Ready. Ask for a picture on the site and it will appear in your gallery. What it is doing: $D/helper.log"
echo "If the key file from Firebase is still in Downloads, delete it: the helper has its own."
