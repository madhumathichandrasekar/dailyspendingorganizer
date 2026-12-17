
/* =========================================
   SPENDWISE - DAILY SPENDING ORGANIZER
   FULL CORRECTED CATEGORY.JS
========================================= */

const API_URL = "http://localhost:8080/api/categories";
const EXPENSE_API_URL = "http://localhost:8080/api/expenses";

const TASK_STORAGE_KEY = "spendwise_category_tasks";

let allCategories = [];
let allExpenses = [];
let selectedCategoryId = null;

const $ = id => document.getElementById(id);

// =========================================
// HELPERS
// =========================================

const money = amount =>
  "₹" + Number(amount || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

function getCategoryId(category) {
  return String(category?._id || category?.id || "");
}

function getTodayDate() {
  const date = new Date();

  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0")
  ].join("-");
}

function formatDate(value) {
  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return String(value);
  }

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric"
  });
}

function getCategoryIcon(name) {
  const icons = {
    food: "🍔",
    groceries: "🛒",
    travel: "🚗",
    transport: "🚌",
    shopping: "🛍️",
    entertainment: "🎬",
    education: "📚",
    health: "💊",
    medical: "🏥",
    bills: "🧾",
    rent: "🏠",
    savings: "💰",
    fitness: "🏋️",
    utilities: "💡"
  };

  return icons[String(name || "").toLowerCase()] || "📁";
}

// =========================================
// AUTHENTICATION TOKEN
// =========================================

function getAuthToken() {
  const keys = [
    "token",
    "authToken",
    "accessToken",
    "jwtToken"
  ];

  for (const key of keys) {
    const token = localStorage.getItem(key);

    if (token) {
      return token;
    }
  }

  return null;
}

// =========================================
// API REQUEST
// =========================================

async function apiRequest(url, options = {}) {

  const token = getAuthToken();

  if (!token) {
    throw new Error("Authentication token is missing. Please login again.");
  }

  const headers = {
    ...(options.headers || {}),
    Authorization: `Bearer ${token}`
  };

  if (
    options.body &&
    !headers["Content-Type"]
  ) {
    headers["Content-Type"] = "application/json";
  }

  const response = await fetch(url, {
    ...options,
    headers
  });

  const responseText = await response.text();

  let result = {};

  if (responseText) {
    try {
      result = JSON.parse(responseText);
    } catch {
      result = { message: responseText };
    }
  }

  if (!response.ok) {

    if (response.status === 401 || response.status === 403) {
      localStorage.removeItem("token");
      throw new Error("Session expired or invalid. Please login again.");
    }

    throw new Error(
      result.message ||
      result.error ||
      `Request failed: ${response.status}`
    );
  }

  return result;
}

// =========================================
// RESPONSE ARRAY HANDLER
// =========================================

function extractArray(result, key) {

  if (Array.isArray(result)) {
    return result;
  }

  if (Array.isArray(result?.[key])) {
    return result[key];
  }

  if (Array.isArray(result?.data?.[key])) {
    return result.data[key];
  }

  if (Array.isArray(result?.data)) {
    return result.data;
  }

  throw new Error(`${key} array not found in API response.`);
}

// =========================================
// DOM ELEMENTS
// =========================================

const todayElement = $("today");

const categoryForm = $("categoryForm");
const message = $("message");

const categoryCards = $("categoryCards");
const categoryTable = $("categoryTable");
const summaryList = $("summaryList");

const taskContainer = $("taskContainer");

const expenseForm = $("expenseForm");
const expenseMessage = $("expenseMessage");

const expenseCategory = $("expenseCategory");
const expenseDate = $("expenseDate");

const transactionList = $("transactionList");

// =========================================
// DATE INITIALIZATION
// =========================================

if (todayElement) {
  todayElement.textContent = new Date().toLocaleDateString(
    "en-IN",
    {
      weekday: "short",
      day: "numeric",
      month: "long",
      year: "numeric"
    }
  );
}

if (expenseDate) {
  expenseDate.value = getTodayDate();
}

// =========================================
// MESSAGE FUNCTIONS
// =========================================

function showMessage(text, success = true) {

  if (!message) return;

  message.textContent = text;
  message.style.color = success ? "#34d399" : "#fb7185";
}

