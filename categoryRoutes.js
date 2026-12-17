
const express = require('express');
const router = express.Router();

const categoryController = require('../controllers/categoryController');
const authMiddleware = require('../middleware/authMiddleware');

// GET ALL CATEGORIES
router.get('/', authMiddleware, categoryController.getAllCategories);

// ADD CATEGORY
router.post('/', authMiddleware, categoryController.addCategory);

// BUDGET SUMMARY
router.get('/summary', authMiddleware, categoryController.getBudgetSummary);

// DELETE CATEGORY
router.delete('/:id', authMiddleware, categoryController.deleteCategory);

module.exports = router;
