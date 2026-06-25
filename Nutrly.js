
const express  = require('express');
const app = express();

const mongoose = require('mongoose');
const cors     = require('cors');
const dotenv   = require('dotenv');


const foodRoutes = require('./routes/foodRoutes');
const recipeRoutes = require('./routes/recipeRoutes');
const mealRoutes = require('./routes/mealRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');
const pantryRoutes = require('./routes/pantryRoutes');
const authRoutes = require("./routes/authRoutes");
const path = require('path')


dotenv.config();


app.use(cors());
app.use(express.json());
app.use(cors({ origin: '*' }));
app.use(express.static('public'));

app.use('/api/dashboard', dashboardRoutes);
app.use('/uploads', express.static('uploads')); // serve profile images
app.use('/api/foods', foodRoutes);
app.use('/api/recipes', recipeRoutes);
app.use('/api/Meal', mealRoutes)
app.use('/api/users', require('./routes/userRoutes'));
app.use('/api/pantry', pantryRoutes);
app.use("/api/auth", authRoutes);






app.use(express.static(path.join(__dirname, "dist")));

// catch-all route (sabse last me rakho!)
// app.get("/*", (req, res) => {
//   res.sendFile(path.join(__dirname, "dist", "index.html"));
// });

mongoose.connect(process.env.MONGO_URI, {
  useNewUrlParser:    true,
  useUnifiedTopology: true
})
.then(() => console.log('✅ MongoDB connected'))
.catch(err => console.error('❌ MongoDB connection error:', err));


const PORT = process.env.PORT || 7000;
app.listen(PORT, () => console.log(`🚀 Server running on http://localhost:${PORT}`));
