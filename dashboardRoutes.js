
const express = require("express");
const router = express.Router();

const dashboardController =
  require("../controllers/dashboardController");

const protect = require("../middleware/authMiddleware");

router.get(
  "/",
  protect,
  dashboardController.getDashboard
);

// Monthly Dashboard
router.get(
  "/monthly",
  protect,
  dashboardController.getMonthlyDashboard
);

module.exports = router;
