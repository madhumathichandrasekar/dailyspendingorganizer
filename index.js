
require("dotenv").config();

const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");

const app = express();

// MIDDLEWARE
app.use(express.json());

app.use(cors({
  origin: [
    "http://localhost:5500",
    "http://127.0.0.1:5500",
    "https://8081-your-actual-environment.premiumproject.examly.io"
  ],
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
  allowedHeaders: ["Content-Type", "Authorization"]
}));

// IMPORT ROUTES
const categoryRoutes = require("./routes/categoryRoutes");
const expenseRoutes = require("./routes/expenseRoutes");
const authRoutes = require("./routes/authRoutes");
const dashboardRoutes = require("./routes/dashboardRoutes");

// HOMEPAGE
app.get("/", (req, res) => {
  res.status(200).json({
    message: "Daily Spending Organizer API is Running!"
  });
});

// API ROUTES
app.use("/api/auth", authRoutes);

app.use("/api/categories", categoryRoutes);

app.use("/api/expenses", expenseRoutes);

app.use("/api/dashboard", dashboardRoutes);

// 404 HANDLER
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "Route not found",
    requestedUrl: req.originalUrl
  });
});

// MONGODB CONNECTION
mongoose.connect(
  process.env.MONGODB_URI ||
  "mongodb://127.0.0.1:27017/project"
)
.then(() => {
  console.log("MongoDB Connected Successfully");
})
.catch((error) => {
  console.error("MongoDB Connection Error:", error);
});

// EXPORT APP
module.exports = app;

// START SERVER
if (require.main === module) {
  const PORT = process.env.PORT || 8080;

  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
}