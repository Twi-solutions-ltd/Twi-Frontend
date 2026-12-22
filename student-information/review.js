(async () => {
  const {api, course, summary, error} = studentApi;
  const button = document.getElementById("completeBtn");
  const terms = document.getElementById("termsCheck");
  const current = await api("enrollments/me");
  if (current) return summary(current);
  const c = await course();
  const p = await api("profile");
  if (!p) return location.replace("student-info.html");
  document.querySelector(".track-details h3").textContent = c.name;
  document.querySelector(".track-details p").textContent = c.duration_months + " months · Free";
  const values = [p.preferred_name,p.phone,p.date_of_birth,p.employment_status,p.gender,p.state_of_residence,p.job_placement_support ? "Yes" : "No"];
  document.querySelectorAll(".info-val").forEach((node,i) => node.textContent = values[i] || "—");
  button.textContent = "Complete enrollment";
  button.disabled = false;
  button.onclick = async () => {
    if (!terms.reportValidity()) return;
    button.disabled = true;
    button.textContent = "Enrolling…";
    try {
      summary(await api("enrollments","POST",{courseId:c.id,termsAccepted:terms.checked}));
    } catch (e) {
      button.disabled = false;
      button.textContent = "Complete enrollment";
      error(e);
    }
  };
})().catch(studentApi.error);
