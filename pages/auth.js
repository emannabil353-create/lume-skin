const USERS_KEY = "lumeUsers";
const SESSION_KEY = "lumeCurrentUser";

const ADMIN_LOGIN_ID = "admin@123";
const ADMIN_LOGIN_PASS = "1234";

function readUsers() {
    try {
        const parsed = JSON.parse(localStorage.getItem(USERS_KEY));
        return Array.isArray(parsed) ? parsed : [];
    } catch {
        return [];
    }
}

function writeUsers(users) {
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

function getCurrentUser() {
    try {
        return JSON.parse(localStorage.getItem(SESSION_KEY)) || null;
    } catch {
        return null;
    }
}

function setCurrentUser(user) {
    localStorage.setItem(SESSION_KEY, JSON.stringify(user));
}

function logoutUser() {
    localStorage.removeItem(SESSION_KEY);
    const inPages = window.location.pathname.includes("/pages/");
    window.location.href = inPages ? "login.html" : "pages/login.html";
}

function getRedirectTarget() {
    const params = new URLSearchParams(window.location.search);
    const redirect = params.get("redirect");
    if (!redirect) return "orders.html";
    if (redirect.startsWith("http") || redirect.startsWith("//")) return "orders.html";
    return redirect;
}

function requireAuthForCheckout() {
    const user = getCurrentUser();
    if (!user) {
        const currentPage = "checkout.html" + window.location.search;
        window.location.replace("login.html?redirect=" + encodeURIComponent(currentPage));
        return false;
    }
    return true;
}

function getBasePrefix() {
    return window.location.pathname.includes("/pages/") ? "" : "pages/";
}

function getFirstName(fullName) {
    const clean = (fullName || "").trim();
    if (!clean) return "Account";
    return clean.split(/\s+/)[0];
}

function syncAuthHeader() {
    const user = getCurrentUser();
    const navLinks = document.querySelector(".nav-links");
    if (!navLinks) return;

    const prefix = getBasePrefix();

    // 1) ضمان وجود رابط Admin في الهيدر دائمًا
    let adminLink = Array.from(navLinks.querySelectorAll("a")).find((a) =>
        (a.getAttribute("href") || "").includes("admin.html")
    );
    if (!adminLink) {
        adminLink = document.createElement("a");
        adminLink.href = `${prefix}admin.html`;
        adminLink.textContent = "Admin";

        const cartLink = navLinks.querySelector(".cart-icon-link");
        if (cartLink) {
            navLinks.insertBefore(adminLink, cartLink);
        } else {
            navLinks.appendChild(adminLink);
        }
    }

    // 2) إيجاد رابط Login / Account
    const authLink = Array.from(navLinks.querySelectorAll("a")).find((a) => {
        const href = a.getAttribute("href") || "";
        return href.includes("login.html") || a.dataset.authLink === "true";
    });

    const existingBadge = navLinks.querySelector(".welcome-user");
    const existingLogout = navLinks.querySelector(".logout-btn");

    if (user) {
        const firstName = getFirstName(user.name);

        if (existingBadge) {
            existingBadge.textContent = `Welcome, ${firstName}`;
        } else {
            const welcomeEl = document.createElement("span");
            welcomeEl.className = "welcome-user";
            welcomeEl.textContent = `Welcome, ${firstName}`;
            welcomeEl.title = user.email || "";

            if (authLink) {
                authLink.replaceWith(welcomeEl);
            } else {
                navLinks.appendChild(welcomeEl);
            }
        }

        if (!existingLogout) {
            const logoutBtn = document.createElement("button");
            logoutBtn.type = "button";
            logoutBtn.className = "logout-btn";
            logoutBtn.textContent = "Logout";
            logoutBtn.addEventListener("click", logoutUser);
            navLinks.appendChild(logoutBtn);
        }
    } else {
        if (existingBadge) {
            const loginLink = document.createElement("a");
            loginLink.href = `${prefix}login.html`;
            loginLink.textContent = "Login";
            loginLink.dataset.authLink = "true";
            existingBadge.replaceWith(loginLink);
        } else if (authLink) {
            authLink.textContent = "Login";
            authLink.href = `${prefix}login.html`;
            authLink.dataset.authLink = "true";
        }

        if (existingLogout) {
            existingLogout.remove();
        }
    }
}

// منطق صفحة Register
const registerForm = document.getElementById("registerForm");
if (registerForm) {
    registerForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const name = (document.getElementById("regName")?.value || "").trim();
        const email = (document.getElementById("regEmail")?.value || "").trim().toLowerCase();
        const password = document.getElementById("regPassword")?.value || "";
        const msgEl = document.getElementById("authMessage");

        const users = readUsers();
        if (users.some((u) => (u.email || "").trim().toLowerCase() === email)) {
            if (msgEl) {
                msgEl.textContent = "This email is already registered. Please log in.";
                msgEl.className = "auth-msg error";
            }
            return;
        }

        const newUser = { id: "USR-" + Date.now(), name, email, password };
        users.push(newUser);
        writeUsers(users);
        setCurrentUser({ id: newUser.id, name: newUser.name, email: newUser.email });

        window.location.href = getRedirectTarget();
    });
}

// منطق صفحة Login
const loginForm = document.getElementById("loginForm");
if (loginForm) {
    const params = new URLSearchParams(window.location.search);
    const noticeEl = document.getElementById("authNotice");
    if (noticeEl && (params.get("redirect") || "").includes("checkout")) {
        noticeEl.textContent = "Please sign in or create an account to complete your checkout.";
        noticeEl.style.display = "block";
    }

    loginForm.addEventListener("submit", (e) => {
        e.preventDefault();

        const emailInput =
            document.getElementById("loginEmail") ||
            loginForm.querySelector('input[type="email"], input[type="text"], input[name*="email" i]');
        const passInput =
            document.getElementById("loginPassword") ||
            loginForm.querySelector('input[type="password"]');
        const msgEl = document.getElementById("authMessage");

        const rawLogin = (emailInput?.value || "").trim().toLowerCase();
        const password = passInput?.value || "";

        if (rawLogin === ADMIN_LOGIN_ID && password === ADMIN_LOGIN_PASS) {
            setCurrentUser({
                id: "ADM-1",
                name: "Admin",
                email: ADMIN_LOGIN_ID,
                role: "admin"
            });
            window.location.href = getRedirectTarget();
            return;
        }

        const users = readUsers();
        const matched = users.find(
            (u) => (u.email || "").trim().toLowerCase() === rawLogin && u.password === password
        );

        if (!matched) {
            if (msgEl) {
                msgEl.textContent = "Invalid email or password. Create an account if you are new.";
                msgEl.className = "auth-msg error";
            }
            return;
        }

        setCurrentUser({ id: matched.id, name: matched.name, email: matched.email });
        window.location.href = getRedirectTarget();
    });
}

document.addEventListener("DOMContentLoaded", syncAuthHeader);