
const express = require('express');
const router = express.Router();
const Recipe = require('../models/Recipe');
const moment = require('moment');

/**
 * 🔹 Calorie split across meals
 */
const calculateCalories = (dailyCalories, numMeals) => {
  let mealNames, percentages;

  switch (numMeals) {
    case 4:
      mealNames = ["Breakfast", "Lunch", "Dinner", "Snacks"];
      percentages = [30, 30, 25, 15];
      break;
    default:
      return null;
  }

  const total = percentages.reduce((sum, p) => sum + p, 0);
  if (total !== 100) return null;

  return percentages.map((p, i) => ({
    name: mealNames[i],
    calories: Math.round((p / 100) * dailyCalories),
  }));
};

/**
 * 🔹 Get full month dates from a moment()
 */
const getMonthDatesFrom = (startMoment) => {
  const daysInMonth = startMoment.daysInMonth();
  return Array.from({ length: daysInMonth }, (_, i) =>
    startMoment.clone().startOf('month').add(i, 'days').format('YYYY-MM-DD')
  );
};

/**
 * 🔹 Generate meal plan for a set of dates
 */
const generatePlan = async (dates, mealCalories, alergies) => {
  const usedRecipeIds = new Set();
  const fullPlan = [];

  for (const currentDate of dates) {
    const dayMeals = [];

    for (const meal of mealCalories) {
      const regexAllergies = alergies.map(a => new RegExp(a, 'i'));

      const recipes = await Recipe.aggregate([
        {
          $match: {
            userId: { $exists: false },
            mealType: { $in: [meal.name, 'Other'] },
            'ingredients.name': { $not: { $elemMatch: { $in: regexAllergies } } },
            allergens: { $not: { $in: alergies } },
          }
        },
        {
          $addFields: {
            totalCalories: {
              $convert: {
                input: "$nutrition.calories",
                to: "double",
                onError: 0,
                onNull: 0
              }
            }
          }
        },
        { $match: { totalCalories: { $lte: meal.calories } } },
        { $sample: { size: 10 } }
      ]);

      const selectedRecipes = [];
      let accumulatedCalories = 0;

      for (const recipe of recipes) {
        const cal = parseFloat(recipe.nutrition?.calories || '0');
        if (
          selectedRecipes.length < 3 &&
          accumulatedCalories + cal <= meal.calories &&
          !usedRecipeIds.has(recipe._id.toString())
        ) {
          selectedRecipes.push(recipe);
          usedRecipeIds.add(recipe._id.toString());
          accumulatedCalories += cal;
        }
      }

      dayMeals.push({
        meal: meal.name,
        calories: meal.calories,
        recipes: selectedRecipes,
      });
    }

    fullPlan.push({ date: currentDate, meals: dayMeals });
  }

  return fullPlan;
};

/**
 * 📌 API 1: One month from today
 */
router.post('/MealGenrator', async (req, res) => {
  try {
    const { dailyCalories, numMeals = 4, alergies = [], dietType } = req.body;

    const mealCalories = calculateCalories(dailyCalories, numMeals);
    if (!mealCalories) {
      return res.status(400).json({ error: 'Invalid number of meals or calorie distribution' });
    }

    const today = moment();
    const dates = getMonthDatesFrom(today);

    const fullPlan = await generatePlan(dates, mealCalories, alergies);
    return res.json({ plan: fullPlan });

  } catch (error) {
    console.error('Meal Generator Error:', error);
    return res.status(500).json({ error: error.message });
  }
});

/**
 * 📌 API 2: One month from ANY given date
 */
router.post('/monthly/:startDate', async (req, res) => {
  try {
    const { dailyCalories, numMeals = 4, alergies = [], dietType } = req.body;
    const { startDate } = req.params;

    if (!moment(startDate, 'YYYY-MM-DD', true).isValid()) {
      return res.status(400).json({ error: 'Invalid startDate format. Use YYYY-MM-DD' });
    }

    const mealCalories = calculateCalories(dailyCalories, numMeals);
    if (!mealCalories) {
      return res.status(400).json({ error: 'Invalid number of meals or calorie distribution' });
    }

    const startMoment = moment(startDate);
    const dates = getMonthDatesFrom(startMoment);

    const fullPlan = await generatePlan(dates, mealCalories, alergies);
    return res.json({ plan: fullPlan });

  } catch (error) {
    console.error('Meal Generator Error:', error);
    return res.status(500).json({ error: error.message });
  }
});

module.exports = router;
