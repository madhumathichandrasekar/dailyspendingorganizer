
const API_URL = "http://localhost:8080/api/auth/login";

const loginForm = document.getElementById("loginForm");
const usernameInput = document.getElementById("username");
const passwordInput = document.getElementById("password");
const loginMessage = document.getElementById("loginMessage");
const loginButton = document.getElementById("loginButton");

const rememberMe = document.getElementById("rememberMe");
const togglePassword = document.getElementById("togglePassword");

// Restore username
const savedUsername = localStorage.getItem("spendwise_saved_username");

if (savedUsername) {
    usernameInput.value = savedUsername;
    rememberMe.checked = true;
}

// Show / Hide password
togglePassword.addEventListener("click", function () {
    passwordInput.type =
        passwordInput.type === "password" ? "text" : "password";

    this.textContent =
        passwordInput.type === "password" ? "Show" : "Hide";
});

// Login
loginForm.addEventListener("submit", async function (event) {
    event.preventDefault();

    const username = usernameInput.value.trim().toLowerCase();
    const password = passwordInput.value;

    loginMessage.textContent = "";
    loginMessage.className = "message";

    if (!username || !password) {
        loginMessage.textContent = "Enter username and password.";
        loginMessage.classList.add("error");
        return;
    }

    loginButton.disabled = true;
    loginButton.textContent = "Logging in...";

    try {
        const response = await fetch(API_URL, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ username, password })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Login failed.");
        }

        if (!data.token || !data.user?.id) {
            throw new Error("Token or user ID missing from server response.");
        }

        // Clear old login data
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        localStorage.removeItem("userId");

        // Save new login data
        localStorage.setItem("token", data.token);
        localStorage.setItem("user", JSON.stringify(data.user));
        localStorage.setItem("userId", data.user.id);

        // Remember username
        if (rememberMe.checked) {
            localStorage.setItem("spendwise_saved_username", username);
        } else {
            localStorage.removeItem("spendwise_saved_username");
        }

        loginMessage.textContent = "Login successful!";
        loginMessage.classList.add("success");

        setTimeout(() => {
            window.location.href = "index.html";
        }, 800);

    } catch (error) {
        loginMessage.textContent = error.message;
        loginMessage.classList.add("error");

    } finally {
        loginButton.disabled = false;
        loginButton.innerHTML = 'Login <span>→</span>';
    }
});
