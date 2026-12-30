#!/bin/bash
# Installs Bloodshot, at the version our films are made with, on a fresh Ubuntu 24.04 machine, and builds the player.
#
#   sudo bash setup.sh [DIR]          DIR is where it goes, /opt/bloodshot-films by default. About 3 minutes.
#   DIR/player --size 640x360 --scale 1 --stills look --at f0,f45      in the folder with model.glb and film.json
#   DIR/build FILM.blood              builds a film with code of its own to DIR/bloodshot/target/FILM
#
# Bloodshot refuses to run as root, so everything runs as the user "bloodshot". Set CACHE to a folder that holds the
# three archives, and they aren't downloaded. Every archive is checked against the sums below.
# On a Mac: get the same commit, then ./scripts/bloodshot setup --no-oidn, and build the player there.
set -euo pipefail
COMMIT=6020ec00e1a431e1d2ced022167389ccaba88e89 # 2026-12-30
HERE=$(cd "$(dirname "$0")" && pwd)
DIR=${1:-/opt/bloodshot-films}
CACHE=${CACHE:-}
[ "$(uname -s)-$(uname -m)" = Linux-x86_64 ] || { echo "This script is for Linux on x86-64."; exit 1; }
[ "$(id -u)" = 0 ] || { echo "Run it as root: it installs packages and makes a user."; exit 1; }

export DEBIAN_FRONTEND=noninteractive
apt-get update -qq || true
apt-get install -y -qq --no-install-recommends ca-certificates clang-19 lld-19 glslc mesa-vulkan-drivers libvulkan-dev libwayland-dev \
  libxcb1-dev libxkbcommon-dev libfontconfig-dev libharfbuzz-dev libfreetype-dev libfribidi-dev libicu-dev libglu1-mesa-dev \
  libcairo2-dev libpng-dev libexif-dev zlib1g-dev libx11-dev libx11-xcb-dev libxkbcommon-x11-dev libxcb-cursor-dev \
  libxcb-xkb-dev libpango1.0-dev fonts-dejavu-core fonts-liberation fonts-noto-core jq unzip xz-utils curl util-linux >/dev/null

id bloodshot >/dev/null 2>&1 || useradd -r -M -d "$DIR/home" -s /bin/bash bloodshot
mkdir -p "$DIR/home/.local/opt/wgpu-29" "$DIR/ffmpeg" "$DIR/archives"

get() { # name sum url
  local f="$DIR/archives/$1"
  if [ -n "$CACHE" ] && [ -f "$CACHE/$1" ]; then cp "$CACHE/$1" "$f"; fi
  [ -f "$f" ] || curl -fsSL -o "$f" "$3"
  echo "$2  $f" | sha256sum -c --quiet || { echo "$1 is not the archive we tested. Put the right one into a folder and set CACHE to it."; rm -f "$f"; exit 1; }
}
get bloodshot.tgz 92ad778054ebc1314b24294a1ba6864938740cee7fd2e1834ce174160f5f2798 "https://codeload.github.com/anomalyco/bloodshot/tar.gz/$COMMIT"
get wgpu.zip 95a4d90c071005a98d03eab348beaa6b07e16eb00d1dcdb9f8348f75eb97ec5a https://github.com/gfx-rs/wgpu-native/releases/download/v29.0.1.1/wgpu-linux-x86_64-release.zip
# This link always names the newest build of FFmpeg 8.1, so the sum fails once there is a newer one: use CACHE then.
get ffmpeg.tar.xz f29f2727edf7ee76c624a88ab63e4406120f6f92c648d02c02710738d471db60 https://github.com/BtbN/FFmpeg-Builds/releases/download/latest/ffmpeg-n8.1-latest-linux64-gpl-shared-8.1.tar.xz

rm -rf "$DIR/bloodshot"; mkdir "$DIR/bloodshot"
tar xzf "$DIR/archives/bloodshot.tgz" -C "$DIR/bloodshot" --strip-components=1 --no-same-owner
tar xJf "$DIR/archives/ffmpeg.tar.xz" -C "$DIR/ffmpeg" --strip-components=1 --no-same-owner
unzip -qo "$DIR/archives/wgpu.zip" -d "$DIR/home/.local/opt/wgpu-29"

# Bloodshot's compiler clears the usual paths, so FFmpeg is named here. -L only when linking: elsewhere it is an error.
cat > "$DIR/cc" <<EOF
#!/bin/sh
L=-L$DIR/ffmpeg/lib
for a in "\$@"; do case "\$a" in -c|-fsyntax-only|-E|-S) L=;; esac; done
exec /usr/lib/llvm-19/bin/clang -I$DIR/ffmpeg/include \$L "\$@"
EOF
CERT=${SSL_CERT_FILE:-/etc/ssl/certs/ca-certificates.crt}
cp "$CERT" "$DIR/ca.crt"; chmod 644 "$DIR/ca.crt"
cat > "$DIR/env.sh" <<EOF
export HOME=$DIR/home LANG=C.UTF-8 PATH=$DIR/ffmpeg/bin:/usr/lib/llvm-19/bin:/usr/bin:/bin
export PKG_CONFIG_PATH=$DIR/ffmpeg/lib/pkgconfig LD_LIBRARY_PATH=$DIR/ffmpeg/lib LIBRARY_PATH=$DIR/ffmpeg/lib BLOOD_CC=$DIR/cc
export SSL_CERT_FILE=$DIR/ca.crt CURL_CA_BUNDLE=$DIR/ca.crt
EOF
# as.sh COMMAND...  runs it as "bloodshot", in the folder you are in. BLOODSHOT_ settings come along, nothing else does.
cat > "$DIR/as.sh" <<EOF
#!/bin/bash
keep=(); while IFS= read -r v; do keep+=("\$v"); done < <(env | grep '^BLOODSHOT_')
run=(env -i "\${keep[@]}" bash -c '. $DIR/env.sh; exec "\$@"' - "\$@")
[ "\$(id -u)" = 0 ] && exec setpriv --reuid bloodshot --regid bloodshot --init-groups "\${run[@]}"
exec "\${run[@]}"
EOF
cat > "$DIR/player" <<EOF
#!/bin/bash
[ "\$(id -u)" = 0 ] && chown bloodshot . # it writes its pictures into this folder
exec $DIR/as.sh $DIR/bloodshot/target/player "\$@"
EOF
cat > "$DIR/build" <<EOF
#!/bin/bash
cp "\$1" $DIR/bloodshot/src/examples/flagship/ && cd $DIR/bloodshot && exec $DIR/as.sh ./scripts/bloodshot build "\$(basename "\$1" .blood)"
EOF
chmod 755 "$DIR"/{cc,as.sh,player,build}
chown -R bloodshot "$DIR/bloodshot" "$DIR/home"

cd "$DIR/bloodshot"
# The compiler comes from its own release, which this script checks against sums in the archive above.
"$DIR/as.sh" env ${HTTPS_PROXY:+HTTPS_PROXY="$HTTPS_PROXY"} ./scripts/bloodshot setup --no-oidn | tail -3
"$DIR/build" "$HERE/player.blood"
echo "Ready: $DIR/player"
