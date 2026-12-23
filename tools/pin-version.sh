#!/bin/sh
# ============================================================
#  lock the config to one GitHub commit
#
#  usage:
#      sh tools/pin-version.sh <40-character-commit-sha>
#
#  writes:
#      configs/pinned/locket.conf
#      configs/pinned/locket-mitm-on.conf
#
#  The output files differ from the originals only in the
#  __COMMIT_SHA__ placeholder. Nothing else is rewritten.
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

# normalise to lower case
SHA=$(printf '%s' "$SHA" | tr 'A-F' 'a-f')

mkdir -p configs/pinned

for NAME in locket locket-mitm-on; do
  SRC="configs/$NAME.conf"
  DST="configs/pinned/$NAME.conf"
  if [ ! -f "$SRC" ]; then
    echo "error: missing $SRC (run from the package root)" >&2
    exit 1
  fi
  sed "s/__COMMIT_SHA__/$SHA/g" "$SRC" > "$DST"
  if grep -q "__COMMIT_SHA__" "$DST"; then
    echo "error: placeholder left in $DST" >&2
    exit 1
  fi
  echo "pinned: $DST"
done

echo
echo "commit: $SHA"
echo "script url:"
echo "  https://raw.githubusercontent.com/daiho007/locket-config/$SHA/js/locket-remoteconfig.js"
echo "  https://raw.githubusercontent.com/daiho007/locket-config/$SHA/js/locket-revenuecat.js"
echo
echo "next: import configs/pinned/locket.conf into your proxy app."
echo "note: files in configs/pinned/ are derived and are not listed in SHA256SUMS.txt."
