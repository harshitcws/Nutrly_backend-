
const mongoose = require('mongoose');
const bcrypt   = require('bcryptjs');

const userSchema = new mongoose.Schema({
  name:             String,
  email:            { type: String, unique: true, required: true },
  phone:            { type: String, unique: true },
  countryCode:      String,
  acceptedTerms:    Boolean,
  password:         { type: String, required: true },
  height:           String,
  weight:           String,
  gender:           String,
  age:              String,
  bodyType:         String,
  allergies:        [String],
  ActivityType:     String,
  dietType:         String,
  goalType:         String,
  targetWeight:     String,
  calories:         String,
  carbs:            String,
  fat:              String,
  protein:          String,
  sodiumLimit:      String,
  cholesterolLimit: String,
  fiber:            String,
  limitSodium:      Boolean,
  limitCholesterol: Boolean,
  profileImage:     String
}, { timestamps: true });

userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

module.exports = mongoose.model('User', userSchema);
