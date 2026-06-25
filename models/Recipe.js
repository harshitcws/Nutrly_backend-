const mongoose = require('mongoose');

const recipeSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  name: { type: String, required: true },
  description: { type: String, required: true },
  mealType: { type: String, required: true }, // e.g. Breakfast, Lunch
  cookingTime: { type: String }, // e.g. "30 minutes"
  tags: [{ type: String }], // e.g. ["vegan", "low-fat"]
  // recipeCategory: { type: String }, // Optional category
  photo: { type: String },
  ingredients: [
    {
      id: String,
      name: String,
      quantity: String
    }
  ],
  instructions: [
    {
      id: String,
      text: String
    }
  ],
  nutrition: {
    calories: String,
    protein: String,
    carbs: String,
    fat: String,
  },
  Serving_Amount:{ type: String},
  createdAt: { type: Date, default: Date.now },
}, { timestamps: true });

module.exports = mongoose.model('Recipe', recipeSchema);
