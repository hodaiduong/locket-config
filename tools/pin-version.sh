#!/bin/sh
# ============================================================
#  lock the config to one GitHub commit   (v1.0.3)
#
#  usage:
#      sh tools/pin-version.sh <40-character-commit-sha>
#
#  writes:
#      configs/pinned/locket.conf                 raw.githubusercontent.com
#      configs/pinned/locket-mitm-on.conf         raw.githubusercontent.com
#      configs/pinned/locket-jsd.conf             cdn.jsdelivr.net  (fallback)
#      configs/pinned/locket-mitm-on-jsd.conf     cdn.jsdelivr.net  (fallback)
#
#  The jsDelivr pair is identical except every script-path is rewritten
#  to https://cdn.jsdelivr.net/gh/hodaiduong/locket-config@<sha>/...
#  Use it when raw.githubusercontent.com is blocked by your ISP.
#  Run it from the root of this package.
# ============================================================
set -eu

SHA="${1:-}"

if [ -z "$SHA" ]; then
  echo "usage: sh tools/pin-version.sh <40-character-commit-sha>" >&2
  exit 1
fi

case "$SHA" in
  *[!0-9a-fA-F]*)
    echo "error: commit sha must be 40 hex characters, got: $SHA" >&2
    exit 1
    ;;
esac

if [ "${#SHA}" -ne 40 ]; then
  echo "error: commit sha must be exactly 40 characters, got ${#SHA}" >&2
  exit 1
fi

SHA=$(printf '%s' "$SHA" | tr 'A-F' 'a-f')
mkdir -p configs/pinned

for NAME in locket locket-mitm-on; do
  SRC="configs/$NAME.conf"
  DST="configs/pinned/$NAME.conf"
  if [ ! -f "$SRC" ]; then
    echo "error: missing $SRC (run from the package root)" >&2
    exit 1
  fi
  sed -E "s#/hodaiduong/locket-config/[0-9a-f]{40}/#/hodaiduong/locket-config/$SHA/#g" "$SRC" > "$DST"
  JSD="configs/pinned/${NAME}-jsd.conf"
  sed -E -e "s#https://raw\.githubusercontent\.com/hodaiduong/locket-config/#https://cdn.jsdelivr.net/gh/hodaiduong/locket-config@#g" \
      -e "s#/[0-9a-f]{40}/#/$SHA/#g" "$DST" > "$JSD"
  echo "pinned: $DST"
  echo "pinned: $JSD"
done

echo
echo "commit: $SHA"
echo "script urls:"
echo "  https://raw.githubusercontent.com/hodaiduong/locket-config/$SHA/js/locket-remoteconfig.js"
echo "  https://raw.githubusercontent.com/hodaiduong/locket-config/$SHA/js/locket-revenuecat.js"
echo "fallback (jsDelivr):"
echo "  https://cdn.jsdelivr.net/gh/hodaiduong/locket-config@$SHA/js/locket-remoteconfig.js"
echo "  https://cdn.jsdelivr.net/gh/hodaiduong/locket-config@$SHA/js/locket-revenuecat.js"
echo
echo "next: import configs/pinned/locket-mitm-on.conf (or locket-mitm-on-jsd.conf if raw is blocked)."
echo "note: files in configs/pinned/ are derived and are not listed in SHA256SUMS.txt."
