
const Category = require("../models/Category");
const Expense = require("../models/Expense");

// CHECK AUTHENTICATION
const checkUser = (req, res) => {
  if (!req.userId) {
    res.status(401).json({
      success: false,
      message: "Authentication token is missing"
    });
    return false;
  }
  return true;
};

// GET ALL CATEGORIES
exports.getAllCategories = async (req, res) => {
  try {
    if (!checkUser(req, res)) return;

    const userId = req.userId;

    const categories = await Category.find({ userId })
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      categories
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// ADD CATEGORY
exports.addCategory = async (req, res) => {
  try {
    if (!checkUser(req, res)) return;

    const userId = req.userId;

    const {
      categoryName,
      allocatedAmount = 0,
      description = ""
    } = req.body;

    if (!categoryName || !categoryName.trim()) {
      return res.status(400).json({
        success: false,
        message: "Category name is required"
      });
    }

    const amount = Number(allocatedAmount);

    if (!Number.isFinite(amount) || amount < 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid allocated amount"
      });
    }

    const newCategory = new Category({
      userId,
      categoryName: categoryName.trim(),
      allocatedAmount: amount,
      spentAmount: 0,
      description: description.trim()
    });

    const savedCategory = await newCategory.save();

    return res.status(201).json({
      success: true,
      message: "Category added successfully",
      category: savedCategory
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Category already exists"
      });
    }

    return res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// DELETE CATEGORY
exports.deleteCategory = async (req, res) => {
  try {
    if (!checkUser(req, res)) return;

    const userId = req.userId;

    const category = await Category.findOne({
      _id: req.params.id,
      userId
    });

    if (!category) {
      return res.status(404).json({
        success: false,
        message: "Category not found"
      });
    }

    const existingExpenses = await Expense.findOne({
      categoryId: category._id,
      userId
    });

    if (existingExpenses) {
      return res.status(400).json({
        success: false,
        message: "Cannot delete category with existing expenses"
      });
    }

    await Category.findByIdAndDelete(category._id);

    return res.status(200).json({
      success: true,
      message: "Category deleted successfully"
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// BUDGET SUMMARY
exports.getBudgetSummary = async (req, res) => {
  try {
    if (!checkUser(req, res)) return;

    const userId = req.userId;

    const categories = await Category.find({ userId })
      .sort({ createdAt: -1 });

    const summary = categories.map(cat => ({
      ...cat.toJSON(),
      spentAmount: cat.spentAmount || 0,
      remainingAmount:
        cat.allocatedAmount - (cat.spentAmount || 0)
    }));

    return res.status(200).json({
      success: true,
      summary
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message
    });
  }
};
