/* google.script.run replacement for the PWA.
   The app code keeps calling google.script.run.withSuccessHandler(...).fn(...) exactly as before;
   this file turns every call into a fetch() POST to the Apps Script web app (doPost in Code.gs). */
(function () {
  "use strict";
  var RETRY = { getLevel: 1, checkSession: 1, loadProgress: 1, getProfile: 1, adminList: 1 };
  var KEEP = { saveProgress: 1, logoutSession: 1 };   // may finish while the page is closing

  function apiUrl() {
    var u = String(window.HSK_API_URL || "").trim();
    return /^https:\/\/script\.google(usercontent)?\.com\//.test(u) ? u : "";
  }

  function post(fn, args, tries) {
    var url = apiUrl();
    if (!url) return Promise.reject(new Error("HSK_API_URL is not set in config.js"));
    var ctl = window.AbortController ? new AbortController() : null;
    var timer = ctl ? setTimeout(function () { ctl.abort(); }, 70000) : 0;
    var body = JSON.stringify({ fn: fn, args: args });
    var opt = {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },   // text/plain = simple request, no CORS preflight (Apps Script cannot answer one)
      body: body,
      redirect: "follow",
      credentials: "omit"
    };
    if (ctl) opt.signal = ctl.signal;
    if (KEEP[fn] && body.length < 60000) opt.keepalive = true;
    return fetch(url, opt).then(function (r) {
      clearTimeout(timer);
      return r.text().then(function (t) {
        try { return JSON.parse(t); }
        catch (e) { throw new Error("The API did not return JSON. Check the deployment: Execute as Me, Who has access = Anyone."); }
      });
    }).catch(function (err) {
      clearTimeout(timer);
      if (tries > 0 && RETRY[fn]) return post(fn, args, tries - 1);   // one quiet retry for read-only calls (cold start / flaky network)
      throw err;
    });
  }

  function runner(ok, fail) {
    var base = {
      withSuccessHandler: function (f) { return runner(f, fail); },
      withFailureHandler: function (f) { return runner(ok, f); },
      withUserObject: function () { return runner(ok, fail); }
    };
    return new Proxy(base, {
      get: function (t, k) {
        if (k in t) return t[k];
        if (typeof k !== "string" || k === "then") return undefined;
        return function () {
          var args = Array.prototype.slice.call(arguments);
          post(k, args, 1).then(function (res) {
            if (typeof ok === "function") ok(res);
          }, function (err) {
            if (typeof fail === "function") fail(err);
            else if (window.console) console.error("API " + k + ":", err);
          });
        };
      }
    });
  }

  window.google = { script: { run: runner(null, null) } };
})();
