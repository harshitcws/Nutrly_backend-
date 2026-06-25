const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const Food = require('../models/Food');
const { default: axios } = require('axios');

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

/** -------------------------- *  Create a food by  user via scaner * ------------------ */

// --- helper function to merge string quantities ---
function mergeQuantities(oldQ, newQ) {
  if (!oldQ && !newQ) return "";

  const extract = (q) => {
    if (!q) return { num: 0, unit: "" };
    const num = parseFloat(q.replace(/[^0-9.\-]/g, "")) || 0; // numeric part
    const unit = q.replace(/[0-9.\-]/g, "").trim();           // unit part
    return { num, unit };
  };

  const oldVal = extract(oldQ);
  const newVal = extract(newQ);

  // sum numbers
  const total = oldVal.num + newVal.num;
  // prefer old unit if available
  const unit = oldVal.unit || newVal.unit;

  return `${total} ${unit}`.trim();
}

router.post('/by_scaner', async (req, res) => {
  try {
    const { userId, name, description, Food_Category, ingredients, nutrition, createdAt, amount, expiryDate, photoUrl } = req.body;

    if (!userId || !name || !description || !Food_Category) {
      return res.status(400).json({ message: 'Missing required fields' });
    }

    // check if food already exists with same userId, name, description
    let existingFood = await Food.findOne({ userId, name, description });

    let savedPhotoPath = null;
    if (photoUrl) {
      const uploadDir = path.join(__dirname, "../uploads/Foods");
      if (!fs.existsSync(uploadDir)) {
        fs.mkdirSync(uploadDir, { recursive: true });
      }

      const fileName = `food_${Date.now()}.jpg`;
      const filePath = path.join(uploadDir, fileName);

      const response = await axios({
        url: photoUrl,
        method: "GET",
        responseType: "stream",
      });

      const writer = fs.createWriteStream(filePath);
      response.data.pipe(writer);

      await new Promise((resolve, reject) => {
        writer.on("finish", resolve);
        writer.on("error", reject);
      });

      savedPhotoPath = `/Foods/${fileName}`;
    }

    if (existingFood) {
      // --- merge amount (numeric only) ---
      existingFood.amount =
        (parseFloat(existingFood.amount) || 0) +
        (parseFloat(amount) || 0);

      // --- merge ingredients ---
      if (ingredients && ingredients.length > 0) {
        ingredients.forEach((newIng) => {
          const idx = existingFood.ingredients.findIndex(
            (ing) => ing.name === newIng.name
          );
          if (idx > -1) {
            // ✅ merge string quantities
            existingFood.ingredients[idx].quantity = mergeQuantities(
              existingFood.ingredients[idx].quantity,
              newIng.quantity
            );
          } else {
            existingFood.ingredients.push(newIng);
          }
        });
      }

      // --- merge nutrition ---
      if (nutrition && Object.keys(nutrition).length > 0) {
        Object.keys(nutrition).forEach((key) => {
          existingFood.nutrition[key] =
            (parseFloat(existingFood.nutrition[key]) || 0) +
            (parseFloat(nutrition[key]) || 0);
        });
      }

      // expiry date → always latest
      existingFood.expiryDate = expiryDate || existingFood.expiryDate;

      // createdAt → always today
      existingFood.createdAt = new Date();

      // photo update (optional)
      if (savedPhotoPath) {
        existingFood.photo = savedPhotoPath;
      }

      await existingFood.save();
      return res
        .status(200)
        .json({ message: "Food updated successfully", food: existingFood });
    } else {
      // --- create new food ---
      const food = new Food({
        userId,
        name,
        description,
        Food_Category,
        photo: savedPhotoPath,
        ingredients: ingredients || [],
        nutrition: nutrition || {},
        amount: amount || "",
        expiryDate: expiryDate || "",
        createdAt: new Date(),
      });

      await food.save();
      return res
        .status(201)
        .json({ message: "Food saved successfully", food });
    }
  } catch (err) {
    console.error("Error saving food:", err);
    res.status(500).json({ message: "Server error" });
  }
});

router.post('/deletecollectionfood', async (req, res) => {
  try {
    const { ids, userid } = req.body; // expecting { ids: ["id1", "id2"], userid: "xyz" }

    if (!ids || !Array.isArray(ids) || !userid) {
      return res.status(400).json({ success: false, message: 'Invalid request, ids must be an array and userid required' });
    }

    // Find foods for this user with matching ids
    const foods = await Food.find({ _id: { $in: ids }, userId: userid });

    if (!foods || foods.length === 0) {
      return res.json({ success: false, message: 'No matching foods found for this user' });
    }

    // Delete images if exist
    foods.forEach(food => {
      if (food.photo) {
        const imagePath = path.join(__dirname, '../uploads', food.photo.replace('/Foods/', 'Foods/'));
        if (fs.existsSync(imagePath)) {
          fs.unlink(imagePath, err => {
            if (err) console.error('Error deleting image:', err);
          });
        }
      }
    });

    // Delete foods only for this user
    await Food.deleteMany({ _id: { $in: ids }, userId: userid });

    res.json({ success: true, message: `${foods.length} foods deleted` });
  } catch (err) {
    console.error('Delete multiple error:', err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

/** -------------------------- *  Create a food by  user * ------------------ */
router.post('/Create_by_user', upload.single('photo'), async (req, res) => {
  try {
    const { userId, name, description, Food_Category, ingredients, nutrition, createdAt, amount,expiryDate } = req.body;

    if (!userId || !name || !description || !Food_Category) {
      return res.status(400).json({ message: 'Missing required fields' });
    }
console.log(req.body,'req.bodyreq.body')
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
router.post('/Create_by_admin', upload.single('photo'), async (req, res) => {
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
      photo: req.file ? `/Foods/${req.file.filename}` : `/Foods/${name.toLowerCase().replace(/\s+/g, '-')}.jpg`,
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
router.get('/all_food', async (req, res) => {
  try {
    const foods = await Food.find().sort({ createdAt: -1 });
    res.json(foods);
  } catch (err) {
    res.status(500).json({ message: 'Server error /' });
  }
});

/** -------------------------- *  Get all foods created by admin * ------------------ */
router.get('/admin/all_food', async (req, res) => {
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
router.get('/get_by_food/:id', async (req, res) => {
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
router.put('/update_user_food/:userId/:foodId', upload.single('photo'), async (req, res) => {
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

router.post('/deleteMultiple', async (req, res) => {
  try {
    const { ids } = req.body; // expecting { ids: ["id1", "id2", ...] }

    if (!ids || !Array.isArray(ids)) {
      return res.status(400).json({ success: false, message: 'Invalid request, ids must be an array' });
    }

    // Find recipes to delete
    const foods = await Food.find({ _id: { $in: ids } });

    // Delete images if exist
    foods.forEach(food => {
      if (food.photo) {
        const imagePath = path.join(__dirname, '../uploads', food.photo.replace('/Foods/', 'Foods/'));
        if (fs.existsSync(imagePath)) {
          fs.unlink(imagePath, err => {
            if (err) console.error('Error deleting image:', err);
          });
        }
      }
    });

    // Delete foods
    await Food.deleteMany({ _id: { $in: ids } });

    res.json({ success: true, message: `${foods.length} foods deleted` });
  } catch (err) {
    console.error('Delete multiple error:', err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});


module.exports = router;
