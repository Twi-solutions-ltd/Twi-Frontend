(async () => {
  const get = id => document.getElementById(id);
  get("logout").onclick = studentApi.signOut;
  const [e,p] = await Promise.all(["enrollments/me","profile"].map(path => studentApi.api(path)));
  if (!e) return location.replace("../profile-setup/profile-setup.html");
  get("welcome").textContent = "Welcome, " + (p?.preferred_name || "student");
  get("identifier").textContent = "Student ID • " + (e.student_id || "Pending");
  function show(id, fields) {
    for (const [name,value] of Object.entries(fields)) {
      const item = document.createElement("div");
      const label = document.createElement("dt");
      const detail = document.createElement("dd");
      label.textContent = name;
      detail.textContent = value || "Not provided";
      item.append(label,detail);
      get(id).append(item);
    }
  }
  show("course", {Course:e.course_name, Cohort:e.cohort, Status:e.status, Duration:e.duration_months + " months"});
  show("profile", {Phone:p?.phone, Residence:p?.state_of_residence, Employment:p?.employment_status});
  get("course").after(studentApi.communityLink(e));
  get("loading").remove();
  get("details").hidden = false;
})().catch(e => { document.getElementById("loading").hidden = true; studentApi.error(e); });
