

// // const express = require('express');
// // const router = express.Router();
// // const Recipe = require('../models/Recipe');
// // const moment = require('moment');

// // const calculateCalories = (dailyCalories, numMeals) => {
// //   let mealNames;
// //   let percentages;

// //   switch (numMeals) {
   
   
// //     case 4:
// //       mealNames = ["Breakfast", "Lunch", "Dinner", "Snacks"];
// //       percentages = [30, 30, 25, 15];
// //       break;
   
// //     default:
// //       return null;
// //   }

// //   const totalPercentage = percentages.reduce((sum, p) => sum + p, 0);
// //   if (totalPercentage !== 100) return null;

// //   return percentages.map((percentage, index) => ({
// //     name: mealNames[index],
// //     calories: Math.round((percentage / 100) * dailyCalories),
// //   }));
// // };
// // const getDateRange = (dateParam) => {
// //   const today = moment();

// //   if (dateParam === 'week') {
// //     return Array.from({ length: 7 }, (_, i) =>
// //       today.clone().startOf('week').add(i, 'days').format('YYYY-MM-DD')
// //     );
// //   }

// //   if (dateParam === 'month') {
// //     const daysInMonth = today.daysInMonth();
// //     return Array.from({ length: daysInMonth }, (_, i) =>
// //       today.clone().startOf('month').add(i, 'days').format('YYYY-MM-DD')
// //     );
// //   }

// //   if (dateParam === 'today') {
// //     return [today.format('YYYY-MM-DD')];
// //   }

// //   if (moment(dateParam, moment.ISO_8601, true).isValid()) {
// //     return [moment(dateParam).format('YYYY-MM-DD')];
// //   }

// //   return [today.format('YYYY-MM-DD')];
// // };


// // router.post('/MealGenrator', async (req, res) => {
// //   try {
// //     const { dailyCalories, numMeals = 4, alergies = [], date } = req.body;
// //     console.log(req.body,'req.bodyreq.body')
// //     const mealCalories = calculateCalories(dailyCalories, numMeals);

// //     if (!mealCalories) return res.status(400).json({ error: 'Invalid number of meals or calorie distribution' });

// //     const dates = getDateRange(date);
// //     const usedRecipeIds = new Set();

// //     const fullPlan = [];

// //     for (const currentDate of dates) {
// //       const dayMeals = [];

// //       for (const meal of mealCalories) {
// //         const regexAllergies = alergies.map(a => new RegExp(a, 'i'));

// //         const recipes = await Recipe.aggregate([
// //           {
// //             $match: {
// //               userId: { $exists: false },
// //               mealType: { $in: [meal.name, 'Other'] },
// //               'ingredients.name': { $not: { $elemMatch: { $in: regexAllergies } } },
// //               allergens: { $not: { $in: alergies } }
// //             }
// //           },
// //           {
// //             $addFields: {
// //               totalCalories: {
// //                 $convert: {
// //                   input: "$nutrition.calories",
// //                   to: "double",
// //                   onError: 0,
// //                   onNull: 0
// //                 }
// //               }
// //             }
// //           },
// //           {
// //             $match: {
// //               totalCalories: { $lte: meal.calories }
// //             }
// //           },
// //           {
// //             $sample: { size: 10 } // try more and filter manually for total calorie limit
// //           }
// //         ]);

// //         const selectedRecipes = [];
// //         let accumulatedCalories = 0;

// //         for (const recipe of recipes) {
// //           const cal = parseFloat(recipe.nutrition?.calories || '0');
// //           if (
// //             selectedRecipes.length < 3 &&
// //             accumulatedCalories + cal <= meal.calories &&
// //             !usedRecipeIds.has(recipe._id.toString())
// //           ) {
           
// //             selectedRecipes.push(recipe);
// //             usedRecipeIds.add(recipe._id.toString());
// //             accumulatedCalories += cal;
// //           }
// //         }

// //         dayMeals.push({
// //           meal: meal.name,
// //           calories: meal.calories,
// //           recipes: selectedRecipes
// //         });
// //       }

// //       fullPlan.push({
// //         date: currentDate,
// //         meals: dayMeals
// //       });
// //     }

// //     return res.json({ plan: fullPlan });

// //   } catch (error) {
// //     console.error('Meal Generator Error:', error);
// //     return res.status(500).json({ error: error.message });
// //   }
// // });

// // module.exports = router;
// const express = require('express');
// const router = express.Router();
// const Recipe = require('../models/Recipe');
// const User = require('../models/User');
// const Pantry = require('../models/Pantry');
// const moment = require('moment');

// const calculateCalories = (dailyCalories, numMeals) => {
//   let mealNames;
//   let percentages;

//   switch (numMeals) {
//     case 4:
//       mealNames = ["Breakfast", "Lunch", "Dinner", "Snacks"];
//       percentages = [30, 30, 25, 15];
//       break;
//     default:
//       return null;
//   }

