import {
    auth,
    isFirebaseConfigured,
    onAuthStateChanged,
    updateProfile,
    signOut,
    EmailAuthProvider,
    reauthenticateWithCredential,
    updatePassword,
    verifyBeforeUpdateEmail,
    deleteUser
} from "./firebase-config.js";

document.addEventListener("DOMContentLoaded", () => {
    const avatarEl = document.getElementById("account-avatar");
    const displayNameEl = document.getElementById("account-display-name");
    const emailLabelEl = document.getElementById("account-email-label");
    const globalStatusEl = document.getElementById("account-global-status");

    // Profile form
    const profileForm = document.getElementById("profile-form");
    const profNameInput = document.getElementById("prof-name");
    const profPhoneInput = document.getElementById("prof-phone");
    const profEmailReadonly = document.getElementById("prof-email-readonly");
    const profAddressInput = document.getElementById("prof-address");
    const profCityInput = document.getElementById("prof-city");
    const profStateInput = document.getElementById("prof-state");
    const profPincodeInput = document.getElementById("prof-pincode");
    const saveProfileBtn = document.getElementById("save-profile-btn");

    // Orders
    const ordersListEl = document.getElementById("orders-list");

    // Security forms
    const changeEmailForm = document.getElementById("change-email-form");
    const newEmailInput = document.getElementById("new-email");
    const emailCurrentPwInput = document.getElementById("email-current-password");
    const changeEmailBtn = document.getElementById("change-email-btn");

    const changePasswordForm = document.getElementById("change-password-form");
    const currentPwInput = document.getElementById("current-password");
    const newPwInput = document.getElementById("new-password");
    const confirmNewPwInput = document.getElementById("confirm-new-password");
    const changePasswordBtn = document.getElementById("change-password-btn");

    // Logout & Delete
    const navLogoutBtn = document.getElementById("nav-logout-btn");
    const panelLogoutBtn = document.getElementById("panel-logout-btn");
    const openDeleteBtn = document.getElementById("open-delete-btn");
    const deleteAccountForm = document.getElementById("delete-account-form");
    const deletePasswordInput = document.getElementById("delete-password");
    const cancelDeleteBtn = document.getElementById("cancel-delete-btn");
    const confirmDeleteBtn = document.getElementById("confirm-delete-btn");

    let currentUser = null;

    function goStoreHome() {
        window.location.href = window.location.protocol === "file:" ? "index.html" : "/";
    }

    function goLogin() {
        window.location.href = window.location.protocol === "file:" ? "Register/register.html" : "/Register/register.html";
    }

    function showStatus(message, type = "success") {
        globalStatusEl.textContent = message;
        globalStatusEl.className = `account-status ${type}`;
        globalStatusEl.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }

    function getFriendlyError(error) {
        switch (error?.code) {
            case "auth/wrong-password":
            case "auth/invalid-credential":
                return "Current password is incorrect.";
            case "auth/weak-password":
                return "New password must be at least 6 characters.";
            case "auth/invalid-email":
                return "Please enter a valid email address.";
            case "auth/email-already-in-use":
                return "That email is already linked to another account.";
            case "auth/requires-recent-login":
                return "Please enter your current password to confirm this change.";
            default:
                return error?.message || "Something went wrong. Please try again.";
        }
    }

    function profileStorageKey(uid) {
        return `blush_profile_${uid}`;
    }

    function ordersStorageKey(uid) {
        return `blush_orders_${uid}`;
    }

    function loadProfile(user) {
        const saved = JSON.parse(localStorage.getItem(profileStorageKey(user.uid)) || "{}");
        const name = saved.name || user.displayName || (user.email ? user.email.split("@")[0] : "Customer");

        avatarEl.textContent = name.charAt(0).toUpperCase();
        displayNameEl.textContent = name;
        emailLabelEl.textContent = user.email || "";

        profNameInput.value = name;
        profEmailReadonly.value = user.email || "";
        profPhoneInput.value = saved.phone || "";
        profAddressInput.value = saved.address || "";
        profCityInput.value = saved.city || "";
        profStateInput.value = saved.state || "";
        profPincodeInput.value = saved.pincode || "";
    }

    function renderOrders(user) {
        const orders = JSON.parse(localStorage.getItem(ordersStorageKey(user.uid)) || "[]");
        if (orders.length === 0) {
            ordersListEl.innerHTML = `
                <div class="orders-empty">
                    <i class="fa-solid fa-box-open"></i>
                    <p>You haven't placed any orders yet.</p>
                    <a href="index.html#products-section" class="btn-primary">Start Shopping</a>
                </div>
            `;
            return;
        }

        ordersListEl.innerHTML = "";
        orders.forEach((order) => {
            const card = document.createElement("div");
            card.className = "order-history-card";

            const itemsHtml = (order.items || [])
                .map(
                    (item) => `
                    <li class="order-item-row">
                        <div>
                            <strong>${item.name}</strong> &times; ${item.quantity}
                            ${item.customNote ? `<div class="order-item-note">Note: ${item.customNote}</div>` : ""}
                            ${item.type === "custom" ? `<div class="order-item-note">${item.desc}</div>` : ""}
                        </div>
                        <span>₹${(item.price * item.quantity).toLocaleString()}</span>
                    </li>`
                )
                .join("");

            card.innerHTML = `
                <div class="order-card-header">
                    <div>
                        <span class="order-id">Order #${order.id}</span>
                        <span class="order-date">${new Date(order.createdAt).toLocaleString()}</span>
                    </div>
                    <span class="order-status-badge">${order.status || "Placed"}</span>
                </div>
                <ul class="order-items-list">${itemsHtml}</ul>
                ${order.giftNote ? `<p class="order-gift-note">💌 Gift Note: "${order.giftNote}"</p>` : ""}
                ${order.shippingSummary ? `<p class="order-shipping-line"><i class="fa-solid fa-location-dot"></i> ${order.shippingSummary}</p>` : ""}
                <div class="order-card-footer">
                    <strong class="order-total">Total: ₹${Number(order.total || 0).toLocaleString()}</strong>
                    <button type="button" class="btn-outline reorder-btn">Reorder to Bag</button>
                </div>
            `;

            card.querySelector(".reorder-btn").addEventListener("click", () => {
                const currentCart = JSON.parse(localStorage.getItem("blush_cart") || "[]");
                (order.items || []).forEach((item) => {
                    const existing = currentCart.find((c) => c.id === item.id && (c.customNote || "") === (item.customNote || ""));
                    if (existing) {
                        existing.quantity += item.quantity;
                    } else {
                        currentCart.push({ ...item });
                    }
                });
                localStorage.setItem("blush_cart", JSON.stringify(currentCart));
                showStatus("Items added back to your shopping bag!", "success");
                setTimeout(goStoreHome, 700);
            });

            ordersListEl.appendChild(card);
        });
    }

    // Tab switching
    const tabs = document.querySelectorAll(".account-tab");
    const panels = document.querySelectorAll(".account-panel");
    tabs.forEach((tab) => {
        tab.addEventListener("click", () => {
            tabs.forEach((t) => t.classList.remove("active"));
            panels.forEach((p) => p.classList.remove("active"));
            tab.classList.add("active");
            const targetPanel = document.getElementById(`panel-${tab.dataset.tab}`);
            if (targetPanel) targetPanel.classList.add("active");
        });
    });

    // Save profile
    profileForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        if (!currentUser) return;

        const name = profNameInput.value.trim();
        if (!name) {
            showStatus("Please enter your name.", "error");
            return;
        }

        saveProfileBtn.disabled = true;
        try {
            await updateProfile(currentUser, { displayName: name });
            const profileData = {
                name,
                phone: profPhoneInput.value.trim(),
                address: profAddressInput.value.trim(),
                city: profCityInput.value.trim(),
                state: profStateInput.value.trim(),
                pincode: profPincodeInput.value.trim(),
                updatedAt: new Date().toISOString()
            };
            localStorage.setItem(profileStorageKey(currentUser.uid), JSON.stringify(profileData));
            localStorage.setItem("blush_username", name);

            avatarEl.textContent = name.charAt(0).toUpperCase();
            displayNameEl.textContent = name;
            showStatus("Profile and shipping address saved!", "success");
        } catch (error) {
            showStatus(getFriendlyError(error), "error");
        } finally {
            saveProfileBtn.disabled = false;
        }
    });

    // Re-authenticate helper
    async function reauth(password) {
        const credential = EmailAuthProvider.credential(currentUser.email, password);
        await reauthenticateWithCredential(currentUser, credential);
    }

    // Change email
    changeEmailForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        if (!currentUser) return;

        const newEmail = newEmailInput.value.trim();
        const currentPw = emailCurrentPwInput.value;

        changeEmailBtn.disabled = true;
        try {
            await reauth(currentPw);
            await verifyBeforeUpdateEmail(currentUser, newEmail);
            changeEmailForm.reset();
            showStatus(`Verification link sent to ${newEmail}. Confirm it in your inbox to complete the email change.`, "success");
        } catch (error) {
            showStatus(getFriendlyError(error), "error");
        } finally {
            changeEmailBtn.disabled = false;
        }
    });

    // Change password
    changePasswordForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        if (!currentUser) return;

        const currentPw = currentPwInput.value;
        const newPw = newPwInput.value;
        const confirmPw = confirmNewPwInput.value;

        if (newPw !== confirmPw) {
            showStatus("New passwords do not match.", "error");
            return;
        }
        if (newPw.length < 6) {
            showStatus("New password must be at least 6 characters.", "error");
            return;
        }

        changePasswordBtn.disabled = true;
        try {
            await reauth(currentPw);
            await updatePassword(currentUser, newPw);
            changePasswordForm.reset();
            showStatus("Password updated successfully!", "success");
        } catch (error) {
            showStatus(getFriendlyError(error), "error");
        } finally {
            changePasswordBtn.disabled = false;
        }
    });

    // Logout
    async function handleLogout() {
        try {
            if (isFirebaseConfigured() && auth) {
                await signOut(auth);
            }
        } finally {
            localStorage.removeItem("blush_username");
            goStoreHome();
        }
    }

    navLogoutBtn.addEventListener("click", handleLogout);
    panelLogoutBtn.addEventListener("click", handleLogout);

    // Delete account
    openDeleteBtn.addEventListener("click", () => {
        deleteAccountForm.classList.remove("hidden");
    });

    cancelDeleteBtn.addEventListener("click", () => {
        deleteAccountForm.classList.add("hidden");
        deleteAccountForm.reset();
    });

    deleteAccountForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        if (!currentUser) return;

        confirmDeleteBtn.disabled = true;
        try {
            const uid = currentUser.uid;
            await reauth(deletePasswordInput.value);
            await deleteUser(currentUser);
            localStorage.removeItem(profileStorageKey(uid));
            localStorage.removeItem(ordersStorageKey(uid));
            localStorage.removeItem("blush_username");
            goStoreHome();
        } catch (error) {
            showStatus(getFriendlyError(error), "error");
        } finally {
            confirmDeleteBtn.disabled = false;
        }
    });

    // Auth state listener
    if (!isFirebaseConfigured() || !auth) {
        showStatus("Firebase is not configured.", "error");
        return;
    }

    onAuthStateChanged(auth, (user) => {
        if (!user) {
            goLogin();
            return;
        }
        currentUser = user;
        loadProfile(user);
        renderOrders(user);
    });
});
