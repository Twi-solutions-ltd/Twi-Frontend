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
  function summary(row, fresh = false) {
    sessionStorage.removeItem(key);
    const destination = "../student-information/dashboard.html";
    if (!fresh) return location.replace(destination);
    const card = document.createElement("main");
    card.style.cssText = "max-width:540px;margin:10vh auto;padding:36px;background:white;border-radius:20px;color:#103b2b;line-height:1.7";
    const title = document.createElement("h1");
    title.textContent = "Enrollment complete";
    const course = document.createElement("p");
    course.textContent = row.course_name;
    const id = document.createElement("h2");
    id.textContent = "Student ID • " + (row.student_id || "Pending");
    const link = document.createElement("a");
    link.href = destination;
    link.textContent = "Continue to dashboard →";
    link.style.cssText = "display:block;text-align:center;margin-top:24px;background:#10583c;color:white;padding:14px;border-radius:10px";
    card.append(title, course, id, link);
    document.body.replaceChildren(card);
    link.focus();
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
  return { signOut, api, key, course, summary, error, free };
})();
