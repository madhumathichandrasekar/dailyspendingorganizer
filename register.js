
const API_URL = "http://localhost:8080/api/auth/register";

const registerForm = document.getElementById("registerForm");

const registerMessage = document.getElementById("registerMessage");
const registerButton = document.getElementById("registerButton");

registerForm.addEventListener("submit", async function(event) {
  event.preventDefault();

  const name = document.getElementById("name").value.trim();
  const username = document.getElementById("username").value.trim().toLowerCase();
  const email = document.getElementById("email").value.trim().toLowerCase();
  const phone = document.getElementById("phone").value.trim();
  const password = document.getElementById("password").value;
  const confirmPassword = document.getElementById("confirmPassword").value;

  registerMessage.textContent = "";
  registerMessage.className = "message";

  if (password.length < 8) {
    registerMessage.textContent = "Password must contain at least 8 characters.";
    registerMessage.classList.add("error");
    return;
  }

  if (password !== confirmPassword) {
    registerMessage.textContent = "Passwords do not match.";
    registerMessage.classList.add("error");
    return;
  }

  if (!/^[0-9]{10}$/.test(phone)) {
    registerMessage.textContent = "Enter a valid 10-digit phone number.";
    registerMessage.classList.add("error");
    return;
  }

  registerButton.disabled = true;
  registerButton.textContent = "Creating Account...";

  try {
    const response = await fetch(API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        name,
        username,
        email,
        phone,
        password
      })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Registration failed.");
    }

    localStorage.setItem("spendwise_saved_username", username);

    registerMessage.textContent = "Registration successful! Redirecting to login...";
    registerMessage.classList.add("success");

    setTimeout(() => {
      window.location.href = "login.html";
    }, 1200);

  } catch (error) {
    registerMessage.textContent = error.message;
    registerMessage.classList.add("error");

  } finally {
    registerButton.disabled = false;
    registerButton.textContent = "Create Account";
  }
});
