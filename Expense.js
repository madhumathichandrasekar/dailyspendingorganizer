
const mongoose = require("mongoose");

const ExpenseSchema = new mongoose.Schema(
  {
    expenseName: {
      type: String,
      required: true,
      trim: true
    },

    amount: {
      type: Number,
      required: true,
      min: 0.01
    },

    categoryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
      required: true
    },

    paymentMethod: {
      type: String,
      enum: ["Cash", "UPI", "Card", "Bank Transfer"],
      required: true
    },

    date: {
      type: Date,
      default: Date.now
    },

    description: {
      type: String,
      default: ""
    },

    // User ownership
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    }
  },
  {
    timestamps: true
  }
);

ExpenseSchema.virtual("id").get(function () {
  return this._id.toHexString();
});

ExpenseSchema.set("toJSON", {
  virtuals: true
});

module.exports = mongoose.model("Expense", ExpenseSchema);
