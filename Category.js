
const mongoose = require("mongoose");

const CategorySchema = new mongoose.Schema(
  {
    // User who owns this category
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },

    // Category Name
    categoryName: {
      type: String,
      required: [true, "Category name is required"],
      trim: true
    },

    // Allocated Budget
    allocatedAmount: {
      type: Number,
      required: true,
      default: 0,
      min: [0, "Allocated amount cannot be negative"]
    },

    // Total Spent Amount
    spentAmount: {
      type: Number,
      default: 0,
      min: [0, "Spent amount cannot be negative"]
    },

    // Description
    description: {
      type: String,
      default: "",
      trim: true
    }
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true
    },
    toObject: {
      virtuals: true
    }
  }
);

// Remaining Budget
CategorySchema.virtual("remainingAmount").get(function () {
  return this.allocatedAmount - this.spentAmount;
});

// Category ID
CategorySchema.virtual("id").get(function () {
  return this._id.toString();
});

// Prevent duplicate category names for the same user
CategorySchema.index(
  { userId: 1, categoryName: 1 },
  { unique: true }
);

module.exports = mongoose.model("Category", CategorySchema);