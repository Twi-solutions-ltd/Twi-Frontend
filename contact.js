
const form = document.querySelector(".contact-form");

if (form) {
    form.addEventListener("submit", async (event) => {
        event.preventDefault();

        const button = form.querySelector('button[type="submit"]');

        const payload = {
            name: document.getElementById("name").value.trim(),
            email: document.getElementById("email").value.trim(),
            phone: document.getElementById("phone").value.trim(),
            message: document.getElementById("message").value.trim()
        };

        button.disabled = true;
        button.textContent = "Sending...";

        try {
            const result = await apiRequest("/api/contact", {
                method: "POST",
                body: JSON.stringify(payload)
            });

            alert(result.message || "Your message has been sent successfully!");
            form.reset();

        } catch (error) {
            if (error.status === 429) {
                alert("You have sent too many messages. Please try again later.");
            } else {
                alert(error.message || "Something went wrong. Please try again.");
            }
        } finally {
            button.disabled = false;
            button.textContent = "Send";
        }
    });
}
