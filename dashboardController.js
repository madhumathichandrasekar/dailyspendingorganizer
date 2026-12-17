
const mongoose = require("mongoose");
const Expense = require("../models/Expense");
const Category = require("../models/Category");

// ======================================
// 1. GET OVERALL DASHBOARD
// ======================================

exports.getDashboard = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.userId)) {
      return res.status(401).json({
        message: "Invalid user ID"
      });
    }

    const userId = new mongoose.Types.ObjectId(req.userId);

    // Category Statistics
    const categoryStats = await Category.aggregate([
      {
        $match: { userId }
      },
      {
        $group: {
          _id: null,
          totalCategories: { $sum: 1 },
          totalBudget: {
            $sum: { $ifNull: ["$allocatedAmount", 0] }
          },
          totalSpent: {
            $sum: { $ifNull: ["$spentAmount", 0] }
          }
        }
      }
    ]);

    // Expense Statistics
    const expenseStats = await Expense.aggregate([
      {
        $match: { userId }
      },
      {
        $group: {
          _id: null,
          totalExpenses: { $sum: 1 },
          totalExpenseAmount: { $sum: "$amount" }
        }
      }
    ]);

    const categories = categoryStats[0] || {
      totalCategories: 0,
      totalBudget: 0,
      totalSpent: 0
    };

    const expenses = expenseStats[0] || {
      totalExpenses: 0,
      totalExpenseAmount: 0
    };

    return res.status(200).json({
      success: true,
      message: "Dashboard data fetched successfully",

      dashboard: {
        totalExpenses: expenses.totalExpenses,
        totalExpenseAmount: expenses.totalExpenseAmount,
        totalCategories: categories.totalCategories,
        totalBudget: categories.totalBudget,
        totalSpent: categories.totalSpent,
        remainingBudget:
          categories.totalBudget - categories.totalSpent
      }
    });

  } catch (error) {
    console.error("Dashboard Error:", error);

    return res.status(500).json({
      success: false,
      error: error.message
    });
  }
};

// ======================================
// 2. GET MONTHLY DASHBOARD
// ======================================

exports.getMonthlyDashboard = async (req, res) => {
  try {
    const { month, year } = req.query;

    const monthNumber = Number(month);
    const yearNumber = Number(year);

    if (
      !Number.isInteger(monthNumber) ||
      monthNumber < 1 ||
      monthNumber > 12 ||
      !Number.isInteger(yearNumber) ||
      yearNumber < 2000 ||
      yearNumber > 2100
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide valid month and year"
      });
    }

    if (!mongoose.Types.ObjectId.isValid(req.userId)) {
      return res.status(401).json({
        message: "Invalid user ID"
      });
    }

    const userId = new mongoose.Types.ObjectId(req.userId);

    const startDate = new Date(
      Date.UTC(yearNumber, monthNumber - 1, 1)
    );

    const endDate = new Date(
      Date.UTC(yearNumber, monthNumber, 1)
    );

    // Monthly Expense Summary
    const monthlyStats = await Expense.aggregate([
      {
        $match: {
          userId,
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
      }
    ]);

    const monthly = monthlyStats[0] || {
      totalExpense: 0,
      totalTransactions: 0
    };

    // Category-wise Monthly Report
    const categoryReport = await Expense.aggregate([
      {
        $match: {
          userId,
          date: {
            $gte: startDate,
            $lt: endDate
          }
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
          from: Category.collection.name,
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
          "category.userId": userId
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

    // Payment Method-wise Report
    const paymentReport = await Expense.aggregate([
      {
        $match: {
          userId,
          date: {
            $gte: startDate,
            $lt: endDate
          }
        }
      },
      {
        $group: {
          _id: "$paymentMethod",
          totalSpent: { $sum: "$amount" },
          transactions: { $sum: 1 }
        }
      },
      {
        $sort: {
          totalSpent: -1
        }
      }
    ]);

    return res.status(200).json({
      success: true,
      message: "Monthly dashboard fetched successfully",

      month: monthNumber,
      year: yearNumber,

      monthlySummary: {
        totalExpense: monthly.totalExpense,
        totalTransactions: monthly.totalTransactions
      },

      categoryReport,
      paymentReport
    });

  } catch (error) {
    console.error("Monthly Dashboard Error:", error);

    return res.status(500).json({
      success: false,
      error: error.message
    });
  }
};