//   const totalPercentage = percentages.reduce((sum, p) => sum + p, 0);
//   if (totalPercentage !== 100) return null;

//   return percentages.map((percentage, index) => ({
//     name: mealNames[index],
//     calories: Math.round((percentage / 100) * dailyCalories),
//   }));
// };

// const getDateRange = (dateParam) => {
//   const today = moment();

//   if (dateParam === 'week') {
//     return Array.from({ length: 7 }, (_, i) =>
//       today.clone().startOf('week').add(i, 'days').format('YYYY-MM-DD')
//     );
//   }

//   if (dateParam === 'month') {
//     const daysInMonth = today.daysInMonth();
//     return Array.from({ length: daysInMonth }, (_, i) =>
//       today.clone().startOf('month').add(i, 'days').format('YYYY-MM-DD')
//     );
//   }

//   if (dateParam === 'today') {
//     return [today.format('YYYY-MM-DD')];
//   }

//   if (moment(dateParam, moment.ISO_8601, true).isValid()) {
//     return [moment(dateParam).format('YYYY-MM-DD')];
//   }

//   return [today.format('YYYY-MM-DD')];
// };


// router.post('/MealGenerator', async (req, res) => {
//   try {
//     const { userId, dailyCalories, numMeals = 4, date } = req.body;
// console.log(req.body,'req.bodyreq.body')
//     // 1. Get user
//     const user = await User.findById(userId);
//     if (!user) return res.status(404).json({ error: "User not found" });

//     const allergies = user.allergies || [];
//     const dietType = user.dietType || null;

//     // 2. Get pantry items for user
//     const pantryItems = await Pantry.find({ userId });
//     let pantryMap = {};
//     pantryItems.forEach(item => {
//       pantryMap[item.name.toLowerCase()] = Number(item.amount) || 0;
//     });

//     // 3. Calories distribution
//     const mealCalories = calculateCalories(dailyCalories, numMeals);
//     if (!mealCalories) return res.status(400).json({ error: 'Invalid number of meals or calorie distribution' });

//     const dates = getDateRange(date);
//     const usedRecipeIds = new Set();
//     const fullPlan = [];

//     for (const currentDate of dates) {
//       const dayMeals = [];

//       for (const meal of mealCalories) {
//         const regexAllergies = allergies.map(a => new RegExp(a, 'i'));

//         // 4. Fetch recipes filtered by diet type + allergies
//         const recipes = await Recipe.aggregate([
//           {
//             $match: {
//               userId: { $exists: false }, // public recipes only
//               mealType: { $in: [meal.name, 'Other'] },
//               tags: dietType ? dietType : { $exists: true }, // must match user dietType
//               'ingredients.name': { $not: { $elemMatch: { $in: regexAllergies } } }
//             }
//           },
//           {
//             $addFields: {
//               totalCalories: {
//                 $convert: {
//                   input: "$nutrition.calories",
//                   to: "double",
//                   onError: 0,
//                   onNull: 0
//                 }
//               }
//             }
//           },
//           {
//             $match: {
//               totalCalories: { $lte: meal.calories }
//             }
//           },
//           { $sample: { size: 10 } }
//         ]);

//         const selectedRecipes = [];
//         let accumulatedCalories = 0;

//         for (const recipe of recipes) {
//           // check pantry availability
//           let canCook = true;
//           for (const ing of recipe.ingredients) {
//             const available = pantryMap[ing.name.toLowerCase()] || 0;
//             const needed = Number(ing.quantity) || 0;

//             if (needed > available) {
//               canCook = false;
//               break;
//             }
//           }

//           if (!canCook) continue;

//           const cal = parseFloat(recipe.nutrition?.calories || '0');
//           if (
//             selectedRecipes.length < 3 &&
//             accumulatedCalories + cal <= meal.calories &&
//             !usedRecipeIds.has(recipe._id.toString())
//           ) {
//             selectedRecipes.push(recipe);
//             usedRecipeIds.add(recipe._id.toString());
//             accumulatedCalories += cal;

//             // 5. Reduce pantry after using ingredients
//             for (const ing of recipe.ingredients) {
//               const needed = Number(ing.quantity) || 0;
//               const name = ing.name.toLowerCase();
//               if (pantryMap[name] !== undefined) {
//                 pantryMap[name] = Math.max(0, pantryMap[name] - needed);
//               }
//             }
//           }
//         }

//         dayMeals.push({
//           meal: meal.name,
//           calories: meal.calories,
//           recipes: selectedRecipes
//         });
//       }

//       fullPlan.push({
//         date: currentDate,
//         meals: dayMeals
//       });
//     }

//     return res.json({ plan: fullPlan, remainingPantry: pantryMap });

//   } catch (error) {
//     console.error('Meal Generator Error:', error);
//     return res.status(500).json({ error: error.message });
//   }
// });

// module.exports = router;
const express = require('express');
const router = express.Router();
const Recipe = require('../models/Recipe');
const User = require('../models/User');
const Pantry = require('../models/Pantry');
const moment = require('moment');