function showExpenseMessage(text, success = true) {

  if (!expenseMessage) return;

  expenseMessage.textContent = text;

  expenseMessage.style.color =
    success ? "#34d399" : "#fb7185";
}

// =========================================
// DASHBOARD
// =========================================

function updateDashboard(categories) {

  const totalBudget = categories.reduce(
    (sum, cat) =>
      sum + Number(cat.allocatedAmount || 0),
    0
  );

  const totalSpent = categories.reduce(
    (sum, cat) =>
      sum + Number(cat.spentAmount || 0),
    0
  );

  if ($("totalBudget")) {
    $("totalBudget").textContent = money(totalBudget);
  }

  if ($("totalSpent")) {
    $("totalSpent").textContent = money(totalSpent);
  }

  if ($("remaining")) {
    $("remaining").textContent =
      money(totalBudget - totalSpent);
  }

  if ($("categoryCount")) {
    $("categoryCount").textContent = categories.length;
  }
}

// =========================================
// LOAD CATEGORIES
// =========================================

async function loadCategories() {

  try {

    const result = await apiRequest(API_URL);

    const categories = extractArray(result, "categories");

    allCategories = categories;

    updateDashboard(categories);

    displayCategoryCards(categories);

    displayCategoryTable(categories);

    displaySummary(categories);

    updateExpenseCategories();

    if (selectedCategoryId) {

      const exists = categories.some(
        cat => getCategoryId(cat) === selectedCategoryId
      );

      if (exists) {
        displayTasks(selectedCategoryId);
      } else {
        selectedCategoryId = null;
        showTaskWelcome();
      }
    }

    return true;

  } catch (error) {

    console.error("Category loading error:", error);

    showMessage(error.message, false);

    if (categoryCards) {
      categoryCards.innerHTML =
        `<p>${escapeHTML(error.message)}</p>`;
    }

    return false;
  }
}

// =========================================
// CATEGORY TABLE
// =========================================

function displayCategoryTable(categories) {

  if (!categoryTable) return;

  if (!categories.length) {

    categoryTable.innerHTML = `
      <tr>
        <td colspan="5">No categories found.</td>
      </tr>
    `;

    return;
  }

  categoryTable.innerHTML = categories.map(cat => {

    const allocated = Number(cat.allocatedAmount || 0);
    const spent = Number(cat.spentAmount || 0);

    return `
      <tr>

        <td>
          ${getCategoryIcon(cat.categoryName)}
          ${escapeHTML(cat.categoryName)}
        </td>

        <td>${money(allocated)}</td>

        <td>${money(spent)}</td>

        <td>${money(allocated - spent)}</td>

        <td>
          <button
            type="button"
            class="delete-btn"
            data-id="${escapeHTML(getCategoryId(cat))}">
            Delete
          </button>
        </td>

      </tr>
    `;

  }).join("");
}

// =========================================
// CATEGORY CARDS
// =========================================

function displayCategoryCards(categories) {

  if (!categoryCards) return;

  if (!categories.length) {

    categoryCards.innerHTML = `
      <div class="empty-state">
        <h3>No categories yet</h3>
        <p>Create your first spending category.</p>
      </div>
    `;

    return;
  }

  categoryCards.innerHTML = categories.map(cat => {

    const allocated = Number(cat.allocatedAmount || 0);
    const spent = Number(cat.spentAmount || 0);

    const progress = allocated > 0
      ? Math.min((spent / allocated) * 100, 100)
      : 0;

    const tasks = getTasks(getCategoryId(cat));

    const completed = tasks.filter(
      task => task.completed
    ).length;

    return `
      <div
        class="category-card"
        data-category-id="${escapeHTML(getCategoryId(cat))}"
        role="button"
        tabindex="0">

        <div class="category-card-top">

          <span class="category-icon">
            ${getCategoryIcon(cat.categoryName)}
          </span>

          <span class="muted">↗ Open</span>

        </div>

        <h3>${escapeHTML(cat.categoryName)}</h3>

        <p>
          ${escapeHTML(cat.description || "Manage your expenses")}
        </p>

        <div class="category-amount">
          ${money(allocated)}
        </div>

        <div class="progress-track">
          <div
            class="progress-fill"
            style="width:${progress}%">
          </div>
        </div>

        <div class="category-footer">
          <span>Spent: ${money(spent)}</span>
          <span>${progress.toFixed(0)}%</span>
        </div>

        <div class="category-footer">
          <span>Left: ${money(allocated - spent)}</span>
          <span>✓ ${completed}/${tasks.length} tasks</span>
        </div>

      </div>
    `;

  }).join("");
}

