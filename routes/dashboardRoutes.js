// const express = require('express');
// const router  = express.Router();

// const User    = require('../models/User');
// const Recipe  = require('../models/Recipe');
// const Food    = require('../models/Food'); // assuming groceries = food

// router.get('/summary', async (req, res) => {
//   try {
//     const [totalUsers, totalRecipes, totalGroceries, recentRecipe] = await Promise.all([
//       User.countDocuments(),
//       Recipe.countDocuments(),
//       Food.countDocuments(),
//       Recipe.findOne().sort({ createdAt: -1 }) // latest recipe added
//     ]);

//     res.json({
//       success: true,
//       totalUsers,
//       totalRecipes,
//       totalGroceries,
//       recentActivity: recentRecipe ? recentRecipe.createdAt : null
//     });
//   } catch (err) {
//     console.error('❌ Dashboard summary error:', err);
//     res.status(500).json({ success: false, message: 'Server error' });
//   }
// });

// module.exports = router;
const express = require('express');
const router = express.Router();
const User = require('../models/User');
const Recipe = require('../models/Recipe');
const Food = require('../models/Food');

router.get('/summary', async (req, res) => {
  try {
    const [totalUsers, totalRecipes, totalGroceries] = await Promise.all([
      User.countDocuments(),
      Recipe.countDocuments(),
      Food.countDocuments(),
    ]);

    // Get latest 3 activities from each collection
    const [latestUsers, latestRecipes, latestFoods] = await Promise.all([
      User.find().sort({ createdAt: -1 }).limit(1),
      Recipe.find().sort({ createdAt: -1 }).limit(1),
      Food.find().sort({ updatedAt: -1 }).limit(1),
    ]);

    // Combine and sort all activities by timestamp
    const activities = [
      ...latestUsers.map(user => ({
        type: 'user',
        title: 'New user registered',
        description: `${user.name || 'Unnamed user'} joined.`,
        time: user.createdAt,
      })),
      ...latestRecipes.map(recipe => ({
        type: 'recipe',
        title: 'New recipe added',
        description: `${recipe.name} recipe was added.`,
        time: recipe.createdAt,
      })),
      ...latestFoods.map(food => ({
        type: 'grocery',
        title: 'Grocery updated',
        description: `${food.name} was updated.`,
        time: food.updatedAt,
      })),
    ];

    // Sort all by time descending
    const recentActivity = activities.sort((a, b) => new Date(b.time) - new Date(a.time));

    res.json({
      success: true,
      totalUsers,
      totalRecipes,
      totalGroceries,
      recentActivity,
    });
  } catch (err) {
    console.error('❌ Dashboard summary error:', err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

module.exports = router;
