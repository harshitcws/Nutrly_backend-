const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { default: axios } = require('axios');

const Pantry = require('../models/Pantry');


// Fetch pantry items for a user
// Get Pantry Items by userId
// router.get("/user/:userId", async (req, res) => {
//   try {
//     const { userId } = req.params;

//     // Find pantry for the user
//     const pantry = await Pantry.findOne({ user: userId }).populate("items.food");

//     if (!pantry) {
//       return res.status(404).json({ message: "Pantry not found", pantry: null });
//     }

//     res.json({ pantry });
//   } catch (error) {
//     console.error("Error fetching pantry:", error);
//     res.status(500).json({ message: "Server error" });
//   }
// });
router.get('/user/:userId', async (req, res) => {
  try {
    const Pantries = await Pantry.find({ userId: req.params.userId }).sort({ createdAt: -1 });
    res.json(Pantries);
  } catch (err) {
    res.status(500).json({ message: 'Server error /userwith id' });
  }
});
// Delete multiple pantry items
router.post('/deleteMultiple', async (req, res) => {
  try {
    const { ids } = req.body; // expecting { ids: ["id1", "id2", ...] }

    if (!ids || !Array.isArray(ids)) {
      return res.status(400).json({ success: false, message: 'Invalid request, ids must be an array' });
    }

    // Find pantry items before deleting (optional, in case you need cleanup)
    const pantries = await Pantry.find({ _id: { $in: ids } });

    // Remove photos if stored locally (optional, similar to Food)
    // pantries.forEach(item => {
    //   if (item.photo) {
    //     const imagePath = path.join(__dirname, '../uploads', item.photo.replace('/Pantry/', 'Pantry/'));
    //     if (fs.existsSync(imagePath)) {
    //       fs.unlink(imagePath, err => {
    //         if (err) console.error('Error deleting pantry image:', err);
    //       });
    //     }
    //   }
    // });

    // Delete items
    await Pantry.deleteMany({ _id: { $in: ids } });

    res.json({ success: true, message: `${pantries.length} pantry items deleted` });
  } catch (err) {
    console.error('Delete multiple pantry error:', err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});
// Add an item to the pantry

router.post('/Create_by_user', async (req, res) => {
  try {
    const {
      userId,
      name,
      description,
      Food_Category,
      ingredients,
      nutrition,
      createdAt,
      amount,
      expiryDate,
      photo,
    } = req.body;

    if (!userId || !name || !description || !Food_Category) {
      return res.status(400).json({ message: 'Missing required fields' });
    }

    let pantryItem = await Pantry.findOne({ userId, name, Food_Category });

    if (pantryItem) {
      // ✅ Update amount
      pantryItem.amount = (
        parseFloat(pantryItem.amount || 0) + parseFloat(amount || 0)
      ).toString();

      // ✅ Update nutrition (add values)
      pantryItem.nutrition = {
        calories: (parseFloat(pantryItem.nutrition.calories || 0) + parseFloat(nutrition?.calories || 0)).toString(),
        protein:  (parseFloat(pantryItem.nutrition.protein  || 0) + parseFloat(nutrition?.protein  || 0)).toString(),
        carbs:    (parseFloat(pantryItem.nutrition.carbs    || 0) + parseFloat(nutrition?.carbs    || 0)).toString(),
        fat:      (parseFloat(pantryItem.nutrition.fat      || 0) + parseFloat(nutrition?.fat      || 0)).toString(),
      };

      // ✅ Merge ingredients (update quantity if same name, else push new)
      pantryItem.ingredients = mergeIngredients(pantryItem.ingredients, ingredients);

      pantryItem.expiryDate = expiryDate || pantryItem.expiryDate;
      pantryItem.photo = photo || pantryItem.photo;

      await pantryItem.save();
      return res.status(200).json({ message: 'Pantry item updated', pantryItem });

    } else {
      // ✅ Create new item
      pantryItem = new Pantry({
        userId,
        name,
        description,
        Food_Category,
        photo,
        ingredients: ingredients || [],
        nutrition: nutrition || {},
        amount: amount || '',
        expiryDate: expiryDate || '',
        createdAt: createdAt || new Date(),
      });

      await pantryItem.save();
      return res.status(201).json({ message: 'New pantry item created', pantryItem });
    }
  } catch (err) {
    console.error('Error saving food:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

// helper function inside same file
function mergeIngredients(existingIngredients, newIngredients) {
  const merged = [...existingIngredients];
  (newIngredients || []).forEach(newIng => {
    const found = merged.find(ing => ing.name === newIng.name); // compare by name
    if (found) {
      found.quantity = (
        parseFloat(found.quantity || 0) + parseFloat(newIng.quantity || 0)
      ).toString();
    } else {
      merged.push(newIng);
    }
  });
  return merged;
}


// Remove an item from the pantry
// Remove an item from the pantry
router.delete('/user/:userId/remove/:itemId', async (req, res) => {
  try {
    const { userId, itemId } = req.params;

    // Find and delete item
    const deletedItem = await Pantry.findOneAndDelete({ _id: itemId, userId });

    if (!deletedItem) {
      return res.status(404).json({ message: 'Pantry item not found' });
    }

    res.json({ message: 'Pantry item deleted successfully', deletedItem });

  } catch (err) {
    console.error('Error removing item from pantry:', err);
    res.status(500).json({ message: 'Server error' });
  }
});


// Update the amount of a pantry item
router.patch('/user/:userId/update/:itemId', async (req, res) => {
  try {
    const { amount } = req.body;
    const pantry = await Pantry.findOne({ userId: req.params.userId });
    if (!pantry) return res.status(404).json({ message: 'Pantry not found' });

    const item = pantry.items.find(item => item._id.toString() === req.params.itemId);
    if (!item) return res.status(404).json({ message: 'Item not found' });

    item.amount = amount;
    await pantry.save();

    res.json({ pantry });
  } catch (err) {
    console.error('Error updating pantry item:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

// Clear all pantry items
router.delete('/user/:userId/clear', async (req, res) => {
  try {
    const pantry = await Pantry.findOne({ userId: req.params.userId });
    if (!pantry) return res.status(404).json({ message: 'Pantry not found' });

    pantry.items = [];
    await pantry.save();

    res.json({ pantry });
  } catch (err) {
    console.error('Error clearing pantry:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;