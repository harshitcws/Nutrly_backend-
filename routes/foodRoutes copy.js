const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const Food = require('../models/Food');

const UPLOAD_DIR = path.join(__dirname, '../uploads/Foods');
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

/** -------------------------- *  Create a food by  user * ------------------ */
router.post('/', upload.single('photo'), async (req, res) => {
  try {
    const { userId, name, description, Food_Category, ingredients, nutrition, createdAt, amount,expiryDate } = req.body;

    if (!userId || !name || !description || !Food_Category) {
      return res.status(400).json({ message: 'Missing required fields' });
    }

    const parsedIngredients = ingredients ? JSON.parse(ingredients) : [];
    const parsedNutrition = nutrition ? JSON.parse(nutrition) : {};

    const food = new Food({
      userId,
      name,
      description,
      Food_Category,
      photo: req.file ? `/Foods/${req.file.filename}` : null,
      ingredients: parsedIngredients.filter(i => i.name && i.quantity),
      nutrition: {
        calories: parsedNutrition.calories || '',
        protein: parsedNutrition.protein || '',
        carbs: parsedNutrition.carbs || '',
        fat: parsedNutrition.fat || '',
      },
      amount: amount || '',
      expiryDate: expiryDate || '',
      createdAt: createdAt || new Date(),
    });

    await food.save();
    res.status(201).json({ message: 'Food saved successfully', food });
  } catch (err) {
    console.error('Error saving food:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

/** -------------------------- *  Create a food by admin * ------------------ */
router.post('/food', upload.single('photo'), async (req, res) => {
  try {
    const {  name, description, Food_Category, ingredients, nutrition, createdAt, amount,expiryDate } = req.body;
console.log(req.body,'req.bodyreq.bodyreq.body')
    if ( !name || !description || !Food_Category) {
      return res.status(400).json({ message: 'Missing required fields' });
    }

    const parsedIngredients = ingredients ? JSON.parse(ingredients) : [];
    const parsedNutrition = nutrition ? JSON.parse(nutrition) : {};

    const food = new Food({
    
      name,
      description,
      Food_Category,
      photo: req.file ? `/Foods/${req.file.filename}` : null,
      ingredients: parsedIngredients.filter(i => i.name && i.quantity),
      nutrition: {
        calories: parsedNutrition.calories || '',
        protein: parsedNutrition.protein || '',
        carbs: parsedNutrition.carbs || '',
        fat: parsedNutrition.fat || '',
      },
      amount: amount || '',
      expiryDate: expiryDate || '',
      createdAt: createdAt || new Date(),
    });
console.log(food,'foodfoodfoodfood')
    await food.save();
    res.status(201).json({ message: 'Food saved successfully', food });
  } catch (err) {
    console.error('Error saving food:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

/** -------------------------- *  Get all foods * ------------------ */
router.get('/', async (req, res) => {
  try {
    const foods = await Food.find().sort({ createdAt: -1 });
    res.json(foods);
  } catch (err) {
    res.status(500).json({ message: 'Server error /' });
  }
});

/** -------------------------- *  Get all foods created by admin * ------------------ */
router.get('/user', async (req, res) => {
  try {
    const foods = await Food.find({ userId: { $exists: false } }).sort({ createdAt: -1 });
    res.json(foods);
  } catch (err) {
    res.status(500).json({ message: 'Server error /user' });
  }
});

/** -------------- *  Get all foods created by specific user * -------------- */
router.get('/user/:userId', async (req, res) => {
  try {
    const foods = await Food.find({ userId: req.params.userId }).sort({ createdAt: -1 });
    res.json(foods);
  } catch (err) {
    res.status(500).json({ message: 'Server error /userwith id' });
  }
});

/** -------------- *  Get  food created by its id * -------------- */
router.get('/get/:id', async (req, res) => {
  try {
    const food = await Food.findById(req.params.id);

    if (!food) {
      return res.status(404).json({ success: false, message: 'Food not found' });
    }

    res.json({ success: true, food });
  } catch (err) {
    console.error('Fetch by ID error:', err);
    res.status(500).json({ success: false, message: 'Server error /get' });
  }
});

/** ----- * Update food with optional image  by its foodid  * ---- */
router.put('/updatefood/:id', upload.single('photo'), async (req, res) => {
  try {
    const  foodId  =  req.params.id;
    console.log(req.params,'foodIdfoodId')
    const updateData = { ...req.body };
    const foods = await Food.findById(req.params.id);
    if (!foods) {
      return res.status(404).json({ message: 'Food not found' });
    }

    // Handle photo update
    if (req.file) {
      if (foods.photo) {
        const oldPath = path.join(__dirname, '../uploads', path.basename(foods.photo));
        if (fs.existsSync(oldPath)) {
          fs.unlinkSync(oldPath);
        }
      }
      updateData.photo = `/Foods/${req.file.filename}`;
    }

    // Parse JSON fields
    if (updateData.ingredients && typeof updateData.ingredients === 'string') {
      try {
        updateData.ingredients = JSON.parse(updateData.ingredients);
      } catch {
        return res.status(400).json({ message: 'Invalid ingredients format' });
      }
    }

    if (updateData.nutrition && typeof updateData.nutrition === 'string') {
      try {
        updateData.nutrition = JSON.parse(updateData.nutrition);
      } catch {
        return res.status(400).json({ message: 'Invalid nutrition format' });
      }
    }

    const updatedFood = await Food.findByIdAndUpdate(
      foodId,
      { $set: updateData },
      { new: true }
    );

    res.json({ message: 'Food updated successfully', food: updatedFood });

  } catch (err) {
    console.error('Error updating food:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

/** ----- * Update food with optional image created by specific user * ---- */
router.put('/updatefood/:userId/:foodId', upload.single('photo'), async (req, res) => {
  try {
    const { userId, foodId } = req.params;
    const updateData = { ...req.body };

    const food = await Food.findOne({ _id: foodId, userId });
    if (!food) {
      return res.status(404).json({ message: 'Food not found' });
    }

    // Delete old image if new one is uploaded
    if (req.file) {
      if (food.photo) {
        const oldPath = path.join(__dirname, '../uploads', food.photo);
        if (fs.existsSync(oldPath)) {
          fs.unlinkSync(oldPath);
        }
      }
      updateData.photo = `/Foods/${req.file.filename}`;
    }

    // Parse JSON fields
    if (updateData.ingredients) {
      updateData.ingredients = JSON.parse(updateData.ingredients);
    }
    if (updateData.nutrition) {
      updateData.nutrition = JSON.parse(updateData.nutrition);
    }

    const updated = await Food.findByIdAndUpdate(foodId, { $set: updateData }, { new: true });
    res.json({ message: 'Food updated successfully', food: updated });
  } catch (err) {
    console.error('Error updating food:', err);
    res.status(500).json({ message: 'Server error /put' });
  }
});


/** ----- * DELETE food with image created by specific user * ---- */
router.delete('/delete/:userId/:foodId', async (req, res) => {
  try {
    const { userId, foodId } = req.params;
    const food = await Food.findOne({ _id: foodId, userId });

    if (!food) {
      return res.status(404).json({ message: 'Food not found' });
    }

    // Delete photo file if exists
    if (food.photo) {
      const imagePath = path.join(__dirname, '../uploads', food.photo);
      if (fs.existsSync(imagePath)) {
        fs.unlinkSync(imagePath);
      }
    }

    await Food.deleteOne({ _id: foodId, userId });
    res.json({ message: 'Food deleted successfully' });
  } catch (err) {
    console.error('Error deleting food:', err);
    res.status(500).json({ message: 'Server error /delete' });
  }
});


/** ----- * DELETE food with image by its foodid * ---- */
router.delete('/deleteFood/:foodId', async (req, res) => {
  try {
    const {foodId} = req.params;
    const food = await Food.findOne({ _id: foodId});

    if (!food) {
      return res.status(404).json({ message: 'Food not found' });
    }

    // Delete photo file if exists
    if (food.photo) {
      const imagePath = path.join(__dirname, '../uploads', food.photo);
      if (fs.existsSync(imagePath)) {
        fs.unlinkSync(imagePath);
      }
    }

    await Food.deleteOne({ _id: foodId });
    res.json({ message: 'Food deleted successfully' });
  } catch (err) {
    console.error('Error deleting food:', err);
    res.status(500).json({ message: 'Server error /delete' });
  }
});
module.exports = router;
