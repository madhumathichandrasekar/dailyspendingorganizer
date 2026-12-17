
const mongoose = require("mongoose");
const Expense = require("../models/Expense");
const Category = require("../models/Category");

// 1. ADD EXPENSE
exports.addExpense = async (req, res) => {
  try {
    const expenseName = req.body.expenseName || req.body.name;
    const amount = req.body.amount;
    const categoryId = req.body.categoryId || req.body.category;
    const { paymentMethod, date, description } = req.body;

    // VALIDATION
    if (
      !expenseName ||
      amount === undefined ||
      !categoryId ||
      !paymentMethod
    ) {
      return res.status(400).json({
        message: "Expense name, amount, category and payment method are required"
      });
    }

    if (typeof expenseName !== "string" || !expenseName.trim()) {
      return res.status(400).json({
        message: "Valid expense name is required"
      });
    }

    if (!mongoose.Types.ObjectId.isValid(categoryId)) {
      return res.status(400).json({
        message: "Invalid category ID"
      });
    }

    if (!Number.isFinite(Number(amount)) || Number(amount) <= 0) {
      return res.status(400).json({
        message: "Amount must be greater than 0"
      });
    }

    const allowedMethods = [
      "Cash",
      "UPI",
      "Card",
      "Bank Transfer"
    ];

    if (!allowedMethods.includes(paymentMethod)) {
      return res.status(400).json({
        message: "Invalid payment method"
      });
    }

    // CHECK CATEGORY
    const category = await Category.findOne({
      _id: categoryId,
      userId: req.userId
    });

    if (!category) {
      return res.status(404).json({
        message: "Category not found"
      });
    }

    // CREATE EXPENSE
    const expense = await Expense.create({
      expenseName: expenseName.trim(),
      amount: Number(amount),
      categoryId,
      paymentMethod,
      date: date || new Date(),
      description: description || "",
      userId: req.userId
    });

    // UPDATE CATEGORY SPENT AMOUNT
    category.spentAmount =
      (category.spentAmount || 0) + Number(amount);

    await category.save();

    return res.status(201).json({
      message: "Expense added successfully",
      expense,
      categorySpent: category.spentAmount,
      remainingAmount: category.remainingAmount
    });

  } catch (error) {
    console.error("Add Expense Error:", error);

    return res.status(500).json({
      message: "Failed to add expense",
      error: error.message
    });
  }
};


// 2. GET ALL EXPENSES
exports.getAllExpenses = async (req, res) => {
  try {
    const expenses = await Expense.find({
      userId: req.userId
    })
      .populate("categoryId", "categoryName")
      .sort({ date: -1 });

    return res.status(200).json({
      message: "Expenses fetched successfully",
      count: expenses.length,
      expenses
    });

  } catch (error) {
    return res.status(500).json({
      error: error.message
    });
  }
};


// 3. GET EXPENSE BY ID
exports.getExpenseById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        message: "Invalid expense ID"
      });
    }

    const expense = await Expense.findOne({
      _id: id,
      userId: req.userId
    }).populate("categoryId", "categoryName");

    if (!expense) {
      return res.status(404).json({
        message: "Expense not found"
      });
    }

    return res.status(200).json({
      message: "Expense fetched successfully",
      expense
    });

  } catch (error) {
    return res.status(500).json({
      error: error.message
    });
  }
};


// 4. GET EXPENSES BY CATEGORY
exports.getExpensesByCategory = async (req, res) => {
  try {
    const { categoryId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(categoryId)) {
      return res.status(400).json({
        message: "Invalid category ID"
      });
    }

    const category = await Category.findOne({
      _id: categoryId,
      userId: req.userId
    });

    if (!category) {
      return res.status(404).json({
        message: "Category not found"
      });
    }

    const expenses = await Expense.find({
      categoryId,
      userId: req.userId
    })
      .populate("categoryId", "categoryName")
      .sort({ date: -1 });

    return res.status(200).json({
      message: "Category expenses fetched successfully",
      categoryName: category.categoryName,
      count: expenses.length,
      expenses
    });

  } catch (error) {
    return res.status(500).json({
      error: error.message
    });
  }
};


