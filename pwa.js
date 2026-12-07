/* PWA glue: registers the service worker and shows a small "install the app" bar. */
(function () {
  "use strict";
  if ("serviceWorker" in navigator && /^https?:$/.test(location.protocol)) {
    window.addEventListener("load", function () {
      navigator.serviceWorker.register("sw.js").catch(function () {});
    });
  }

  var DKEY = "hsk-pwa-dismiss";
  var TX = {
    km: { t: "ដំឡើង app នៅលើទូរស័ព្ទ", b: "ដំឡើង", x: "បិទ", ios: "ចុចប៊ូតុង Share (រូបការ៉េមានព្រួញឡើង) រួចជ្រើស «Add to Home Screen»" },
    zh: { t: "安装到手机桌面", b: "安装", x: "关闭", ios: "点击“分享”按钮，然后选择“添加到主屏幕”" },
    en: { t: "Install the app on your phone", b: "Install", x: "Close", ios: "Tap the Share button, then choose “Add to Home Screen”" }
  };
  var dp = null, bar = null, txt = null, btn = null, cls = null, iosShown = false;

  function lang() {
    try { var l = (JSON.parse(localStorage.getItem("hsk3-km-v1")) || {}).lang; return l === "zh" || l === "en" ? l : "km"; }
    catch (e) { return "km"; }
  }
  function standalone() {
    return (window.matchMedia && matchMedia("(display-mode: standalone)").matches) || navigator.standalone === true;
  }
  function isIOS() {
    return /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  }
  function dismissed() {
    try { return Date.now() - Number(localStorage.getItem(DKEY) || 0) < 7 * 864e5; } catch (e) { return false; }
  }
  function remove() { if (bar && bar.parentNode) bar.parentNode.removeChild(bar); bar = null; }
  function relabel() {
    if (!bar) return;
    var t = TX[lang()];
    txt.textContent = iosShown ? t.ios : t.t;
    btn.textContent = t.b;
    btn.hidden = iosShown;
    cls.setAttribute("aria-label", t.x);
  }
  function build() {
    if (bar || standalone() || dismissed() || (!dp && !isIOS())) return;
    var st = document.createElement("style");
    st.textContent =
      ".pwabar{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(86px + env(safe-area-inset-bottom,0px));z-index:8;display:flex;align-items:center;gap:10px;width:max-content;max-width:min(460px,calc(100vw - 24px));padding:10px 10px 10px 16px;border-radius:18px;background:var(--surface,#fff);color:var(--ink,#111);border:1px solid var(--line,#ddd);box-shadow:var(--sh2,0 8px 24px rgba(0,0,0,.2));font-size:.92rem;line-height:1.5}" +
      ".pwabar span{flex:1;min-width:0;font-weight:600}" +
      ".pwabar .pi{flex:none;border:0;border-radius:12px;padding:8px 16px;min-height:40px;font-weight:700;color:#fff;background:var(--grad,#5B3FD9);cursor:pointer}" +
      ".pwabar .px{flex:none;border:0;background:none;color:var(--muted,#777);font-size:1.4rem;line-height:1;width:40px;height:40px;cursor:pointer}" +
      "@media (min-width:720px){.pwabar{bottom:20px}}";
    bar = document.createElement("div");
    bar.className = "pwabar";
    bar.setAttribute("role", "region");
    bar.appendChild(st);
    txt = document.createElement("span");
    btn = document.createElement("button"); btn.type = "button"; btn.className = "pi";
    cls = document.createElement("button"); cls.type = "button"; cls.className = "px"; cls.textContent = "×";
    bar.appendChild(txt); bar.appendChild(btn); bar.appendChild(cls);
    document.body.appendChild(bar);
    relabel();
    btn.addEventListener("click", function () {
      if (dp) {
        dp.prompt();
        dp.userChoice.then(function () { dp = null; remove(); }, function () {});
      } else { iosShown = true; relabel(); }
    });
    cls.addEventListener("click", function () {
      try { localStorage.setItem(DKEY, String(Date.now())); } catch (e) {}
      remove();
    });
  }

  window.addEventListener("beforeinstallprompt", function (e) { e.preventDefault(); dp = e; build(); });
  window.addEventListener("appinstalled", function () { dp = null; remove(); });
  document.addEventListener("click", function () { setTimeout(relabel, 60); });   // follows the language switch
  window.addEventListener("load", function () { setTimeout(build, 1500); });
})();
