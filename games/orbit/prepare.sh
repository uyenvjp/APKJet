set -eu
d="$1"
mkdir -p "$d/dex/lib/arm64-v8a"
"${ZIG:-zig}" cc -target aarch64-linux-musl -fno-stack-protector -nostdlib -shared -fPIC -O2 -Wl,-soname,libstarseed.so -Wl,-z,max-page-size=16384 orbit/levels.c -o "$d/dex/lib/arm64-v8a/libstarseed.so"
sed -e 's/studio.apkjet.cat/studio.apkjet.orbit/' -e 's/final int\[\] patterns.*/static { System.loadLibrary("starseed"); } private static native int seed(int level);/' -e 's/patterns\[(level-1)%10\]/seed(level)/' -e 's/MÈO SAO/MÈO SAO · ARM64/' cat/MainActivity.java > "$d/MainActivity.java"
