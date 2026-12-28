#!/usr/bin/env bash
set -eu
cd "$(dirname "$0")"
: "${SDK_DIR:?Set SDK_DIR and ECJ_JAR first}"
: "${ECJ_JAR:?Set ECJ_JAR}"
: "${SIGN_STORE:?Path to a development PKCS12 keystore outside the Site}"
: "${SIGN_PASS:?Set SIGN_PASS for the development certificate}"
b="$SDK_DIR/android-15"
jar="$SDK_DIR/android-35/android.jar"
for name in "$@"; do
  case "$name" in
    neon) label="Neon Drift"; orientation="portrait";;
    kiem) label="Kiếm Vân"; orientation="landscape";;
    orbit) label="Mèo Sao ARM64"; orientation="portrait";;
    cat) label="Mèo Sao"; orientation="portrait";;
    *) exit 1;;
  esac
  d=$(mktemp -d)
  trap 'rm -rf "$d"' EXIT
  cat > "$d/AndroidManifest.xml" <<EOF2
<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android" package="studio.apkjet.${name}" android:versionCode="1" android:versionName="1.0">
  <uses-sdk android:minSdkVersion="23" android:targetSdkVersion="35" />
  <application android:allowBackup="false" android:label="${label}" android:theme="@android:style/Theme.Material.NoActionBar.Fullscreen" android:hardwareAccelerated="true">
    <activity android:name=".MainActivity" android:screenOrientation="${orientation}" android:exported="true">
      <intent-filter>
        <action android:name="android.intent.action.MAIN"/>
        <category android:name="android.intent.category.LAUNCHER"/>
      </intent-filter>
    </activity>
  </application>
</manifest>
EOF2
  args=()
  mkdir -p "$d/res/values"
  echo "<resources><string name=\"title\">$label</string></resources>" > "$d/res/values/strings.xml"
  if [ "$name" = "orbit" ]; then
    bash orbit/prepare.sh "$d"
  elif [ -d "$name/assets" ]; then
    sed "s/package studio.apkjet.web;/package studio.apkjet.$name;/" Web.java > "$d/MainActivity.java"
    args+=(-A "$name/assets")
  else
    cp "$name/MainActivity.java" "$d/"
  fi
  mkdir -p "$d/classes" "$d/dex"
  java -jar "$ECJ_JAR" -proc:none -1.8 -nowarn -encoding UTF-8 -bootclasspath "$jar" -d "$d/classes" "$d/MainActivity.java"
  "$b/d8" --min-api 23 --release --lib "$jar" --output "$d/dex" "$d"/classes/studio/apkjet/*/*.class
  "$b/aapt" package -f -M "$d/AndroidManifest.xml" -I "$jar" -S "$d/res" "${args[@]}" -F "$d/app.apk"
  (cd "$d/dex" && zip -qr "$d/app.apk" .)
  "$b/zipalign" -f 4 "$d/app.apk" "$d/aligned.apk"
  apk="../dist/demo/$name.apk"
  "$b/apksigner" sign --ks "$SIGN_STORE" --ks-pass env:SIGN_PASS --v4-signing-enabled false --out "$apk" "$d/aligned.apk"
  "$b/apksigner" verify --verbose "$apk"
  "$b/aapt" dump badging "$apk" | head -9
  rm -rf "$d"
  trap - EXIT
done
