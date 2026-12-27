(() => {
  const form = document.querySelector(".contact-form");
  const button = form.querySelector(".send-btn");
  const status = form.querySelector(".contact-status");
  const field = id => form.querySelector("#" + id).value.trim();

  function show(message, error = false) {
    status.classList.toggle("error", error);
    status.textContent = message;
  }

  if (!window.TWI_API_ORIGIN || !window.twiFetch) {
    show("The form could not load. Refresh the page or contact us on WhatsApp.", true);
    return;
  }

  form.addEventListener("submit", async event => {
    event.preventDefault();
    if (button.disabled) return;

    const body = {
      name: field("name"),
      email: field("email"),
      phone: field("phone") || null,
      message: field("message")
    };
    if (!body.name || !body.message || !body.email) {
      show("Please enter your name, email and message.", true);
      return;
    }

    button.disabled = true;
    button.textContent = "Sending…";
    show("");
    try {
      const response = await window.twiFetch(window.TWI_API_ORIGIN + "/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body)
      });
      const result = await response.json().catch(() => null);
      if (response.ok && result?.success === true) {
        form.reset();
        show(result.message || "Thank you. We received your message.");
      } else if (response.status === 429) {
        show("Too many submissions. Please try again later.", true);
      } else if (response.status === 400) {
        show(result?.message || "Check the form details and try again.", true);
      } else {
        show("We couldn't confirm delivery. Please try again later or use WhatsApp.", true);
      }
    } catch {
      show("We couldn't confirm delivery. Check your connection or contact us on WhatsApp.", true);
    } finally {
      button.disabled = false;
      button.textContent = "Send";
    }
  });

  button.disabled = false;
  show("");
})();