const calculateCalories = (dailyCalories, numMeals) => {
  let mealNames;
  let percentages;

  switch (numMeals) {
    case 4:
      mealNames = ["Breakfast", "Lunch", "Dinner", "Snacks"];
      percentages = [30, 30, 25, 15];
      break;
    default:
      return null;
  }

  const totalPercentage = percentages.reduce((sum, p) => sum + p, 0);
  if (totalPercentage !== 100) return null;

  return percentages.map((percentage, index) => ({
    name: mealNames[index],
    calories: Math.round((percentage / 100) * dailyCalories),
  }));
};

const getDateRange = (dateParam) => {
  const today = moment();

  if (dateParam === 'week') {
    return Array.from({ length: 7 }, (_, i) =>
      today.clone().startOf('week').add(i, 'days').format('YYYY-MM-DD')
    );
  }

  if (dateParam === 'month') {
    const daysInMonth = today.daysInMonth();
    return Array.from({ length: daysInMonth }, (_, i) =>
      today.clone().startOf('month').add(i, 'days').format('YYYY-MM-DD')
    );
  }

  if (dateParam === 'today') {
    return [today.format('YYYY-MM-DD')];
  }

  if (moment(dateParam, moment.ISO_8601, true).isValid()) {
    return [moment(dateParam).format('YYYY-MM-DD')];
  }

  return [today.format('YYYY-MM-DD')];
};

router.post('/MealGenerator', async (req, res) => {
  try {
    const { userId, dailyCalories, numMeals = 4, date } = req.body;
    console.log(req.body, 'req.body');

    // 1. Get user
    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ error: "User not found" });

    const allergies = user.allergies || [];
    const dietType = user.dietType || null;

    // 2. Get pantry items for user
    const pantryItems = await Pantry.find({ userId });
    let pantryMap = {};
    pantryItems.forEach(item => {
      pantryMap[item.name.toLowerCase()] = {
        amount: Number(item.amount) || 0,
        calories: Number(item.calories) || 0,
        protein: Number(item.protein) || 0,
        fat: Number(item.fat) || 0,
        carb: Number(item.carb) || 0
      };
    });

    // 3. Calories distribution
    const mealCalories = calculateCalories(dailyCalories, numMeals);
    if (!mealCalories) return res.status(400).json({ error: 'Invalid number of meals or calorie distribution' });

    const dates = getDateRange(date);
    const usedRecipeIds = new Set();
    const fullPlan = [];

    for (const currentDate of dates) {
      const dayMeals = [];

      for (const meal of mealCalories) {
        const regexAllergies = allergies.map(a => new RegExp(a, 'i'));

        // 4. Fetch recipes filtered by diet type + allergies
        const recipes = await Recipe.aggregate([
          {
            $match: {
              userId: { $exists: false }, // public recipes only
              mealType: { $in: [meal.name, 'Other'] },
              // tags: dietType ? dietType : { $exists: true }, 
              'ingredients.name': { $not: { $elemMatch: { $in: regexAllergies } } }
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
          const updatedIngredients = [];
          let canCook = true;

          for (const ing of recipe.ingredients) {
            const name = ing.name.toLowerCase();
            const needed = Number(ing.quantity) || 0;
            const pantryItem = pantryMap[name];

            if (!pantryItem || pantryItem.amount < needed) {
              updatedIngredients.push({
                ...ing,
                note: "This item is not in pantry"
              });
              canCook = false; // optional: still include but mark missing
            } else {
              updatedIngredients.push({ ...ing });
            }
          }

          const cal = parseFloat(recipe.nutrition?.calories || '0');
          if (
            selectedRecipes.length < 3 &&
            accumulatedCalories + cal <= meal.calories &&
            !usedRecipeIds.has(recipe._id.toString())
          ) {
            selectedRecipes.push({
              ...recipe._doc,
              ingredients: updatedIngredients
            });
            usedRecipeIds.add(recipe._id.toString());
            accumulatedCalories += cal;

            // Reduce pantry for ingredients that exist
            for (const ing of recipe.ingredients) {
              const name = ing.name.toLowerCase();
              const needed = Number(ing.quantity) || 0;

              if (pantryMap[name] && pantryMap[name].amount >= needed) {
                pantryMap[name].amount -= needed;
                pantryMap[name].calories -= ing.calories || 0;
                pantryMap[name].protein -= ing.protein || 0;
                pantryMap[name].fat -= ing.fat || 0;
                pantryMap[name].carb -= ing.carb || 0;
              }
            }
          }
        }

        dayMeals.push({
          meal: meal.name,
          calories: meal.calories,
          recipes: selectedRecipes
        });
      }

      fullPlan.push({
        date: currentDate,
        meals: dayMeals
      });
    }

    return res.json({ plan: fullPlan, remainingPantry: pantryMap });

  } catch (error) {
    console.error('Meal Generator Error:', error);
    return res.status(500).json({ error: error.message });
  }
});

module.exports = router;
