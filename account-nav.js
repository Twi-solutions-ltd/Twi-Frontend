(() => {
  const profile = document.getElementById("twi-profile");
  if (!profile) return;
  const guest = document.querySelectorAll("#main-nav .register, #main-nav .sign-in");
  const calls = Array.from(document.querySelectorAll('main a[href*="mode=signup"]'),
    link => ({link, href:link.getAttribute("href"), label:link.textContent}));
  function role() {
    try {
      const token = localStorage.getItem("twi_token");
      const user = JSON.parse(localStorage.getItem("twi_user"));
      if (!token || !["student","admin"].includes(user?.role)) return null;
      // This only selects a navigation link. The API authorizes access.
      const part = token.split(".")[1].replace(/-/g,"+").replace(/_/g,"/");
      const claims = JSON.parse(atob(part));
      if (!(claims.exp * 1000 > Date.now()) || String(claims.id) !== String(user.id)) return null;
      return user.role;
    } catch { return null; }
  }
  function render() {
    const current = role();
    const path = current === "admin" ? "/admin/dashboard/dashboard.html" : "/student-information/dashboard.html";
    profile.hidden = !current;
    profile.href = path;
    guest.forEach(link => { link.hidden = Boolean(current); });
    for (const {link,href,label} of calls) {
      link.href = current ? path : href;
      link.textContent = current ? "Go to dashboard" : label;
    }
  }
  render();
  ["pageshow","storage","focus"].forEach(name => window.addEventListener(name,render));
  setInterval(render,60000);
})();
