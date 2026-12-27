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
        firstName: fields.get("firstName").trim(),
        surname: fields.get("surname").trim(),
        username: fields.get("username").trim().toLowerCase(),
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
        identifier: email,
        password
    });

    finishLogin(result);
});

function finishLogin(result) {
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
}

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

// Only a short-lived ticket returns in the fragment. The session token arrives by POST.
(() => {
    const get = id => document.getElementById(id);
    const hex = bytes => Array.from(bytes, b => b.toString(16).padStart(2,"0")).join("");
    const setup = new URLSearchParams(location.search).get("addPassword") === "1";
    function remember(challenge, verifier, adding) {
        const key = "__Host-twi-" + challenge;
        const value = verifier + (adding ? ".setup" : ".login");
        let stored = false;
        try {
            sessionStorage.setItem(key, value);
            stored = sessionStorage.getItem(key) === value;
        } catch {}
        // Short-lived, host-only backup when the tab loses session storage.
        try {
            document.cookie = key + "=" + value + "; Path=/; Secure; SameSite=Lax; Max-Age=900";
            stored ||= document.cookie.split("; ").some(pair => pair.startsWith(key + "="));
        } catch {}
        if (!stored) throw Error("Browser storage unavailable");
    }
    function recover(challenge) {
        if (!/^[a-f0-9]{64}$/.test(challenge || "")) return [];
        const key = "__Host-twi-" + challenge;
        let value;
        try {
            value = sessionStorage.getItem(key);
            sessionStorage.removeItem(key);
        } catch {}
        try {
            value ||= document.cookie.split("; ").find(pair => pair.startsWith(key + "="))?.slice(key.length + 1);
            document.cookie = key + "=; Path=/; Secure; SameSite=Lax; Max-Age=0";
        } catch {}
        return (value || "").split(".");
    }
    async function begin(adding = false) {
        try {
            const verifier = hex(crypto.getRandomValues(new Uint8Array(32)));
            const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier));
            const challenge = hex(new Uint8Array(digest));
            remember(challenge, verifier, adding);
            const params = new URLSearchParams({
                challenge,
                host: location.hostname === "www.twisolution.com" ? "www" : "root"
            });
            window.twiNavigate("Opening Google sign-in…");
            location.assign(API_BASE_URL + "/api/auth/google?" + params);
        } catch {
            showMessage("Open TWI over HTTPS and allow browser storage to use Google.",
                get("signupModal").classList.contains("hidden") ? "signinModal" : "signupModal", true);
        }
    }
    get("googleBtnSignin").onclick = get("googleBtnSignup").onclick = () => begin(false);
    get("addGooglePassword").onclick = () => begin(true);
    const params = new URLSearchParams(location.hash.slice(1));
    const ticket = params.get("ticket");
    if (!ticket && !params.has("error")) {
        if (setup) {
            history.replaceState(null, "", location.pathname);
            begin(true);
        }
        return;
    }
    history.replaceState(null,"",location.pathname);
    const [verifier, mode] = recover(params.get("challenge"));
    const adding = mode === "setup";
    if (!ticket || !verifier) {
        const errors = {
            cookie:"The Google return cookie was missing or expired. Allow cookies and start again.",
            state:"The Google request did not match this sign-in. Please start again.",
            cancelled:"Google sign-in was cancelled.",
            config:"Google sign-in is not configured. Contact TWI support.",
            failed:"Google verification failed. Please try again."
        };
        showMessage(errors[params.get("error")] || "The original sign-in details could not be found. Restart Google sign-in in this tab.", "signinModal", true);
        return;
    }
    const form = get("googleForm");
    const submit = form.querySelector("button");
    async function exchange(details = {}) {
        submit.disabled = true;
        try {
            const result = await postAuth("/api/auth/google/exchange", {...details,ticket,verifier,setup:adding});
            const data = result.data;
            if (!data.step) return finishLogin(result);
            const link = data.step === "link";
            const setting = data.step === "setup";
            const hideNames = link || (setting && Boolean(data.username));
            get("googlePasswordFields").disabled = get("googlePasswordFields").hidden = link;
            get("googleNew").required = get("googleConfirm").required = setting;
            get("passwordHintGoogle").textContent = setting
                ? "Choose a TWI password of at least 8 characters. Do not enter your Google password."
                : "Optional • Set a separate TWI password to sign in by email or username. Leave both fields blank to use Google only.";
            get("signinModal").classList.add("hidden");
            get("googleModal").classList.remove("hidden");
            get("googleTitle").textContent = link ? "Link your Google account" : setting ? "Set your TWI password" : "Complete registration";
            get("googleEmail").textContent = [data.email, data.username].filter(Boolean).join(" • ");
            get("googleNames").disabled = get("googleNames").hidden = hideNames;
            get("googleLink").hidden = get("twiPassword").disabled = !link;
            get("googleFirst").value = data.firstName || "";
            get("googleSurname").value = data.surname || "";
            submit.textContent = link ? "Link Google and sign in" : setting ? "Save password and sign in" : "Create account";
        } catch (err) {
            showMessage(err.message, get("googleModal").classList.contains("hidden") ? "signinModal" : "googleModal", true);
        } finally { submit.disabled = false; }
    }
    form.onsubmit = event => {
        event.preventDefault();
        if (submit.disabled) return;
        const details = Object.fromEntries(new FormData(form));
        if (details.newPassword !== details.confirmPassword)
            return showMessage("The passwords do not match.", "googleModal", true);
        if (details.newPassword && (details.newPassword.trim().length < 8 ||
            new TextEncoder().encode(details.newPassword).length > 72))
            return showMessage("Use at least 8 characters and at most 72 bytes.", "googleModal", true);
        exchange(details);
    };
    exchange();
})();