// =========================================
// SUMMARY
// =========================================

function displaySummary(categories) {

  if (!summaryList) return;

  if (!categories.length) {
    summaryList.textContent = "No categories added yet.";
    return;
  }

  summaryList.innerHTML = categories.map(cat => {

    const allocated = Number(cat.allocatedAmount || 0);
    const spent = Number(cat.spentAmount || 0);

    return `
      <div class="summary-item">

        <strong>
          ${getCategoryIcon(cat.categoryName)}
          ${escapeHTML(cat.categoryName)}
        </strong>

        <small>Allocated: ${money(allocated)}</small>

        <small>Spent: ${money(spent)}</small>

        <small>Remaining: ${money(allocated - spent)}</small>

      </div>
    `;

  }).join("");
}

// =========================================
// ADD CATEGORY
// =========================================

if (categoryForm) {

  categoryForm.addEventListener("submit", async event => {

    event.preventDefault();

    const categoryName =
      $("categoryName")?.value.trim() || "";

    const allocatedAmount =
      Number($("allocatedAmount")?.value);

    const description =
      $("description")?.value.trim() || "";

    if (
      !categoryName ||
      !Number.isFinite(allocatedAmount) ||
      allocatedAmount < 0
    ) {
      showMessage("Enter valid category details.", false);
      return;
    }

    try {

      await apiRequest(API_URL, {
        method: "POST",

        body: JSON.stringify({
          categoryName,
          allocatedAmount,
          description
        })
      });

      categoryForm.reset();

      showMessage("Category created successfully!");

      await loadCategories();

    } catch (error) {

      console.error("Add category error:", error);

      showMessage(error.message, false);
    }

  });
}

// =========================================
// DELETE CATEGORY
// =========================================

if (categoryTable) {

  categoryTable.addEventListener("click", async event => {

    const button = event.target.closest(".delete-btn");

    if (!button) return;

    const id = button.dataset.id;

    if (!id) {
      showMessage("Category ID not found.", false);
      return;
    }

    if (!confirm("Delete this category?")) return;

    try {

      await apiRequest(
        `${API_URL}/${encodeURIComponent(id)}`,
        {
          method: "DELETE"
        }
      );

      if (selectedCategoryId === id) {
        selectedCategoryId = null;
        showTaskWelcome();
      }

      showMessage("Category deleted successfully!");

      await loadCategories();

    } catch (error) {

      console.error("Delete category error:", error);

      showMessage(error.message, false);
    }

  });
}

// =========================================
// CATEGORY CLICK
// =========================================

function openCategory(categoryId) {

  selectedCategoryId = categoryId;

  displayTasks(categoryId);

  if (taskContainer) {
    taskContainer.scrollIntoView({
      behavior: "smooth",
      block: "start"
    });
  }
}

if (categoryCards) {

  categoryCards.addEventListener("click", event => {

    const card = event.target.closest(".category-card");

    if (card) {
      openCategory(card.dataset.categoryId);
    }
  });

  categoryCards.addEventListener("keydown", event => {

    if (event.key !== "Enter" && event.key !== " ") return;

    const card = event.target.closest(".category-card");

    if (!card) return;

    event.preventDefault();

    openCategory(card.dataset.categoryId);
  });
}

// =========================================
// TASK STORAGE
// =========================================

function getAllTasks() {

  try {

    return JSON.parse(
      localStorage.getItem(TASK_STORAGE_KEY) || "{}"
    );

  } catch {

    return {};
  }
}

function saveAllTasks(tasks) {

  localStorage.setItem(
    TASK_STORAGE_KEY,
    JSON.stringify(tasks)
  );
}

function getTasks(categoryId) {

  const tasks = getAllTasks();

  return Array.isArray(tasks[categoryId])
    ? tasks[categoryId]
    : [];
}

function saveTasks(categoryId, tasks) {

  const allTasks = getAllTasks();

  allTasks[categoryId] = tasks;

  saveAllTasks(allTasks);
}

