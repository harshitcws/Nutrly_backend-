const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const Recipe = require('../models/Recipe');

const UPLOAD_DIR = path.join(__dirname, '../uploads/Recipes');
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });

// Multer setup
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    const name = Date.now() + '-' + Math.round(Math.random() * 1e9) + ext;
    cb(null, name);
  }
});
const upload = multer({ storage });

/** -------------------------- *  Create a recipe by  user * ------------------ */
router.post('/Create_by_user', upload.single('photo'), async (req, res) => {
  try {
    const {
      userId, name, description, ingredients,
      nutrition, Serving_Amount, mealType, cookingTime,
      tags, createdAt,instructions
    } = req.body;

    if (!userId || !name || !description || !mealType) {
      return res.status(400).json({ message: 'Missing required fields' });
    }

    const parsedIngredients = ingredients ? JSON.parse(ingredients) : [];
    const parsedinstructions = instructions ? JSON.parse(instructions) : [];

    const parsedNutrition = nutrition ? JSON.parse(nutrition) : {};

    const recipe = new Recipe({
      userId,
      name,
      description,
      ingredients: parsedIngredients,
      instructions:parsedinstructions,
      nutrition: {
        calories: parsedNutrition.calories || '',
        protein: parsedNutrition.protein || '',
        carbs: parsedNutrition.carbs || '',
        fat: parsedNutrition.fat || '',
      },
      Serving_Amount: Serving_Amount || '1',
      photo: req.file ? `/Recipes/${req.file.filename}` : null,
      mealType,
      cookingTime,
      tags,
      createdAt: createdAt || new Date(),
    });

    await recipe.save();
    res.status(201).json({ message: 'Recipe saved successfully', recipe });
  } catch (err) {
    console.error('Error saving recipe:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

/** -------------------------- *  Create a recipe by admin * ------------------ */
router.post('/Create_by_admin', upload.single('photo'), async (req, res) => {
  try {
    const {
       name, description, ingredients,
      nutrition, Serving_Amount, mealType, cookingTime,
      tags, createdAt,instructions
    } = req.body;

    if ( !name || !description || !mealType) {
      return res.status(400).json({ message: 'Missing required fields' });
    }

    const parsedIngredients = ingredients ? JSON.parse(ingredients) : [];
    const parsedinstructions = instructions ? JSON.parse(instructions) : [];

    const parsedNutrition = nutrition ? JSON.parse(nutrition) : {};

    const recipe = new Recipe({
     
      name,
      description,
      ingredients: parsedIngredients,
      instructions:parsedinstructions,
      nutrition: {
        calories: parsedNutrition.calories || '',
        protein: parsedNutrition.protein || '',
        carbs: parsedNutrition.carbs || '',
        fat: parsedNutrition.fat || '',
      },
      Serving_Amount: Serving_Amount || '1',
      photo: req.file ? `/Recipes/${req.file.filename}` : `/Recipes/${name.toLowerCase().replace(/\s+/g, '-')}.jpg`,
      mealType,
      cookingTime,
      tags,
      createdAt: createdAt || new Date(),
    });

    await recipe.save();
    res.status(201).json({ message: 'Recipe saved successfully', recipe });
  } catch (err) {
    console.error('Error saving recipe:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

/** -------------------------- *  Get all recipes * ------------------ */
router.get('/all_recipes', async (req, res) => {
  try {
    const recipes = await Recipe.find().sort({ createdAt: -1 });
    res.json({ success: true, recipes });
  } catch (err) {
    console.error('Fetch error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

/** -------------------------- *  Get all recipes created by admin * ------------------ */
router.get('/admin/all_recipes', async (req, res) => {
  try {
    const recipes = await Recipe.find({ userId: { $exists: false } }).sort({ createdAt: -1 });
    res.json({ success: true, recipes });
  } catch (err) {
    console.error('Fetch error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

/** -------------- *  Get  recipe created by its id * -------------- */
router.get('/get_by_recipe/:id', async (req, res) => {
  try {
    const recipe = await Recipe.findById(req.params.id);

    if (!recipe) {
      return res.status(404).json({ success: false, message: 'Recipe not found' });
    }

    res.json({ success: true, recipe });
  } catch (err) {
    console.error('Fetch by ID error:', err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

/** -------------- *  Get all recipes created by specific user * -------------- */
router.get('/user/:userId', async (req, res) => {
  try {
    const recipes = await Recipe.find({ userId: req.params.userId }).sort({ createdAt: -1 });
    res.json({ success: true, recipes });
  } catch (err) {
    console.error('Fetch by user error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

/** ----- * Update recipe with optional image  by its recipeid  * ---- */
router.put('/update_recipe/:id', upload.single('photo'), async (req, res) => {
  try {
    const recipeId = req.params.id;
    const updateData = { ...req.body };

    console.log(updateData, 'updateDataupdateData');

    const existing = await Recipe.findById(recipeId);
    if (!existing) return res.status(404).json({ message: 'Recipe not found' });

    // ✅ Handle image update and deletion
    if (req.file) {
      // Delete old image if exists
      if (existing.photo) {
        const oldImagePath = path.join(__dirname, '../uploads', existing.photo);
        if (fs.existsSync(oldImagePath)) {
          fs.unlinkSync(oldImagePath); // Use sync to ensure it completes before moving on
        }
      }

      // Set new photo path
      updateData.photo = `/Recipes/${req.file.filename}`;
    }

    // ✅ Parse JSON string fields
    if (typeof updateData.ingredients === 'string') {
      updateData.ingredients = JSON.parse(updateData.ingredients);
    }

    if (typeof updateData.instructions === 'string') {
      updateData.instructions = JSON.parse(updateData.instructions);
    }

    if (typeof updateData.nutrition === 'string') {
      updateData.nutrition = JSON.parse(updateData.nutrition);
    }

    if (typeof updateData.tags === 'string') {
      updateData.tags = JSON.parse(updateData.tags);
    }

    const updated = await Recipe.findByIdAndUpdate(
      recipeId,
      { $set: updateData },
      { new: true }
    );

    res.json({ success: true, message: 'Recipe updated', recipe: updated });
  } catch (err) {
    console.error('Update error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

/** ----- * recipe recipe with image by its recipeid * ---- */
router.delete('/deleteRecipe/:id', async (req, res) => {
  // console.log('Delete request for recipe ID:', req.params.id);
  try {
    const recipe = await Recipe.findById(req.params.id);
    if (!recipe) return res.status(404).json({ message: 'Recipe not found' });

    // Delete image
    if (recipe.photo) {
      const imagePath = path.join(__dirname, '../uploads', recipe.photo.replace('/Recipes/', 'Recipes/'));
      if (fs.existsSync(imagePath)) {
        fs.unlink(imagePath, err => {
          if (err) console.error('Error deleting image:', err);
        });
      }
    }

    await Recipe.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: 'Recipe deleted' });
  } catch (err) {
    console.error('Delete error:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

/** ----- * Delete multiple recipes * ---- */
router.post('/deleteMultiple', async (req, res) => {
  try {
    const { ids } = req.body; // expecting { ids: ["id1", "id2", ...] }

    if (!ids || !Array.isArray(ids)) {
      return res.status(400).json({ success: false, message: 'Invalid request, ids must be an array' });
    }

    // Find recipes to delete
    const recipes = await Recipe.find({ _id: { $in: ids } });

    // Delete images if exist
    recipes.forEach(recipe => {
      if (recipe.photo) {
        const imagePath = path.join(__dirname, '../uploads', recipe.photo.replace('/Recipes/', 'Recipes/'));
        if (fs.existsSync(imagePath)) {
          fs.unlink(imagePath, err => {
            if (err) console.error('Error deleting image:', err);
          });
        }
      }
    });

    // Delete recipes
    await Recipe.deleteMany({ _id: { $in: ids } });

    res.json({ success: true, message: `${recipes.length} recipes deleted` });
  } catch (err) {
    console.error('Delete multiple error:', err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

module.exports = router;
