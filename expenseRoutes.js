
const express = require("express");
const router = express.Router();

const expenseController = require("../controllers/expenseController");
const protect = require("../middleware/authMiddleware");

// Add Expense
router.post("/", protect, expenseController.addExpense);

// Get All Expenses
router.get("/", protect, expenseController.getAllExpenses);

// Monthly Report
router.get(
  "/report/monthly",
  protect,
  expenseController.getMonthlyExpenseReport
);

// Category-wise Report
router.get(
  "/report/category",
  protect,
  expenseController.getCategoryWiseReport
);

// Get Expenses By Category
router.get(
  "/category/:categoryId",
  protect,
  expenseController.getExpensesByCategory
);

// Get Expense By ID
router.get("/:id", protect, expenseController.getExpenseById);

// Update Expense
router.put("/:id", protect, expenseController.updateExpense);

// Delete Expense
router.delete("/:id", protect, expenseController.deleteExpense);

module.exports = router;
