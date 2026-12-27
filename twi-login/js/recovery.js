(() => {
  const byId = id => document.getElementById(id);
  const panel = byId("recovery"), login = byId("signinModal");
  const request = byId("requestCode"), change = byId("changePassword");
  const status = byId("recoveryStatus"), retry = byId("retryCode");
  let timer, email, busy = false;

  function back() {
    clearInterval(timer);
    change.reset();
    request.reset();
    panel.classList.add("hidden");
    login.classList.remove("hidden");
    byId("signinEmail").focus();
  }

  byId("forgotBtn").onclick = () => {
    login.classList.add("hidden");
    panel.classList.remove("hidden");
    request.hidden = false;
    change.hidden = true;
    status.textContent = "";
    byId("resetEmail").value = byId("signinEmail").value.includes("@") ? byId("signinEmail").value : "";
    byId("resetEmail").focus();
  };
  byId("backToLogin").onclick = back;

  async function run(action) {
    if (busy) return;
    busy = true;
    const buttons = panel.querySelectorAll("button:not(#retryCode)");
    buttons.forEach(b => b.disabled = true);
    status.style.color = "#126643";
    status.textContent = "Please wait…";
    try { await action(); }
    catch (error) {
      status.style.color = "#ab2525";
      status.textContent = error.message;
    } finally {
      busy = false;
      buttons.forEach(b => b.disabled = false);
    }
  }

  function send() {
    return run(async () => {
      email = byId("resetEmail").value.trim().toLowerCase();
      const result = await postAuth("/api/auth/forgot-password", {email});
      if (!result.success) throw new Error("Could not request a code. Please retry.");
      request.hidden = true;
      change.hidden = false;
      status.textContent = result.message + " Codes expire in 10 minutes.";
      byId("resetCode").value = "";
      byId("resetCode").focus();
      let seconds = 60;
      retry.disabled = true;
      retry.textContent = "Resend in 60s";
      clearInterval(timer);
      timer = setInterval(() => {
        seconds--;
        retry.textContent = seconds ? "Resend in " + seconds + "s" : "Resend code";
        if (!seconds) { clearInterval(timer); retry.disabled = false; }
      }, 1000);
    });
  }
  request.onsubmit = event => { event.preventDefault(); send(); };
  retry.onclick = send;
  change.onsubmit = event => {
    event.preventDefault();
    run(async () => {
      const newPassword = byId("newPass").value;
      if (newPassword !== byId("repeatPass").value) throw new Error("Passwords do not match.");
      const result = await postAuth("/api/auth/reset-password", {
        email, otp: byId("resetCode").value, newPassword
      });
      if (!result.success) throw new Error("Reset failed. Please try again.");
      sessionStorage.removeItem("twiToken");
      localStorage.removeItem("twi_token");
      localStorage.removeItem("twi_user");
      byId("login-form").reset();
      byId("signinEmail").value = email;
      back();
      showMessage(result.message, "signinModal");
    });
  };
})();
