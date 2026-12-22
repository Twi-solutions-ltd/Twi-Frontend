window.studentApi = (() => {
  const token = localStorage.getItem("twi_token");
  const login = "../twi-login/login.html";
  const choose = "../profile-setup/profile-setup.html";
  const key = "twiCourse:" + JSON.parse(localStorage.getItem("twi_user") || "{}").id;
  function signOut() {
    sessionStorage.removeItem(key);
    sessionStorage.removeItem("twiToken");
    localStorage.removeItem("twi_token");
    localStorage.removeItem("twi_user");
    location.replace(login);
  }
  if (!token) location.replace(login);
  async function api(path, method = "GET", body) {
    if (!token || localStorage.getItem("twi_token") !== token) {
      location.replace(login);
      throw Error("Please sign in again.");
    }
    const headers = { Authorization: "Bearer " + token };
    if (body) headers["Content-Type"] = "application/json";
    const response = await window.twiFetch(window.TWI_API_ORIGIN + "/api/" + path, {
      method, headers, body: JSON.stringify(body), cache: "no-store"
    });
    const result = await response.json();
    if (response.status === 401) signOut();
    if (response.status === 404 && ["Student profile not found.", "No course enrollment found."].includes(result.message)) return null;
    if (!response.ok || !result.success) throw Error(result.message || "Could not complete this request.");
    return result.data;
  }
  const free = c => c.is_active && c.price != null && Number(c.price) === 0;
  async function course() {
    const id = sessionStorage.getItem(key);
    const row = id && (await api("courses")).find(c => String(c.id) === id && free(c));
    if (!row) { location.replace(choose); throw Error("Choose an available course."); }
    return row;
  }
  function communityLink(row) {
    const fallback = "https://chat.whatsapp.com/BejCC3B2L5u98AtR60w5yk";
    let href = fallback;
    try {
      const url = new URL(row.joinUrl || fallback);
      if (url.origin === "https://chat.whatsapp.com" && !url.username && !url.password &&
          /^\/[a-zA-Z0-9_-]+\/?$/.test(url.pathname)) href = url.href;
    } catch { /* Keep the public invitation. */ }
    const join = document.createElement("a");
    join.href = href;
    join.rel = "noreferrer";
    join.textContent = "Join the TWI WhatsApp community";
    join.style.cssText = "display:block;text-align:center;margin:18px 0;padding:14px;background:#106041;color:white;text-decoration:none;border-radius:12px;font-weight:600";
    return join;
  }
  function summary(row, fresh = false) {
    sessionStorage.removeItem(key);
    const destination = "../student-information/dashboard.html";
    if (!fresh) return location.replace(destination);
    const card = document.createElement("main");
    card.style.cssText = "max-width:540px;margin:10vh auto;padding:36px;background:white;border-radius:20px;color:#103b2b;line-height:1.7";
    const title = document.createElement("h1");
    title.textContent = "Welcome to TWI Cohort 1";
    const course = document.createElement("p");
    course.textContent = row.course_name;
    const id = document.createElement("h2");
    id.textContent = "Student ID • " + (row.student_id || "Pending");
    const link = document.createElement("a");
    link.href = destination;
    link.textContent = "Continue to dashboard →";
    link.style.cssText = "display:block;text-align:center;margin-top:24px;background:#10583c;color:white;padding:14px;border-radius:10px";
    const note = document.createElement("p");
    note.textContent = "Enrollment complete. Save your student ID for attendance, assignments and certificates.";
    card.append(title, course, id, note);
    title.tabIndex = -1;
    if (row.student_id) {
      const join = communityLink(row);
      const status = document.createElement("p");
      const stop = document.createElement("button");
      stop.type = "button";
      stop.textContent = "Stay on this page";
      stop.style.cssText = "background:white;color:#103b2b;border:1px solid #75998b;border-radius:10px;padding:10px 14px;cursor:pointer";
      let remaining = 15;
      const update = () => { status.textContent = "Opening WhatsApp in " + remaining + " seconds…"; };
      update();
      const cancel = () => {
        clearInterval(timer);
        stop.hidden = true;
        status.textContent = "You can also join WhatsApp from your student dashboard.";
      };
      const timer = setInterval(() => {
        if (document.hidden) return;
        if (--remaining > 0) return update();
        cancel();
        location.assign(join.href);
      }, 1000);
      for (const button of [stop, join, link]) button.addEventListener("click", cancel);
      window.addEventListener("pagehide", cancel, {once:true});
      card.append(join, status, stop);
      link.style.cssText = "display:block;text-align:center;margin:18px auto;color:#10583c;text-decoration:underline";
    } else {
      note.textContent = "Your enrollment is complete. Check your dashboard for your student ID.";
    }
    card.append(link);
    document.body.replaceChildren(card);
    title.focus();
  }
  function error(e) {
    let msg = document.getElementById("studentError");
    if (!msg) {
      msg = document.createElement("p");
      msg.id = "studentError";
      msg.setAttribute("role","alert");
      msg.style.cssText = "color:#9c251d;padding:12px;background:white";
      (document.querySelector(".setup-container") || document.body).prepend(msg);
    }
    msg.textContent = e.message + " ";
    const retry = document.createElement("button");
    retry.textContent = "Reload";
    retry.onclick = () => location.reload();
    msg.append(retry);
    msg.scrollIntoView();
  }
  window.addEventListener("pageshow", e => { if (e.persisted) location.reload(); });
  return { communityLink, signOut, api, key, course, summary, error, free };
})();
