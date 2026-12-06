import {
    auth,
    isFirebaseConfigured,
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    updateProfile
} from "../firebase-config.js";

let usernameRef = document.getElementById("username");
let usernameLabel = document.querySelector('label[for="username"]');
let emailRef = document.getElementById("email");
let passwordRef = document.getElementById("password");
let confirmPasswordRef = document.getElementById("confirm-password");
let eyeL = document.querySelector(".eyeball-l");
let eyeR = document.querySelector(".eyeball-r");
let handL = document.querySelector(".hand-l");
let handR = document.querySelector(".hand-r");
let container = document.querySelector(".container");
let formTitle = document.getElementById("form-title");
let submitBtn = document.getElementById("submit-btn");
let toggleText = document.getElementById("toggle-text");
let authMessage = document.getElementById("auth-message");

function showAuthMessage(text, type = "error") {
    if (authMessage) {
        authMessage.textContent = text;
        authMessage.className = `auth-message ${type}`;
    } else {
        alert(text);
    }
}

function clearAuthMessage() {
    if (authMessage) {
        authMessage.textContent = "";
        authMessage.className = "auth-message";
    }
}

function redirectToStore() {
    const target = window.location.protocol === "file:" ? "../index.html" : "/";
    window.location.replace(target);
}

let normalEyeStyle = () => {
    eyeL.style.cssText = "left: 0.6em; top: 0.6em;";
    eyeR.style.cssText = "right: 0.6em; top: 0.6em;";
};

let normalHandStyle = () => {
    handL.style.cssText =
        "height: 2.81em; top: 8.4em; left: 7.5em; transform: rotate(0deg);";
    handR.style.cssText =
        "height: 2.81em; top: 8.4em; right: 7.5em; transform: rotate(0deg);";
};

// When clicked on username input
usernameRef.addEventListener("focus", () => {
    eyeL.style.cssText = "left: 0.75em; top: 1.12em;";
    eyeR.style.cssText = "right: 0.75em; top: 1.12em;";
    normalHandStyle();
});

// When clicked on email input
emailRef.addEventListener("focus", () => {
    eyeL.style.cssText = "left: 0.75em; top: 1.12em;";
    eyeR.style.cssText = "right: 0.75em; top: 1.12em;";
    normalHandStyle();
});

// When clicked on password input
passwordRef.addEventListener("focus", () => {
    handL.style.cssText =
        "height: 6.56em; top: 3.87em; left: 11.75em; transform: rotate(-155deg);";
    handR.style.cssText =
        "height: 6.56em; top: 3.87em; right: 11.75em; transform: rotate(155deg);";
    normalEyeStyle();
});

// When clicked on confirm password input
confirmPasswordRef.addEventListener("focus", () => {
    handL.style.cssText =
        "height: 6.56em; top: 3.87em; left: 11.75em; transform: rotate(-155deg);";
    handR.style.cssText =
        "height: 6.56em; top: 3.87em; right: 11.75em; transform: rotate(155deg);";
    normalEyeStyle();
});

// When clicked outside username, email, password, and confirm password inputs
document.addEventListener("click", (e) => {
    let clickedElem = e.target;
    if (
        clickedElem != usernameRef &&
        clickedElem != emailRef &&
        clickedElem != passwordRef &&
        clickedElem != confirmPasswordRef
    ) {
        normalEyeStyle();
        normalHandStyle();
    }
});

/**
 * Syncs form labels, input types, and required attributes for Login vs Register mode.
 */
function setFormMode(isSignup) {
    clearAuthMessage();
    if (isSignup) {
        container.classList.add("signup-mode");
        formTitle.innerText = "Register";
        submitBtn.innerText = "Sign Up";
        if (usernameLabel) usernameLabel.innerText = "Enter your username";
        usernameRef.type = "text";
        usernameRef.placeholder = "Username";
        emailRef.setAttribute("required", "");
        confirmPasswordRef.setAttribute("required", "");
        toggleText.innerHTML = 'Already have an account? <a href="#" id="toggle-link">Login</a>';
    } else {
        container.classList.remove("signup-mode");
        formTitle.innerText = "Login";
        submitBtn.innerText = "Login";
        if (usernameLabel) usernameLabel.innerText = "Enter your email";
        usernameRef.type = "email";
        usernameRef.placeholder = "Email";
        emailRef.removeAttribute("required");
        confirmPasswordRef.removeAttribute("required");
        toggleText.innerHTML = 'Don\'t have an account? <a href="#" id="toggle-link">Sign Up</a>';
    }
}

/**
 * Maps Firebase Auth error codes to user-friendly messages.
 */
function getAuthErrorMessage(error) {
    switch (error?.code) {
        case "auth/email-already-in-use":
            return "An account with this email already exists. Please login instead.";
        case "auth/invalid-email":
            return "Please enter a valid email address.";
        case "auth/weak-password":
            return "Password should be at least 6 characters.";
        case "auth/invalid-credential":
        case "auth/wrong-password":
        case "auth/user-not-found":
            return "Invalid email or password. Please try again.";
        case "auth/too-many-requests":
            return "Too many attempts. Please wait a moment and try again.";
        default:
            return error?.message || "Authentication failed. Please try again.";
    }
}

// Handle Login / Sign Up Toggle
document.addEventListener("click", (e) => {
    if (e.target && e.target.id === "toggle-link") {
        e.preventDefault();
        setFormMode(!container.classList.contains("signup-mode"));
    }
});

// Handle form submission with Firebase Authentication
const form = document.querySelector("form");
form.addEventListener("submit", async (e) => {
    e.preventDefault();

    if (!isFirebaseConfigured() || !auth) {
        showAuthMessage("Firebase is not configured yet. Please check firebase-config.js.");
        return;
    }

    clearAuthMessage();
    const isSignup = container.classList.contains("signup-mode");
    const primaryInput = usernameRef.value.trim();
    const password = passwordRef.value;

    submitBtn.disabled = true;
    const originalBtnText = submitBtn.innerText;
    submitBtn.innerText = "Please wait...";

    try {
        if (isSignup) {
            const email = emailRef.value.trim();
            const confirmPassword = confirmPasswordRef.value;
            if (password !== confirmPassword) {
                showAuthMessage("Passwords do not match!");
                return;
            }

            const userCredential = await createUserWithEmailAndPassword(auth, email, password);
            if (primaryInput) {
                await updateProfile(userCredential.user, { displayName: primaryInput });
            }
            const displayName = primaryInput || email.split("@")[0];
            localStorage.setItem("blush_username", displayName);
            showAuthMessage(`Welcome, ${displayName}! Redirecting to store...`, "success");
        } else {
            const userCredential = await signInWithEmailAndPassword(auth, primaryInput, password);
            const displayName =
                userCredential.user.displayName ||
                (userCredential.user.email ? userCredential.user.email.split("@")[0] : primaryInput);
            localStorage.setItem("blush_username", displayName);
            showAuthMessage(`Welcome back, ${displayName}! Redirecting...`, "success");
        }

        setTimeout(redirectToStore, 600);
    } catch (error) {
        showAuthMessage(getAuthErrorMessage(error));
    } finally {
        submitBtn.disabled = false;
        submitBtn.innerText = originalBtnText;
    }
});

// Check URL mode on page load to set correct form layout
function checkURLMode() {
    const urlParams = new URLSearchParams(window.location.search);
    const mode = urlParams.get("mode");
    setFormMode(mode === "signup");
}
checkURLMode();