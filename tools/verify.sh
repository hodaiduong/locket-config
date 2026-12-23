#!/bin/sh
# ============================================================
#  self check for this package
#
#  usage (from the package root):
#      sh tools/verify.sh
#
#  1. verifies every file against SHA256SUMS.txt
#  2. lists every url / hostname that appears in the configs and scripts
#  3. confirms that no certificate, key or credential file exists
#  4. confirms that the scripts contain no network calls, no dynamic
#     code, no logging and no storage (comments are ignored)
#
#  read-only. It changes nothing.
# ============================================================
set -eu

echo "== 1. checksums =="
if [ -f SHA256SUMS.txt ]; then
  shasum -a 256 -c SHA256SUMS.txt
else
  echo "SHA256SUMS.txt not found" >&2
  exit 1
fi

echo
echo "== 2. every url and hostname in the package =="
grep -RInE "https?://[a-zA-Z0-9._-]+" --include="*.conf" --include="*.js" . \
  | grep -v "^./README.md" || true

echo
echo "== 3. certificate / key / credential files =="
FOUND=$(find . -type f \( -name "*.pem" -o -name "*.crt" -o -name "*.cer" \
  -o -name "*.der" -o -name "*.p12" -o -name "*.pfx" -o -name "*.key" \
  -o -name "*.mobileconfig" -o -name "*.mobileprovision" \) | sort)
if [ -n "$FOUND" ]; then
  echo "unexpected files:"
  echo "$FOUND"
  exit 1
fi
echo "none"

echo
echo "== 4. forbidden calls in the scripts =="
BAD=$(for f in js/*.js; do
        grep -v '^[[:space:]]*//' "$f" \
          | grep -nE 'eval\(|new Function\(|import\(|fetch\(|new XMLHttpRequest|window\.XMLHttpRequest|\$httpClient|new WebSocket|sendBeacon|console\.|localStorage|sessionStorage|setTimeout\(' \
          | sed "s|^|$f:|"
      done || true)
if [ -n "$BAD" ]; then
  echo "unexpected:"
  echo "$BAD"
  exit 1
fi
echo "none"

echo
echo "OK"
