#!/bin/sh
# Portable builds use Chromium's user namespaces where available. On systems
# that restrict them, accept an existing system-installed Chromium helper.
set -eu
here=$(dirname -- "$(readlink -f -- "$0")")
unset CHROME_DEVEL_SANDBOX
for helper in /usr/lib/chromium/chrome-sandbox /usr/lib/chromium-browser/chrome-sandbox /opt/google/chrome/chrome-sandbox; do
  [ -f "$helper" ] && [ -x "$helper" ] && [ -u "$helper" ] || continue
  case "$(stat -Lc '%u:%a' -- "$helper")" in
    0:4755|0:4711)
      export CHROME_DEVEL_SANDBOX="$helper"
      break
      ;;
  esac
done
exec "$here/@BIN@.bin" "$@"