// 5. UPDATE EXPENSE
exports.updateExpense = async (req, res) => {
  try {
    const { id } = req.params;

    const expenseName =
      req.body.expenseName ?? req.body.name;

    const amount = req.body.amount;

    const categoryId =
      req.body.categoryId ?? req.body.category;

    const { paymentMethod, date, description } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        message: "Invalid expense ID"
      });
    }

    const expense = await Expense.findOne({
      _id: id,
      userId: req.userId
    });

    if (!expense) {
      return res.status(404).json({
        message: "Expense not found"
      });
    }

    if (
      expenseName !== undefined &&
      (typeof expenseName !== "string" || !expenseName.trim())
    ) {
      return res.status(400).json({
        message: "Valid expense name is required"
      });
    }

    if (
      amount !== undefined &&
      (!Number.isFinite(Number(amount)) || Number(amount) <= 0)
    ) {
      return res.status(400).json({
        message: "Amount must be greater than 0"
      });
    }

    const allowedMethods = [
      "Cash",
      "UPI",
      "Card",
      "Bank Transfer"
    ];

    if (
      paymentMethod !== undefined &&
      !allowedMethods.includes(paymentMethod)
    ) {
      return res.status(400).json({
        message: "Invalid payment method"
      });
    }

    let oldCategory = await Category.findOne({
      _id: expense.categoryId,
      userId: req.userId
    });

    let newCategory = oldCategory;

    if (categoryId !== undefined) {
      if (!mongoose.Types.ObjectId.isValid(categoryId)) {
        return res.status(400).json({
          message: "Invalid category ID"
        });
      }

      newCategory = await Category.findOne({
        _id: categoryId,
        userId: req.userId
      });

      if (!newCategory) {
        return res.status(404).json({
          message: "Category not found"
        });
      }
    }

    const oldAmount = expense.amount;
    const newAmount =
      amount !== undefined ? Number(amount) : oldAmount;

    // UPDATE CATEGORY BUDGET
    if (
      oldCategory &&
      newCategory &&
      oldCategory._id.toString() !== newCategory._id.toString()
    ) {
      oldCategory.spentAmount = Math.max(
        0,
        (oldCategory.spentAmount || 0) - oldAmount
      );

      newCategory.spentAmount =
        (newCategory.spentAmount || 0) + newAmount;

      await oldCategory.save();
      await newCategory.save();

    } else if (newCategory) {
      newCategory.spentAmount = Math.max(
        0,
        (newCategory.spentAmount || 0) - oldAmount + newAmount
      );

      await newCategory.save();
    }

    // UPDATE EXPENSE FIELDS
    if (expenseName !== undefined) {
      expense.expenseName = expenseName.trim();
    }

    if (amount !== undefined) {
      expense.amount = newAmount;
    }

    if (categoryId !== undefined) {
      expense.categoryId = categoryId;
    }

    if (paymentMethod !== undefined) {
      expense.paymentMethod = paymentMethod;
    }

    if (date !== undefined) {
      expense.date = date;
    }

    if (description !== undefined) {
      expense.description = description;
    }

    await expense.save();

    const updatedExpense = await Expense.findById(expense._id)
      .populate("categoryId", "categoryName");

    return res.status(200).json({
      message: "Expense updated successfully",
      expense: updatedExpense
    });

  } catch (error) {
    return res.status(500).json({
      error: error.message
    });
  }
};


// 6. MONTHLY EXPENSE REPORT
exports.getMonthlyExpenseReport = async (req, res) => {
  try {
    const month = Number(req.query.month);
    const year = Number(req.query.year);

    if (
      !Number.isInteger(month) ||
      month < 1 ||
      month > 12 ||
      !Number.isInteger(year) ||
      year < 2000 ||
      year > 2100
    ) {
      return res.status(400).json({
        message: "Please provide a valid month and year"
      });
    }

    const startDate = new Date(Date.UTC(year, month - 1, 1));
    const endDate = new Date(Date.UTC(year, month, 1));

    const report = await Expense.aggregate([
      {
        $match: {
          userId: new mongoose.Types.ObjectId(req.userId),
          date: {
            $gte: startDate,
            $lt: endDate
          }
        }
      },
      {
        $group: {
          _id: null,
          totalExpense: { $sum: "$amount" },
          totalTransactions: { $sum: 1 }
        }
      },
      {
        $project: {
          _id: 0,
          totalExpense: 1,
          totalTransactions: 1
        }
      }
    ]);

    const result = report[0] || {
      totalExpense: 0,
      totalTransactions: 0
    };

    return res.status(200).json({
      message: "Monthly expense report fetched successfully",
      month,
      year,
      report: result
    });

  } catch (error) {
    return res.status(500).json({
      error: error.message
    });
  }
};


// 7. CATEGORY-WISE EXPENSE REPORT
exports.getCategoryWiseReport = async (req, res) => {
  try {
    const report = await Expense.aggregate([
      {
        $match: {
          userId: new mongoose.Types.ObjectId(req.userId)
        }
      },
      {
        $group: {
          _id: "$categoryId",
          totalSpent: { $sum: "$amount" },
          totalTransactions: { $sum: 1 }
        }
      },
      {
        $lookup: {
          from: "categories",
          localField: "_id",
          foreignField: "_id",
          as: "category"
        }
      },
      {
        $unwind: "$category"
      },
      {
        $match: {
          "category.userId": new mongoose.Types.ObjectId(req.userId)
        }
      },
      {
        $project: {
          _id: 0,
          categoryId: "$_id",
          categoryName: "$category.categoryName",
          totalSpent: 1,
          totalTransactions: 1
        }
      },
      {
        $sort: {
          totalSpent: -1
        }
      }
    ]);

    return res.status(200).json({
      message: "Category-wise report fetched successfully",
      report
    });

  } catch (error) {
    return res.status(500).json({
      error: error.message
    });
  }
};


// 8. DELETE EXPENSE
exports.deleteExpense = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        message: "Invalid expense ID"
      });
    }

    const expense = await Expense.findOne({
      _id: id,
      userId: req.userId
    });

    if (!expense) {
      return res.status(404).json({
        message: "Expense not found"
      });
    }

    const category = await Category.findOne({
      _id: expense.categoryId,
      userId: req.userId
    });

    if (category) {
      category.spentAmount = Math.max(
        0,
        (category.spentAmount || 0) - expense.amount
      );

      await category.save();
    }

    await Expense.deleteOne({
      _id: expense._id
    });

    return res.status(200).json({
      message: "Expense deleted successfully"
    });

  } catch (error) {
    return res.status(500).json({
      error: error.message
    });
  }
};
