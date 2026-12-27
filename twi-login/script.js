document.addEventListener("DOMContentLoaded", () => {
    const get = id => document.getElementById(id);
    const digits = [...document.querySelectorAll(".otp-input")];
    function open(id) {
        for (const name of ["signinModal", "signupModal", "verifyModal", "recovery"]) {
            get(name).classList.toggle("hidden", name !== id);
        }
        get("auth-message")?.remove();
        history.replaceState(null, "", location.pathname + (id === "signupModal" ? "?mode=signup" : ""));
    }
    for (const [link, modal] of [["toSignupLink","signupModal"],["toSigninLink","signinModal"]]) {
        get(link).onclick = event => { event.preventDefault(); open(modal); };
    }
    get("closeSigninBtn").onclick = () => location.assign("/");
    get("closeSignupBtn").onclick = get("closeVerifyBtn").onclick = () => open("signinModal");
    if (new URLSearchParams(location.search).get("mode") === "signup") open("signupModal");
    get("resumeVerification").onclick = () => {
        const field = get("signinEmail");
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(field.value.trim())) {
            showMessage("Enter your registered email above, then select Verify your email.", "signinModal", true);
            field.focus();
            return;
        }
        const email = field.value.trim().toLowerCase();
        sessionStorage.setItem("twiVerificationEmail", email);
        get("userVerifyEmail").textContent = email;
        get("otp-form").reset();
        open("verifyModal");
        if (!timerInterval || timeLeft <= 0) {
            get("resend-otp").disabled = false;
            get("resend-otp").textContent = "Resend";
        }
        digits[0].focus();
    };
    digits.forEach((field, i) => {
        field.setAttribute("aria-label", "Verification digit " + (i + 1));
        field.oninput = () => {
            field.value = field.value.replace(/\D/g, "");
            if (field.value) digits[i + 1]?.focus();
        };
        field.onkeydown = e => {
            if (e.key === "Backspace" && !field.value) digits[i - 1]?.focus();
        };
        field.onpaste = e => {
            const code = e.clipboardData.getData("text").trim();
            if (!/^\d{6}$/.test(code)) return;
            e.preventDefault();
            digits.forEach((box, index) => box.value = code[index]);
            digits[5].focus();
        };
    });
});
