// ============================================================
//  Locket - Remote Config response rewrite
//  File:    js/locket-remoteconfig.js
//  Version: 1.0.1
//  Host:    firebaseremoteconfig.googleapis.com
//
//  WHAT THIS SCRIPT DOES
//    1. Runs only for an HTTP 200 response coming from that exact
//       host, for a request whose User-Agent contains "Locket".
//       Every other response is returned untouched.
//    2. Parses the JSON body. If the body is not valid JSON, or
//       "entries" is missing / not an object, the body is returned
//       unchanged. Nothing is invented.
//    3. Inside "entries" it changes exactly four keys:
//         feature_gates                       15 Gold gates -> "enabled"
//         camera                              2 duration keys
//         camera_roll                         5 duration keys
//         longer_camera_roll_videos_enabled   "true"
//       Unknown keys and unknown sub-keys inside those JSON strings
//       are preserved exactly as the server sent them.
//    4. Sends the same JSON back with only those values changed.
//
//  WHAT THIS SCRIPT DOES NOT DO
//    - No network access of any kind: no fetch, no XMLHttpRequest,
//      no $httpClient, no WebSocket, no beacon.
//    - No eval, no new Function, no dynamic import, no remote code,
//      no update channel. The script never loads anything at runtime.
//    - No obfuscation, no encoding of logic, no base64 payloads.
//    - No logging and no storage: nothing is written to disk or to
//      console, no sensitive data is kept anywhere.
//    - Only two headers are read, both locally: User-Agent and Host.
//      Tokens, cookies, Authorization, device identifiers and any body
//      other than the one described above are never read or forwarded.
//    - Contacts, phone numbers, tracking / ATT permissions,
//      notifications, debug menus, CDN rewriting, storage buckets,
//      cache settings and privacy switches are NOT touched.
//    - No security mechanism of the app is modified or disabled.
//
//  LIMITS
//    - Body: at most 262144 characters. Larger bodies pass through
//      unchanged (the .conf uses max-size=262144 for the same reason).
//    - Runtime: 800 ms budget. If exceeded, the body passes through
//      unchanged.
//    - Scope: only makes the app read the Gold feature gates as
//      enabled. Nothing is granted on Google / Locket servers.
// ============================================================

var SCRIPT_VERSION = "1.0.1";

var TARGET_HOST = "firebaseremoteconfig.googleapis.com";
var TARGET_PREFIX = "https://" + TARGET_HOST + "/";
var UA_PATTERN = /^(?:Locket|com\.locketcamera)(?:[\/\s-]|$)/i;

var MAX_BODY_CHARS = 262144;
var MAX_RUNTIME_MS = 800;
var START_MS = new Date().getTime();

// Gold feature gates. These are the only gate keys written.
var GOLD_GATES = [
  "app_icon_picker",
  "camera_roll",
  "camera_theme",
  "locket_views",
  "long_captions",
  "longer_video",
  "unlimited_friends",
  "priority_support",
  "profile_badge",
  "remove_ads",
  "video",
  "custom_widget_frames",
  "camera_filter_sheet",
  "streak_recovery",
  "streak_reminders"
];

// Plain string entries. Only this one key is written.
var SCALAR_ENTRIES = {
  "longer_camera_roll_videos_enabled": "true"
};

// Entries whose value is a JSON string: only these sub-keys are merged,
// everything else inside the string stays as the server sent it.
var JSON_ENTRIES = {
  "camera": {
    "gold_max_duration": 60,
    "max_duration": 60
  },
  "camera_roll": {
    "gold_max_duration": 30,
    "video_max_duration": 30,
    "max_duration": 30,
    "trim_max_duration": 30,
    "camera_roll_max_duration": 30
  }
};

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

function applyGates(entries) {
  var current = entries.feature_gates;
  var gates = null;

  if (typeof current === "string" && current.length > 0) {
    try { gates = JSON.parse(current); } catch (e) { gates = null; }
  } else if (current && typeof current === "object" && !(current instanceof Array)) {
    gates = current;
  }

  if (!gates || typeof gates !== "object" || gates instanceof Array) gates = {};

  var changed = false;
  for (var i = 0; i < GOLD_GATES.length; i++) {
    var name = GOLD_GATES[i];
    if (gates[name] !== "enabled") {
      gates[name] = "enabled";
      changed = true;
    }
  }

  if (changed) entries.feature_gates = JSON.stringify(gates);
}

function mergeJsonEntry(entries, key, patch) {
  var current = entries[key];
  var parsed = null;

  if (typeof current === "string" && current.length > 0) {
    try { parsed = JSON.parse(current); } catch (e) { parsed = null; }
  } else if (current && typeof current === "object" && !(current instanceof Array)) {
    parsed = current;
  }

  // Missing or invalid structure: leave the entry exactly as it is.
  if (!parsed || typeof parsed !== "object" || parsed instanceof Array) return;

  var changed = false;
  for (var k in patch) {
    if (!hasOwn(patch, k)) continue;
    if (parsed[k] !== patch[k]) {
      parsed[k] = patch[k];
      changed = true;
    }
  }

  if (changed) entries[key] = JSON.stringify(parsed);
}

(function () {
  var raw = ($response && typeof $response.body === "string") ? $response.body : "";
  if (!raw) { $done({}); return; }

  // Only successful responses are processed. Redirects, 3xx, 4xx, 5xx,
  // and anything else go straight back to the app.
  var status = responseStatus();
  if (status !== null && status !== 200) { passThrough(raw); return; }

  // Only Locket traffic. Any other app is left byte for byte alone.
  var ua = readHeader($request ? $request.headers : null, "User-Agent");
  if (!UA_PATTERN.test(String(ua).trim())) { passThrough(raw); return; }

  // Host check, when the proxy gives us the request URL or Host header.
  var url = ($request && typeof $request.url === "string") ? $request.url : "";
  var hostHeader = readHeader($request ? $request.headers : null, "Host");
  if (hostHeader && hostHeader.toLowerCase() !== TARGET_HOST) { passThrough(raw); return; }
  if (url && url.indexOf(TARGET_PREFIX) !== 0) { passThrough(raw); return; }

  if (raw.length > MAX_BODY_CHARS) { passThrough(raw); return; }
  if (outOfBudget()) { passThrough(raw); return; }

  var obj = null;
  try { obj = JSON.parse(raw); } catch (e) { passThrough(raw); return; }
  if (!obj || typeof obj !== "object" || obj instanceof Array) { passThrough(raw); return; }

  if (!obj.entries || typeof obj.entries !== "object" || obj.entries instanceof Array) {
    passThrough(raw);
    return;
  }

  var entries = obj.entries;

  try {
    applyGates(entries);

    for (var s in SCALAR_ENTRIES) {
      if (!hasOwn(SCALAR_ENTRIES, s)) continue;
      if (entries[s] !== SCALAR_ENTRIES[s]) entries[s] = SCALAR_ENTRIES[s];
    }

    for (var j in JSON_ENTRIES) {
      if (!hasOwn(JSON_ENTRIES, j)) continue;
      if (outOfBudget()) break;
      mergeJsonEntry(entries, j, JSON_ENTRIES[j]);
    }
  } catch (e) {
    passThrough(raw);
    return;
  }

  if (outOfBudget()) { passThrough(raw); return; }

  var out;
  try { out = JSON.stringify(obj); } catch (e) { passThrough(raw); return; }

  $done({ body: out });
})();
