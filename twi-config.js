// The website is https://twisolution.com. Change this origin only after
// the custom API hostname has been connected to the backend and verified.
window.TWI_API_ORIGIN = "https://twi-project.onrender.com";

// Shared progress indicator for authentication, student and admin requests.
(() => {
  const css = document.createElement("style");
  css.textContent = `
    #twi-progress {position:fixed;inset:0;z-index:2147483647;display:grid;place-items:center;
      background:rgba(7,37,25,.32);visibility:visible!important;cursor:progress;padding:18px}
    #twi-progress>div {display:flex;align-items:center;gap:16px;max-width:390px;background:white;
      color:#113d2e;border-radius:16px;box-shadow:0 14px 48px #001b1933;padding:22px 26px;
      font:600 16px/1.5 system-ui,sans-serif}
    #twi-progress i {width:30px;height:30px;flex:none;border:3px solid #dbece3;
      border-top-color:#107049;border-radius:50%;animation:twiRotate .75s linear infinite}
    @keyframes twiRotate {to {transform:rotate(360deg)}}
    @media(prefers-reduced-motion:reduce){#twi-progress i{animation:none}}
  `;
  document.head.append(css);
  const panel = document.createElement("div");
  panel.id = "twi-progress";
  panel.setAttribute("role","status");
  panel.setAttribute("aria-live","polite");
  panel.innerHTML = "<div><i aria-hidden='true'></i><span></span></div>";
  const label = panel.querySelector("span");
  const pending = new Map();
  let slow, hide;
  function paint() {
    clearTimeout(hide);
    clearTimeout(slow);
    if (!pending.size) {
      hide = setTimeout(() => {
        panel.remove();
        document.body.removeAttribute("aria-busy");
      }, 120);
      return;
    }
    const message = Array.from(pending.values()).pop();
    label.textContent = message;
    if (!panel.isConnected) document.body.append(panel);
    document.body.setAttribute("aria-busy","true");
    slow = setTimeout(() => { label.textContent = message + " Still working. Please wait."; }, 8000);
  }
  function start(message) {
    const id = Symbol();
    pending.set(id,message);
    paint();
    return () => { if (pending.delete(id)) paint(); };
  }
  const names = {
    "auth/register":"Creating your account…", "auth/login":"Signing you in…",
    "auth/verify-email":"Verifying your email…", "auth/resend-otp":"Sending another code…",
    "auth/forgot-password":"Requesting a reset code…", "auth/reset-password":"Changing your password…",
    courses:"Loading courses…", profile:"Loading your profile…", enrollments:"Completing enrollment…",
    "enrollments/me":"Checking enrollment…", "admin/me":"Checking admin access…", "admin/records":"Loading records…"
  };
  window.twiFetch = async (url, options = {}) => {
    const path = new URL(url, location.href).pathname.slice(5);
    const stop = start(options.method === "PUT" && path === "profile" ? "Saving your profile…" : names[path] || "Loading…");
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 75000);
    try {
      const response = await fetch(url, {...options,signal:controller.signal});
      // All four callers use small JSON responses. Wait for the body as well.
      await response.clone().text();
      return response;
    } catch (err) {
      if (err.name === "AbortError") throw Error("The server took too long. Check your account before retrying.");
      throw err;
    } finally {
      clearTimeout(timer);
      stop();
    }
  };
  window.twiNavigate = message => {
    const stop = start(message || "Opening page…");
    setTimeout(stop,15000);
  };
  document.addEventListener("click", event => {
    const link = event.target.closest("a[href]");
    if (!link || event.defaultPrevented || event.button || event.metaKey || event.ctrlKey ||
        event.shiftKey || event.altKey || link.target || link.hasAttribute("download")) return;
    if (link.origin === location.origin && link.pathname !== location.pathname) window.twiNavigate();
  });
  window.addEventListener("pageshow", e => {
    if (e.persisted) { pending.clear(); paint(); }
  });
})();
