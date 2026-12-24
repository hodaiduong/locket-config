// ============================================================
//  Locket - RevenueCat customer info rewrite
//  File:    js/locket-revenuecat.js
//  Version: 1.0.1
//  Host:    api.revenuecat.com
//
//  WHAT THIS SCRIPT DOES
//    1. Runs only for an HTTP 200 JSON response from that exact host,
//       for a request whose User-Agent contains "Locket", on the
//       endpoints /v1/receipts and /v1/subscribers/<id>.
//    2. Requires a top-level "subscriber" object. If it is missing,
//       the body is returned unchanged.
//    3. Inside subscriber.entitlements it writes one entitlement id,
//       "Gold": it sets
//         expires_date                    -> 2099-01-09T01:04:17Z
//         grace_period_expires_date       -> null
//       and keeps every other field of that entitlement exactly as the
//       server sent it (purchase_date, product_identifier, etc.).
//       If the entitlement did not exist at all, it is created with
//       those three fields and nothing else.
//    4. Everything else in the response - subscriptions, receipts,
//       non_subscriptions, original_app_user_id, attributes, other
//       entitlements - is returned untouched.
//
//  WHAT THIS SCRIPT DOES NOT DO
//    - No network access of any kind: no fetch, no XMLHttpRequest,
//      no $httpClient, no WebSocket, no beacon.
//    - No eval, no new Function, no dynamic import, no remote code.
//    - No obfuscation, no encoded logic, no base64 payloads.
//    - No logging and no storage.
//    - Only two headers are read, both locally: User-Agent and Host.
//      Tokens, cookies, Authorization, device identifiers are never
//      read or forwarded.
//    - No security mechanism of the app is modified or disabled.
//
//  LIMITS
//    - Body: at most 262144 characters; larger bodies pass through.
//    - Runtime: 800 ms budget; if exceeded, the body passes through.
//    - This changes only what the app is told about the account. It
//      grants nothing on RevenueCat / Locket servers, and the app may
//      re-check later; see README section "Giới hạn".
// ============================================================

var SCRIPT_VERSION = "1.0.1";

var TARGET_HOST = "api.revenuecat.com";
var TARGET_PREFIX = "https://" + TARGET_HOST + "/";
var PATH_PATTERN = /^https:\/\/api\.revenuecat\.com\/v1\/(receipts|subscribers\/[^\/?]+)(\?.*)?$/;

var UA_PATTERN = /^(?:Locket|com\.locketcamera)(?:[\/\s-]|$)/i;
var ENTITLEMENT_ID = "Gold";
var FAR_FUTURE = "2099-01-09T01:04:17Z";

var MAX_BODY_CHARS = 262144;
var MAX_RUNTIME_MS = 800;
var START_MS = new Date().getTime();

function hasOwn(obj, key) {
  return Object.prototype.hasOwnProperty.call(obj, key);
}

function outOfBudget() {
  return (new Date().getTime() - START_MS) > MAX_RUNTIME_MS;
}

function readHeader(headers, name) {
  if (!headers || typeof headers !== "object") return "";
  if (typeof headers[name] === "string") return headers[name];
  var lower = name.toLowerCase();
  for (var k in headers) {
    if (!hasOwn(headers, k)) continue;
    if (String(k).toLowerCase() !== lower) continue;
    var v = headers[k];
    if (typeof v === "string") return v;
    if (v && typeof v === "object" && typeof v[0] === "string") return v[0];
  }
  return "";
}

function responseStatus() {
  if (!$response || typeof $response !== "object") return null;
  var s = $response.status;
  if (typeof s === "number") return s;
  if (typeof s === "string" && /^[0-9]{3}$/.test(s)) return parseInt(s, 10);
  var c = $response.statusCode;
  if (typeof c === "number") return c;
  if (typeof c === "string" && /^[0-9]{3}$/.test(c)) return parseInt(c, 10);
  return null;
}

function passThrough(raw) {
  if (typeof raw === "string" && raw.length > 0) {
    $done({ body: raw });
  } else {
    $done({});
  }
}

(function () {
  var raw = ($response && typeof $response.body === "string") ? $response.body : "";
  if (!raw) { $done({}); return; }

  var status = responseStatus();
  if (status !== null && status !== 200) { passThrough(raw); return; }

  var ua = readHeader($request ? $request.headers : null, "User-Agent");
  if (!UA_PATTERN.test(String(ua).trim())) { passThrough(raw); return; }

  var url = ($request && typeof $request.url === "string") ? $request.url : "";
  var hostHeader = readHeader($request ? $request.headers : null, "Host");
  if (hostHeader && hostHeader.toLowerCase() !== TARGET_HOST) { passThrough(raw); return; }
  if (url) {
    if (url.indexOf(TARGET_PREFIX) !== 0 || !PATH_PATTERN.test(url)) {
      passThrough(raw);
      return;
    }
  }

  if (raw.length > MAX_BODY_CHARS) { passThrough(raw); return; }
  if (outOfBudget()) { passThrough(raw); return; }

  var obj = null;
  try { obj = JSON.parse(raw); } catch (e) { passThrough(raw); return; }
  if (!obj || typeof obj !== "object" || obj instanceof Array) { passThrough(raw); return; }

  var sub = obj.subscriber;
  if (!sub || typeof sub !== "object" || sub instanceof Array) { passThrough(raw); return; }

  var changed = false;

  try {
    // Wrong type where an object belongs: the structure is invalid, so the
    // whole body goes back untouched instead of being repaired here.
    if (sub.entitlements !== undefined && sub.entitlements !== null) {
      if (typeof sub.entitlements !== "object" || sub.entitlements instanceof Array) {
        passThrough(raw);
        return;
      }
    }

    if (!sub.entitlements) {
      sub.entitlements = {};
      changed = true;
    }

    var current = sub.entitlements[ENTITLEMENT_ID];
    var next;

    if (current && typeof current === "object" && !(current instanceof Array)) {
      // Keep the existing entitlement object, change only two fields.
      next = current;
      if (next.expires_date !== FAR_FUTURE) {
        next.expires_date = FAR_FUTURE;
        changed = true;
      }
      if (next.grace_period_expires_date !== null) {
        next.grace_period_expires_date = null;
        changed = true;
      }
    } else {
      // Entitlement absent: create it with the minimum fields the app reads.
      sub.entitlements[ENTITLEMENT_ID] = {
        expires_date: FAR_FUTURE,
        purchase_date: "2024-01-01T00:00:00Z",
        product_identifier: "com.locket.gold.yearly",
        grace_period_expires_date: null
      };
      changed = true;
    }
  } catch (e) {
    passThrough(raw);
    return;
  }

  if (!changed) { passThrough(raw); return; }
  if (outOfBudget()) { passThrough(raw); return; }

  var out;
  try { out = JSON.stringify(obj); } catch (e) { passThrough(raw); return; }

  $done({ body: out });
})();
