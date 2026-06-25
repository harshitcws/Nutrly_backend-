const mongoose = require('mongoose');

const foodSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', },
    name: { type: String, required: true },
    description: { type: String, required: true },
    Food_Category: { type: String },
    photo: { type: String },
    ingredients: [
      {
        id: String,
        name: String,
        quantity: String
      }
    ],
    nutrition: {
      calories: String,
      protein: String,
      carbs: String,
      fat: String,
    },
    amount:String,
    expiryDate:String,
    createdAt: { type: Date, default: Date.now },
  }, { timestamps: true });
  
  module.exports = mongoose.model('Food', foodSchema);