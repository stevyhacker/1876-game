#!/usr/bin/env bash
# Private Linux runner. Use a disposable AVD and a known working GL path.
set -euo pipefail
cd "$(dirname "$0")/../.."
die() { echo "$*" >&2; exit 1; }

[[ $(uname -s) == Linux && -w /dev/kvm ]] || die 'Use a remote Linux runner with KVM.'
sdk=${ANDROID_HOME:-${ANDROID_SDK_ROOT:-}}
[[ -d "$sdk" ]] || die 'Set ANDROID_HOME to the Android SDK.'
export PATH="$sdk/platform-tools:$sdk/emulator:$sdk/cmdline-tools/latest/bin:$PATH"
for tool in adb emulator avdmanager Xvfb xvfb-run xauth setsid timeout node; do
  command -v "$tool" >/dev/null || die "Missing $tool"
done
games=(odbrana katun junak)
runner=mobile/tests/device.mjs
apk() { echo ".artifacts/mobile/packages/$1-debug.apk"; }
if [[ ${1:-} == --3d ]]; then
  games=(junak3d katun3d odbrana3d)
  runner=mobile/tests/three-device.mjs
  apk() { echo "mobile/android/app/build/outputs/apk/$1/debug/app-$1-debug.apk"; }
fi
for game in "${games[@]}"; do
  [[ -s $(apk "$game") ]] || die "Missing $(apk "$game"). See mobile/README.md for build commands."
done
export GAME_SERIAL=${GAME_SERIAL:-emulator-5582}
[[ $GAME_SERIAL =~ ^emulator-([0-9]{4})$ ]] || die 'Expected an emulator serial.'
port=${BASH_REMATCH[1]}
(( 5554 <= port && port <= 5682 && port % 2 == 0 )) || die 'Choose an even emulator port from 5554 to 5682.'
devices=$(adb devices)
if grep -q "^${GAME_SERIAL}[[:space:]]" <<<"$devices"; then die "$GAME_SERIAL is in use."; fi

mkdir -p device
scratch=$(mktemp -d "${TMPDIR:-/tmp}/1876-avd-XXXXXXXX")
export ANDROID_AVD_HOME="$scratch/avd"
name="Test1876_${scratch##*-}"
android() { adb -s "$GAME_SERIAL" "$@"; }
ours() { timeout 5 adb -s "$GAME_SERIAL" emu avd name 2>/dev/null | tr -d '\r' | grep -Fx "$name" >/dev/null; }
cleanup() {
  if [[ -n ${launcher:-} ]]; then
    if ours; then android emu kill >/dev/null || true; fi
    for _ in {1..20}; do
      kill -0 "$launcher" 2>/dev/null || break
      sleep .5
    done
    # Only the private process group created below, even if ADB never connected.
    if kill -0 "$launcher" 2>/dev/null; then kill -TERM -- "-$launcher" 2>/dev/null || true; fi
    wait "$launcher" 2>/dev/null || true
  fi
  rm -rf -- "$scratch"
}
trap cleanup EXIT
trap 'exit 130' INT TERM HUP
mkdir -p "$ANDROID_AVD_HOME"
avdmanager create avd --name "$name" --device pixel_7 \
  --package 'system-images;android-36;google_apis;x86_64' <<<no

# ANGLE left stale frames in victory/choice panels and standalone SwiftShader
# sometimes exited during winter. Use Mesa under a private virtual X server.
LIBGL_ALWAYS_SOFTWARE=1 setsid xvfb-run -a -s '-screen 0 1280x1600x24' \
  emulator -avd "$name" -port "$port" -no-window -no-snapshot -no-audio -no-boot-anim \
  -gpu host -feature -Vulkan -cores 4 -memory 4096 -camera-back none -camera-front none \
  >device/boot.log 2>&1 &
launcher=$!
booted=false
for _ in {1..120}; do
  kill -0 "$launcher" 2>/dev/null || break
  if [[ $(timeout 4 adb -s "$GAME_SERIAL" shell getprop sys.boot_completed 2>/dev/null) == 1 ]]; then
    booted=true
    break
  fi
  sleep 1
done
if ! $booted || ! ours; then tail -20 device/boot.log >&2; die 'Private emulator failed to boot.'; fi
android shell dumpsys SurfaceFlinger | grep 'GLES:' | tee device/renderer.txt
if grep -Eqi 'ANGLE|SwiftShader' device/renderer.txt; then die 'Unexpected Android translation layer.'; fi
grep -qi 'llvmpipe' device/renderer.txt || die 'Expected Mesa llvmpipe. Check the runner graphics stack.'
android shell settings put secure immersive_mode_confirmations confirmed
android shell input keyevent KEYCODE_MENU
android shell wm user-rotation lock 0
if [[ -n ${GAME_SIZE:-} || -n ${GAME_DENSITY:-} ]]; then
  [[ ${GAME_SIZE:-} =~ ^[1-9][0-9]{2,3}x[1-9][0-9]{2,3}$ && ${GAME_DENSITY:-} =~ ^[1-9][0-9]{2}$ ]] ||
    die 'Set both GAME_SIZE and GAME_DENSITY, e.g. 1440x3168 and 560.'
  android shell wm size "$GAME_SIZE"
  android shell wm density "$GAME_DENSITY"
fi
android shell wm size
android shell wm density
for game in "${games[@]}"; do
  ours || die 'Lost the private emulator.'
  android install "$(apk "$game")"
  CHECK_ROTATION=1 CHECK_CUTOUT=1 CHECK_FRAMES=1 timeout 250 node "$runner" "$game" || { echo "FAILED $game"; failed=1; }
  android shell am force-stop "me.bogosavljevic.$game.debug"
  if [[ $game == *3d ]]; then sleep 5; fi
done
android logcat -b events -d >device/events.log
if grep -E '(am_crash|am_anr).*me\.bogosavljevic\.' device/events.log; then die 'Android reported a crash or ANR.'; fi
test -z "${failed:-}" || exit 1
echo 'All three apps passed on the isolated emulator.'
