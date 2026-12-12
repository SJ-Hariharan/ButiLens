#!/usr/bin/env bash
# Standalone Android build. No external Maven dependencies or network requests.
set -euo pipefail
root="$(cd "$(dirname "$0")/.." && pwd)"
cd "$root"
sdk="${ANDROID_SDK_ROOT:-${ANDROID_HOME:-$root/.tools/sdk}}"
bt="$sdk/build-tools/35.0.0"
android="$sdk/platforms/android-35/android.jar"
main="$root/android/app/src/main"
out="$root/build/android"
if [[ ! -x "$bt/aapt2" || ! -f "$android" ]]; then
  echo 'Set ANDROID_HOME to an SDK with platforms/android-35 and build-tools/35.0.0.' >&2
  exit 1
fi
if [[ -z "${JAVA_HOME:-}" && -x /usr/libexec/java_home ]]; then
  JAVA_HOME="$(/usr/libexec/java_home -v 17)"
  export JAVA_HOME
fi
if [[ -n "${JAVA_HOME:-}" ]]; then export PATH="$JAVA_HOME/bin:$PATH"; fi
mkdir -p "$out" "$root/dist"
temp="$(mktemp -d "$out/run-XXXXXX")"
# Only delete this command's private compilation scratch files.
trap 'if [[ -d "$temp" && "$temp" == "$out"/run-* ]]; then rm -rf -- "$temp"; fi' EXIT
mkdir -p "$temp/classes" "$temp/gen" "$temp/assets" "$temp/dex"
cp dist/index.html "$temp/assets/index.html"
"$bt/aapt2" compile --dir "$main/res" -o "$temp/resources.zip"
"$bt/aapt2" link -I "$android" --manifest "$main/AndroidManifest.xml" --java "$temp/gen" \
    -A "$temp/assets" -o "$temp/app.apk" "$temp/resources.zip"
javac -encoding UTF-8 -source 8 -target 8 -Xlint:-options -bootclasspath "$bt/core-lambda-stubs.jar:$android" \
    -d "$temp/classes" "$main"/java/in/butilens/app/*.java "$temp"/gen/in/butilens/app/R.java
jar cf "$temp/code.jar" -C "$temp/classes" .
"$bt/d8" --release --min-api 28 --lib "$android" --output "$temp/dex" "$temp/code.jar"
(cd "$temp/dex" && zip -q "$temp/app.apk" classes.dex)
"$bt/zipalign" -P 16 -f 4 "$temp/app.apk" "$temp/aligned.apk"
# A locally generated development key. Never distribute the key with the source.
key="$out/development.keystore"
if [[ ! -f "$key" ]]; then
  keytool -genkeypair -keystore "$key" -alias butilens -storepass android -keypass android \
    -keyalg RSA -keysize 3072 -validity 10000 -dname 'CN=ButiLens Local Development'
  chmod 600 "$key"
fi
apk="$root/dist/ButiLens.apk"
"$bt/apksigner" sign --ks "$key" --ks-pass pass:android --key-pass pass:android --ks-key-alias butilens \
    --v4-signing-enabled false --out "$apk" "$temp/aligned.apk"
"$bt/apksigner" verify --verbose "$apk"
"$bt/zipalign" -P 16 -c 4 "$apk"
"$bt/aapt2" dump permissions "$apk"
ls -lh "$apk"