// =========================================
// TASK WELCOME
// =========================================

function showTaskWelcome() {

  if (!taskContainer) return;

  taskContainer.innerHTML = `
    <div class="empty-state">
      <h3>Select a category</h3>
      <p>Open a category to manage its tasks.</p>
    </div>
  `;
}

// =========================================
// DISPLAY TASKS
// =========================================

function displayTasks(categoryId) {

  if (!taskContainer) return;

  const category = allCategories.find(
    cat => getCategoryId(cat) === categoryId
  );

  if (!category) {
    showTaskWelcome();
    return;
  }

  const tasks = getTasks(categoryId);

  taskContainer.innerHTML = `
    <div class="task-section">

      <h3>
        ${getCategoryIcon(category.categoryName)}
        ${escapeHTML(category.categoryName)} Tasks
      </h3>

      <form id="taskForm">

        <input
          type="text"
          id="taskInput"
          placeholder="Enter a new task"
          required
        >

        <button type="submit">Add Task</button>

      </form>

      <div class="task-list">

        ${
          tasks.length
            ? tasks.map((task, index) => `
                <div class="task-item">

                  <label>
                    <input
                      type="checkbox"
                      data-task-index="${index}"
                      ${task.completed ? "checked" : ""}
                    >

                    <span>${escapeHTML(task.name)}</span>
                  </label>

                  <button
                    type="button"
                    data-task-delete="${index}">
                    Delete
                  </button>

                </div>
              `).join("")
            : "<p>No tasks added yet.</p>"
        }

      </div>

    </div>
  `;

  $("taskForm")?.addEventListener("submit", event => {

    event.preventDefault();

    const input = $("taskInput");
    const name = input.value.trim();

    if (!name) return;

    const updatedTasks = getTasks(categoryId);

    updatedTasks.push({
      name,
      completed: false
    });

    saveTasks(categoryId, updatedTasks);

    displayTasks(categoryId);
    displayCategoryCards(allCategories);
  });

  taskContainer.querySelectorAll("[data-task-index]")
    .forEach(checkbox => {

      checkbox.addEventListener("change", () => {

        const index = Number(checkbox.dataset.taskIndex);
        const updatedTasks = getTasks(categoryId);

        if (!updatedTasks[index]) return;

        updatedTasks[index].completed = checkbox.checked;

        saveTasks(categoryId, updatedTasks);

        displayTasks(categoryId);
        displayCategoryCards(allCategories);
      });
    });

  taskContainer.querySelectorAll("[data-task-delete]")
    .forEach(button => {

      button.addEventListener("click", () => {

        const index = Number(button.dataset.taskDelete);
        const updatedTasks = getTasks(categoryId);

        updatedTasks.splice(index, 1);

        saveTasks(categoryId, updatedTasks);

        displayTasks(categoryId);
        displayCategoryCards(allCategories);
      });
    });
}

// =========================================
// EXPENSE CATEGORY DROPDOWN
// =========================================

function updateExpenseCategories() {

  if (!expenseCategory) return;

  const previousValue = expenseCategory.value;

  const uniqueCategories = [
    ...new Map(
      allCategories
        .filter(cat => getCategoryId(cat))
        .map(cat => [getCategoryId(cat), cat])
    ).values()
  ];

  expenseCategory.innerHTML = `
    <option value="">Select Category</option>

    ${uniqueCategories.map(cat => `
      <option value="${escapeHTML(getCategoryId(cat))}">
        ${escapeHTML(cat.categoryName)}
      </option>
    `).join("")}
  `;

  if (
    uniqueCategories.some(
      cat => getCategoryId(cat) === previousValue
    )
  ) {
    expenseCategory.value = previousValue;
  }
}

// =========================================
// LOAD EXPENSES
// =========================================

async function loadExpenses() {

  try {

    const result = await apiRequest(EXPENSE_API_URL);

    allExpenses = extractArray(result, "expenses");

    displayExpenses(allExpenses);

    return true;

  } catch (error) {

    console.error("Expense loading error:", error);

    if (transactionList) {
      transactionList.innerHTML = `
        <p>${escapeHTML(error.message)}</p>
      `;
    }

    return false;
  }
}

