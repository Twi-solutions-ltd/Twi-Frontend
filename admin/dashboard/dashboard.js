(() => {
  const get = id => document.getElementById(id);
  const cards = [...document.querySelectorAll("[data-view]")];
  const args = new URLSearchParams(location.search);
  let view = cards.find(b => b.dataset.view === args.get("view"))?.dataset.view || "students";
  let page = 1, serial = 0, ready = false;
  const query = get("query");
  query.value = (args.get("q") || "").slice(0,100);
  const students = {preferred_name:"Name",student_id:"Student ID",email:"Email",phone:"Phone",stage:"Progress",course:"Course",enrollment_status:"Enrollment status",created_at:"Registered"};
  const messages = {created_at:"Received",name:"Name",email:"Email",phone:"Phone",message:"Message"};
  function cell(row, tag, text, field) {
    const el = document.createElement(tag);
    el.textContent = text || "—";
    el.className = field;
    row.append(el);
  }
  async function load() {
    if (!ready) return;
    const request = ++serial;
    const token = localStorage.getItem("twi_token");
    get("prev").disabled = get("next").disabled = true;
    get("notice").textContent = "Loading…";
    get("page").textContent = "";
    document.querySelector("tbody").replaceChildren();
    const head = document.createElement("tr");
    document.querySelector("thead").replaceChildren(head);
    for (const card of cards) {
      card.setAttribute("aria-pressed", String(card.dataset.view === view));
      if (card.dataset.view === view) get("heading").textContent = card.firstChild.textContent;
    }
    const fields = view === "messages" ? messages : students;
    for (const [key,label] of Object.entries(fields)) cell(head,"th",label,key);
    const params = new URLSearchParams({view, page, q:query.value.trim()});
    try {
      const response = await window.twiFetch(window.TWI_API_ORIGIN + "/api/admin/records?" + params, {
        headers:{Authorization:"Bearer " + token},cache:"no-store"
      });
      if (request !== serial) return;
      if ([401,403].includes(response.status)) return location.replace("../../twi-login/login.html");
      const data = await response.json();
      if (request !== serial || token !== localStorage.getItem("twi_token")) return;
      if (!response.ok || !data.success) throw Error();
      for (const card of cards) card.querySelector("strong").textContent = data.counts[card.dataset.view];
      for (const item of data.data) {
        const row = document.createElement("tr");
        for (const key of Object.keys(fields)) {
          const value = key === "created_at" ? new Date(item[key]).toLocaleString("en-GB") : item[key];
          cell(row,"td",value,key);
        }
        document.querySelector("tbody").append(row);
      }
      get("notice").textContent = data.data.length ? "Updated " + new Date().toLocaleTimeString() : "No matching records.";
      get("page").textContent = "Page " + page;
      get("prev").disabled = page === 1;
      get("next").disabled = !data.more;
    } catch {
      if (request === serial) get("notice").textContent = "Unable to load records. Select Refresh to retry.";
    }
  }
  window.addEventListener("twi-admin-ready", () => { ready = true; load(); });
  document.querySelector(".menu").onclick = () => document.querySelector(".sidebar").classList.toggle("open");
  cards.forEach(card => card.onclick = () => { view = card.dataset.view; page=1; query.value=""; load(); });
  get("filter").onsubmit = e => { e.preventDefault(); page=1; load(); };
  get("refresh").onclick = load;
  get("prev").onclick = () => { page--; load(); };
  get("next").onclick = () => { page++; load(); };
})();
