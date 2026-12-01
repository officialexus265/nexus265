(function () {
  "use strict";

  var ENABLED_KEY = "nexus265:diagnostics-enabled";
  var STORAGE_KEY = "nexus265:diagnostics";
  var MAX_ENTRIES = 30;
  if (window.__NEXUS265_DIAGNOSTICS_INSTALLED__) return;
  window.__NEXUS265_DIAGNOSTICS_INSTALLED__ = true;

  function enabled() {
    try { return window.localStorage.getItem(ENABLED_KEY) === "1"; }
    catch (_) { return false; }
  }

  function clean(value, limit) {
    return String(value || "")
      .replace(/(https?:\/\/[^\s?#]+)\?[^\s#]*/g, "$1")
      .replace(/([?&](?:token|key|secret|password|authorization)=)[^&\s]*/gi, "$1[redacted]")
      .slice(0, limit);
  }

  function save(entry) {
    if (!enabled()) return;
    try {
      var entries = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || "[]");
      if (!Array.isArray(entries)) entries = [];
      var last = entries[entries.length - 1];
      if (last && last.message === entry.message && last.path === entry.path &&
          Date.now() - new Date(last.time).getTime() < 1500) return;
      entries.push(entry);
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(entries.slice(-MAX_ENTRIES)));
    } catch (_) {
      // Diagnostics must never interfere with the application.
    }
  }

  function record(type, error, fallbackMessage) {
    if (!enabled()) return;
    var err = error instanceof Error ? error : null;
    var message = err ? err.message : (fallbackMessage || "Unknown browser error");
    var stack = err && err.stack ? err.stack : "";
    save({
      time: new Date().toISOString(),
      type: type,
      name: clean(err && err.name ? err.name : type, 120),
      message: clean(message, 1800),
      stack: clean(stack, 6000),
      path: clean(window.location.pathname, 300)
    });
  }

  window.addEventListener("error", function (event) {
    if (event && event.error) {
      record("window.error", event.error, event.message);
    } else if (event && event.target && (event.target.src || event.target.href)) {
      record("resource.error", null, "Failed to load resource: " +
        clean(event.target.src || event.target.href, 500));
    } else if (event) {
      record("window.error", null, event.message || "Uncaught browser error");
    }
  }, true);

  window.addEventListener("unhandledrejection", function (event) {
    var reason = event && event.reason;
    if (reason instanceof Error) record("unhandledrejection", reason);
    else record("unhandledrejection", null,
      typeof reason === "string" ? reason : "Unhandled promise rejection (non-Error reason)");
  });
})();
