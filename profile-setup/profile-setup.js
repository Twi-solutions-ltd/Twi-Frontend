(async () => {
  const {api, summary, key, free} = studentApi;
  const list = document.querySelector("#coursesList");
  const templates = [...list.querySelectorAll(".course-card")];
  list.replaceChildren("Loading your courses…");
  const existing = await api("enrollments/me");
  if (existing) return summary(existing);
  const courses = (await api("courses")).filter(free);
  list.replaceChildren();
  if (!courses.length) list.textContent = "No free courses are available for this cohort yet.";
  for (const c of courses) {
    const match = templates.find(t => t.dataset.course.trim().toLowerCase() === c.name.trim().toLowerCase());
    const card = templates[0].cloneNode(true);
    if (match) card.querySelector("img").src = match.querySelector("img").src;
    else card.querySelector(".course-image").remove();
    card.dataset.course = c.name;
    card.querySelector("h2").textContent = c.name;
    card.querySelector("p").textContent = "Select this course to continue.";
    card.querySelector(".duration-badge").textContent = c.duration_months + " months";
    card.querySelector(".price-tag").textContent = "Free";
    card.tabIndex = 0;
    card.setAttribute("role","button");
    card.onclick = () => {
      sessionStorage.setItem(key, String(c.id));
      window.twiNavigate("Opening student information…");
      location.assign("../student-information/student-info.html");
    };
    card.onkeydown = e => {
      if (["Enter"," "].includes(e.key)) { e.preventDefault(); card.click(); }
    };
    list.append(card);
  }
})().catch(studentApi.error);
