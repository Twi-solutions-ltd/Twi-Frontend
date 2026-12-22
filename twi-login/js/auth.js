const API_BASE_URL = window.TWI_API_ORIGIN;

// Show messages inside the active authentication modal
function showMessage(text, modalId, isError = false) {
    let message = document.getElementById("auth-message");

    if (!message) {
        message = document.createElement("p");
        message.id = "auth-message";
        message.setAttribute("role", "status");
    }

    const modal = document.getElementById(modalId);
    const form = modal?.querySelector("form");

    if (form) {
        form.insertAdjacentElement("afterend", message);
    }

    message.textContent = text;
    message.style.color = isError ? "#d93025" : "#188038";
    message.style.marginTop = "12px";
}

// Send requests to the backend
async function postAuth(path, body) {
    const response = await window.twiFetch(`${API_BASE_URL}${path}`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify(body)
    });

    const result = await response.json().catch(() => null);
    if (!result) throw new Error("No valid response from TWI. Please retry.");

    if (!response.ok || result.success === false) {
        throw new Error(
            result.message ||
            result.error ||
            "Something went wrong. Please try again."
        );
    }

    return result;
}

// Connect forms to backend authentication
function connectForm(id, submit) {
    const form = document.getElementById(id);

    if (!form) {
        console.error(`Authentication form not found: ${id}`);
        return;
    }

    form.addEventListener("submit", async (event) => {
        event.preventDefault();

        const button = form.querySelector('button[type="submit"]');

        if (button) button.disabled = true;

        const modalId =
            id === "signup-form" ? "signupModal" :
            id === "login-form" ? "signinModal" :
            "verifyModal";

        showMessage("", modalId);

        try {
            await submit(new FormData(form));
        } catch (error) {
            showMessage(error.message, modalId, true);
            console.error("Authentication error:", error);
        } finally {
            if (button) button.disabled = false;
        }
    });
}

// SIGN UP
connectForm("signup-form", async (fields) => {
    const email = fields.get("email").trim().toLowerCase();
    const password = fields.get("password");

    if (password.length < 8) {
        throw new Error("Password must contain at least 8 characters.");
    }

    const registration = await postAuth("/api/auth/register", {
        email,
        password
    });

    sessionStorage.setItem("twiVerificationEmail", email);

    document.getElementById("signupModal").classList.add("hidden");
    document.getElementById("verifyModal").classList.remove("hidden");

    const emailLabel = document.getElementById("userVerifyEmail");

    if (emailLabel) {
        emailLabel.textContent = email;
    }

    showMessage(
        registration.message || "Check your email for the verification code.",
        "verifyModal"
    );

    document.querySelector(".otp-input").focus();
    if (registration.data?.otpSent === false) {
        resendButton.disabled = false;
        resendButton.textContent = "Resend";
    } else startResendTimer();
});

// SIGN IN
// SIGN IN
connectForm("login-form", async (fields) => {
    const email = fields.get("email").trim().toLowerCase();
    const password = fields.get("password");

    const result = await postAuth("/api/auth/login", {
        email,
        password
    });

    const token = result.data?.token;
    const user = result.data?.user;

    if (!token || !user) {
        throw new Error("Invalid login response. Please try again.");
    }

    if (!["admin", "student"].includes(user.role)) {
        throw new Error("Unable to determine your account role.");
    }

    sessionStorage.setItem("twiToken", token);
    localStorage.setItem("twi_token", token);
    localStorage.setItem("twi_user", JSON.stringify(user));

    showMessage(
        "Login successful. Redirecting...",
        "signinModal"
    );

    if (user.role === "admin") {
        window.location.assign("../admin/dashboard/dashboard.html");
        return;
    }

    window.location.assign("../profile-setup/profile-setup.html");
});

// EMAIL VERIFICATION
connectForm("otp-form", async () => {
    const email = sessionStorage.getItem("twiVerificationEmail");

    if (!email) {
        throw new Error("Please sign up first to verify your email.");
    }

    const otpInputs = document.querySelectorAll(".otp-input");

    const otp = Array.from(otpInputs)
        .map(input => input.value.trim())
        .join("");

    if (otp.length !== 6) {
        throw new Error("Please enter the complete 6-digit verification code.");
    }

    await postAuth("/api/auth/verify-email", {
        email,
        otp
    });

    sessionStorage.removeItem("twiVerificationEmail");
    document.getElementById("signinEmail").value = email;
    document.getElementById("signup-form").reset();
    document.getElementById("otp-form").reset();
    history.replaceState(null, "", location.pathname);

    document.getElementById("verifyModal").classList.add("hidden");
    document.getElementById("signinModal").classList.remove("hidden");

    showMessage(
        "Email verified successfully. You can now sign in.",
        "signinModal"
    );
});

// RESEND OTP
const resendButton = document.getElementById("resend-otp");

if (resendButton) {
    resendButton.addEventListener("click", async () => {
        const email = sessionStorage.getItem("twiVerificationEmail");

        if (!email) {
            showMessage("Please sign up first.", "verifyModal", true);
            return;
        }

        resendButton.disabled = true;

        try {
            const result = await postAuth("/api/auth/resend-otp", {
                email
            });

            showMessage(
                result.message || "A new verification code has been sent.",
                "verifyModal"
            );

            startResendTimer();
        } catch (error) {
            showMessage(error.message, "verifyModal", true);
            resendButton.disabled = false;
        }
    });
}

// RESEND COUNTDOWN
let timeLeft = 15;
let timerInterval;

function startResendTimer() {
    if (!resendButton) return;

    clearInterval(timerInterval);

    timeLeft = 15;
    resendButton.disabled = true;

    resendButton.innerHTML = 'Resend (<span id="timer">15</span>)';

    const timer = document.getElementById("timer");

    timerInterval = setInterval(() => {
        timeLeft--;

        if (timer) {
            timer.textContent = timeLeft;
        }

        if (timeLeft <= 0) {
            clearInterval(timerInterval);
            resendButton.disabled = false;
            resendButton.textContent = "Resend";
        }
    }, 1000);
}


// GOOGLE LOGIN
function connectGoogleButtons() {
    const googleBtnSignin = document.getElementById("googleBtnSignin");
    const googleBtnSignup = document.getElementById("googleBtnSignup");

    function googleLogin() {
        window.twiNavigate("Opening Google sign-in…");
        window.location.href =
            window.TWI_API_ORIGIN + "/api/auth/google";
    }

    googleBtnSignin?.addEventListener("click", googleLogin);
    googleBtnSignup?.addEventListener("click", googleLogin);
}

connectGoogleButtons();