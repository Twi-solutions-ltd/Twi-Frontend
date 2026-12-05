
document.addEventListener("DOMContentLoaded", () => {
    const signinModal = document.getElementById("signinModal");
    const signupModal = document.getElementById("signupModal");
    const verifyModal = document.getElementById("verifyModal");

    const toSignupLink = document.getElementById("toSignupLink");
    const toSigninLink = document.getElementById("toSigninLink");

    const closeSigninBtn = document.getElementById("closeSigninBtn");
    const closeSignupBtn = document.getElementById("closeSignupBtn");
    const closeVerifyBtn = document.getElementById("closeVerifyBtn");

    // Open Sign Up
    toSignupLink.addEventListener("click", (event) => {
        event.preventDefault();
        signinModal.classList.add("hidden");
        signupModal.classList.remove("hidden");
    });

    // Open Sign In
    toSigninLink.addEventListener("click", (event) => {
        event.preventDefault();
        signupModal.classList.add("hidden");
        verifyModal.classList.add("hidden");
        signinModal.classList.remove("hidden");
    });

    // Close modals
    closeSigninBtn.addEventListener("click", () => {
        signinModal.classList.add("hidden");
    });

    closeSignupBtn.addEventListener("click", () => {
        signupModal.classList.add("hidden");
    });

    closeVerifyBtn.addEventListener("click", () => {
        verifyModal.classList.add("hidden");
    });
});