// =========================================
// DISPLAY EXPENSES
// =========================================

function displayExpenses(expenses) {

  if (!transactionList) return;

  if (!expenses.length) {

    transactionList.innerHTML =
      "<p>No transactions found.</p>";

    return;
  }

  transactionList.innerHTML = expenses.map(expense => {

    const categoryId = String(
      expense.categoryId?._id ||
      expense.categoryId?.id ||
      expense.categoryId ||
      ""
    );

    const category = allCategories.find(
      cat => getCategoryId(cat) === categoryId
    );

    const expenseName =
      expense.name ||
      expense.expenseName ||
      expense.title ||
      "Expense";

    const categoryName =
      expense.categoryId?.categoryName ||
      category?.categoryName ||
      expense.categoryName ||
      "Category";

    return `
      <div class="transaction-item">

        <strong>${escapeHTML(expenseName)}</strong>

        <span>${escapeHTML(categoryName)}</span>

        <span>${money(expense.amount)}</span>

        <span>
          ${escapeHTML(expense.paymentMethod || "")}
        </span>

        <small>
          ${escapeHTML(formatDate(expense.date))}
        </small>

        ${
          expense.description
            ? `<p>${escapeHTML(expense.description)}</p>`
            : ""
        }

      </div>
    `;

  }).join("");
}

// =========================================
// ADD DAILY EXPENSE
// =========================================

if (expenseForm) {

  expenseForm.addEventListener("submit", async event => {

    event.preventDefault();

    // Backend expects "name", NOT "expenseName"
    const name =
      $("expenseName")?.value.trim() || "";

    const amount = Number(
      $("expenseAmount")?.value
    );

    const categoryId = expenseCategory?.value || "";

    const paymentMethod =
      $("paymentMethod")?.value || "";

    const date =
      expenseDate?.value || getTodayDate();

    const description =
      $("expenseDescription")?.value.trim() || "";

    if (!name) {
      showExpenseMessage("Enter expense name.", false);
      return;
    }

    if (!Number.isFinite(amount) || amount <= 0) {
      showExpenseMessage("Enter a valid amount.", false);
      return;
    }

    if (!categoryId) {
      showExpenseMessage("Select a category.", false);
      return;
    }

    if (!paymentMethod) {
      showExpenseMessage("Select payment method.", false);
      return;
    }

    const selectedCategory = allCategories.find(
      cat => getCategoryId(cat) === categoryId
    );

    if (!selectedCategory) {
      showExpenseMessage("Invalid category selected.", false);
      return;
    }

    try {

      const expenseData = {
        name,
        amount,
        categoryId,
        paymentMethod,
        date,
        description
      };

      await apiRequest(EXPENSE_API_URL, {
        method: "POST",
        body: JSON.stringify(expenseData)
      });

      expenseForm.reset();

      if (expenseDate) {
        expenseDate.value = getTodayDate();
      }

      showExpenseMessage(
        "Expense added successfully!",
        true
      );

      // Refresh categories because spentAmount changed
      const categoriesLoaded = await loadCategories();

      if (categoriesLoaded) {
        await loadExpenses();
      }

    } catch (error) {

      console.error("Add expense error:", error);

      showExpenseMessage(error.message, false);
    }

  });
}

// =========================================
// INITIALIZE
// =========================================

async function initializeSpendWise() {

  if (!getAuthToken()) {

    showMessage(
      "Please login to access your categories.",
      false
    );

    showExpenseMessage(
      "Please login to add expenses.",
      false
    );

    if (transactionList) {
      transactionList.innerHTML =
        "<p>Please login to view transactions.</p>";
    }

    return;
  }

  const categoriesLoaded = await loadCategories();

  if (categoriesLoaded) {
    await loadExpenses();
  }
}

// =========================================
// DOM READY
// =========================================

if (document.readyState === "loading") {

  document.addEventListener(
    "DOMContentLoaded",
    initializeSpendWise
  );

} else {

  initializeSpendWise();
}


// =================================
// SPENDWISE LOGOUT FUNCTION
// =================================

function logout() {

  const confirmLogout = confirm(
    "Are you sure you want to logout?"
  );

  if (confirmLogout) {

    localStorage.removeItem("token");
    localStorage.removeItem("user");

    window.location.replace("login.html");

  }
}
