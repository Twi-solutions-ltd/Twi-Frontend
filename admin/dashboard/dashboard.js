(() => {
  const get = id => document.getElementById(id);
  const cards = [...document.querySelectorAll("[data-view]")];
  const args = new URLSearchParams(location.search);
  let view = cards.find(b => b.dataset.view === args.get("view"))?.dataset.view || "students";
  let page = 1, serial = 0, ready = false;
  const query = get("query");
  query.value = (args.get("q") || "").slice(0,100);
  const admins = {preferred_name:"Name",username:"Username",email:"Email",status:"Account status",created_at:"Account created"};
  const students = {status:"Account status",preferred_name:"Name",username:"Username",student_id:"Student ID",email:"Email",phone:"Phone",stage:"Progress",course:"Course",enrollment_status:"Enrollment status",created_at:"Registered"};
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
    const fields = view === "messages" ? messages : view === "admins" ? admins : students;
    query.placeholder = view === "admins" ? "Search admins by name, username or email" : "Search records";
    document.querySelectorAll(".sidebar nav a").forEach(a => {
      const section = new URL(a.href).searchParams.get("view");
      a.classList.toggle("active",section ? section === view : view === "students" && a.textContent.trim() === "Dashboard");
    });
    for (const [key,label] of Object.entries(fields)) cell(head,"th",label,key);
    if (view !== "messages") cell(head,"th","Actions","access");
    if (view !== "messages") head.prepend(head.lastElementChild);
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
        if (view !== "messages") {
          const cell = row.insertCell();
          const actionButton = (title, callback, danger=false) => {
            const button = document.createElement("button");
            button.textContent = title;
            button.classList.toggle("danger",danger);
            button.onclick = callback;
            cell.append(button);
          };
          if (view === "admins") {
            if (String(item.id) === data.viewerId) cell.textContent = "Your account";
            else actionButton("Remove admin", () => manage(item,"demote"), true);
          } else {
            if (item.eligible) {
              actionButton("Make admin", () => openPromotion(item));
              actionButton("Assign number", () => manage(item,"assign"));
              actionButton("Suspend", () => manage(item,"suspend"));
            }
            if (item.status === "suspended") actionButton("Reactivate", () => manage(item,"reactivate"));
            actionButton("Delete student", () => manage(item,"delete"), true);
          }
          row.prepend(cell);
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
  const modal = get("studentAction");
  const form = get("studentForm");
  const save = get("saveAction");
  let selected, working = false;
  function authHeaders() {
    return {Authorization:"Bearer " + localStorage.getItem("twi_token"), "Content-Type":"application/json"};
  }
  async function manage(item, action) {
    const confirmEmail = action === "delete" || action === "demote";
    const assigning = action === "assign";
    const [label,explanation] = {
      delete:["Delete permanently","The account, login methods, student profile and enrollment will be permanently removed. The number becomes available."],
      assign:["Assign number","The old number becomes available. Check certificates and attendance records first."],
      demote:["Remove admin","This person will lose admin access and return to the student list. Their account and enrollment remain. Verified active students receive the lowest available matric number."],
      suspend:["Suspend student","This student will lose access until reactivated. Their number, profile and enrollment stay reserved."],
      reactivate:["Reactivate student","Restore access to the existing student account and enrollment."]
    }[action];
    const choice = {action,id:String(item.id),email:item.email,current:item.student_id};
    selected = choice;
    form.reset();
    get("promotionResult").textContent = get("actionError").textContent = "";
    get("studentRecipient").textContent = [item.preferred_name,item.email,item.student_id].filter(Boolean).join(" • ");
    get("actionTitle").textContent = label + "?";
    get("actionExplanation").textContent = explanation;
    get("confirmationLabel").hidden = get("confirmation").disabled = !confirmEmail;
    get("numberLabel").hidden = get("vacancy").disabled = !assigning;
    get("vacancy").replaceChildren(new Option("Choose a number",""));
    save.disabled = assigning;
    save.classList.toggle("danger",confirmEmail || action === "suspend");
    save.textContent = label;
    modal.showModal();
    if (!assigning) return get(confirmEmail ? "confirmation" : "adminSecret").focus();
    try {
      const response = await window.twiFetch(window.TWI_API_ORIGIN + "/api/admin/vacancies", {headers:authHeaders(),cache:"no-store"});
      const data = await response.json();
      if (selected !== choice) return;
      if (!response.ok || !data.data?.length) throw Error("No available numbers found. Check the migration and refresh.");
      data.data.forEach(id => get("vacancy").add(new Option(id,id)));
      save.disabled = false;
    } catch (err) { if (selected === choice) get("actionError").textContent = err.message; }
  }
  get("cancelAction").onclick = () => modal.close();
  modal.oncancel = event => { if (working) event.preventDefault(); };
  modal.onclose = () => { form.reset(); selected = null; };
  form.onsubmit = async event => {
    event.preventDefault();
    if (!selected || working || save.disabled) return;
    const confirmation = get("confirmation").value.trim();
    if (["delete","demote"].includes(selected.action) && confirmation !== selected.email) {
      get("actionError").textContent = "Enter the exact email shown above.";
      return;
    }
    working = save.disabled = get("cancelAction").disabled = true;
    get("actionError").textContent = "Processing…";
    try {
      const response = await window.twiFetch(window.TWI_API_ORIGIN + "/api/admin/student-action", {
        method:"POST",headers:authHeaders(),body:JSON.stringify({...selected,confirmation,
          number:get("vacancy").value,password:get("adminSecret").value})
      });
      const result = await response.json();
      if (!response.ok || !result.success) throw Error(result.message || "Refresh to check the student record.");
      get("promotionResult").textContent = result.message;
      modal.close();
      page = 1;
      await load();
    } catch (err) { get("actionError").textContent = err.message; }
    finally {
      get("adminSecret").value = "";
      working = save.disabled = get("cancelAction").disabled = false;
    }
  };
  const dialog = get("promoteDialog");
  let target, busy = false;
  function openPromotion(item) {
    target = {id:String(item.id),email:item.email};
    get("promotionResult").textContent = get("promotionError").textContent = "";
    get("recipient").textContent = [item.preferred_name,item.email,item.student_id].filter(Boolean).join(" • ");
    get("promoteForm").reset();
    dialog.showModal();
    get("actorPassword").focus();
  }
  get("cancelPromotion").onclick = () => dialog.close();
  dialog.oncancel = e => { if (busy) e.preventDefault(); };
  dialog.onclose = () => { get("promoteForm").reset(); target = null; };
  get("promoteForm").onsubmit = async event => {
    event.preventDefault();
    if (busy || !target) return;
    busy = true;
    get("cancelPromotion").disabled = get("confirmPromotion").disabled = true;
    get("confirmPromotion").textContent = "Confirming…";
    get("promotionError").textContent = "";
    try {
      const response = await window.twiFetch(window.TWI_API_ORIGIN + "/api/admin/promote", {
        method:"POST", headers:{"Content-Type":"application/json",Authorization:"Bearer " + localStorage.getItem("twi_token")},
        body:JSON.stringify({...target,password:get("actorPassword").value})
      });
      if (response.status === 401) return location.replace("../../twi-login/login.html");
      const result = await response.json();
      if (!response.ok || !result.success) throw Error(result.message || "Unable to confirm access. Refresh the list.");
      get("promotionResult").textContent = result.data.email + " is now an admin. Ask them to sign out and back in.";
      dialog.close();
      await load();
    } catch (error) {
      get("promotionError").textContent = error.message;
    } finally {
      busy = false;
      get("actorPassword").value = "";
      get("cancelPromotion").disabled = get("confirmPromotion").disabled = false;
      get("confirmPromotion").textContent = "Make admin";
    }
  };
  window.addEventListener("twi-admin-ready", () => { ready = true; load(); });
  document.querySelector(".menu").onclick = () => document.querySelector(".sidebar").classList.toggle("open");
  cards.forEach(card => card.onclick = () => { view = card.dataset.view; page=1; query.value=""; load(); });
  get("filter").onsubmit = e => { e.preventDefault(); page=1; load(); };
  get("refresh").onclick = load;
  get("prev").onclick = () => { page--; load(); };
  get("next").onclick = () => { page++; load(); };
})();
