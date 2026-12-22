(() => {
  const login = "../../twi-login/login.html";
  const lock = document.getElementById("admin-lock");
  function logout() {
    sessionStorage.removeItem("twiToken");
    localStorage.removeItem("twi_token");
    localStorage.removeItem("twi_user");
    location.replace(login);
  }
  document.addEventListener("click", event => {
    if (!event.target.closest(".logout")) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (confirm("Sign out of the admin dashboard?")) logout();
  }, true);
  async function check() {
    lock.disabled = false;
    const token = localStorage.getItem("twi_token");
    if (!token) return logout();
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 20000);
    try {
      const response = await fetch(window.TWI_API_ORIGIN + "/api/admin/me", {
        headers: { Authorization: "Bearer " + token },
        cache: "no-store", signal: controller.signal
      });
      if (response.status === 401 || response.status === 403) return logout();
      if (!response.ok || (await response.json()).data?.role !== "admin") throw Error();
      if (localStorage.getItem("twi_token") !== token) return location.reload();
      lock.disabled = true;
      window.dispatchEvent(new Event("twi-admin-ready"));
    } catch {
      const message = document.createElement("p");
      message.textContent = "Couldn’t verify admin access. ";
      const retry = document.createElement("button");
      retry.textContent = "Try again";
      retry.onclick = () => location.reload();
      const exit = document.createElement("a");
      exit.href = login;
      exit.textContent = "Return to sign in";
      message.append(retry, " ", exit);
      document.body.replaceChildren(message);
      lock.disabled = true;
    } finally { clearTimeout(timer); }
  }
  window.addEventListener("pagehide", () => { lock.disabled = false; });
  window.addEventListener("pageshow", e => { if (e.persisted) check(); });
  window.addEventListener("storage", e => {
    if (e.key === "twi_token" || e.key === null) location.reload();
  });
  check();
})();
