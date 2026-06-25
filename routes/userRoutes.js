
const express    = require('express');
const bcrypt     = require('bcryptjs');
const nodemailer = require('nodemailer');
const multer     = require('multer');
const path       = require('path');
const fs         = require('fs');
const User       = require('../models/User');
const Food = require('../models/Food');
const Recipe = require('../models/Recipe');
const Pantry = require('../models/Pantry');

const router = express.Router();

// In‑memory OTP stores (swap to Redis/DB in prod)
const loginOtps    = {};
const passwordOtps = {};

// ─── Multer setup ──────────────────────────────────────────────────────────────
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, path.join(__dirname, '../uploads')),
  filename:    (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `${Date.now()}-${file.fieldname}${ext}`);
  }
});
const upload = multer({ storage });
const UPLOAD_DIR = path.join(__dirname, '../uploads');
// make sure it exists
if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}
// ─── Email transporter ─────────────────────────────────────────────────────────
const transporter = nodemailer.createTransport({
  host:   'smtp.gmail.com',
  port:   587,
  secure: false,
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  }
});


router.get('/allUsers', async (req, res) => {
  try {
    const users = await User.find({}, '-password'); // exclude password field
    res.status(200).json({ success: true, data: users });
  } catch (err) {
    console.error('❌ Error fetching users:', err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});
// ─── Signup ────────────────────────────────────────────────────────────────────
router.post('/signup', async (req, res) => {
  try {
    const { email, phone, password } = req.body;
    if (!email || !phone || !password) {
      return res.status(400).json({ success:false, message:'Email, phone & password required' });
    }
    if (await User.findOne({ $or:[{email},{phone}] })) {
      return res.status(409).json({ success:false, message:'User already exists' });
    }
    const newUser   = new User(req.body);
    const savedUser = await newUser.save();
    const u         = savedUser.toObject();
    delete u.password;
    res.status(201).json({ success:true, data:u });
  } catch (err) {
    console.error('❌ Signup error:', err);
    res.status(500).json({ success:false, message:'Server error' });
  }
});
router.post('/signup_with_pro', upload.single('profileImage'), async (req, res) => {
  try {
    const { email, phone, password, name } = req.body;
console.log(req.body,'req.body')
    if (!email || !phone || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email, phone, and password are required',
      });
    }

    // Check if user already exists
    const existingUser = await User.findOne({ $or: [{ email }, { phone }] });
    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: 'User already exists',
      });
    }

    // Set up user data
    const newUser = new User({
      ...req.body,
      profileImage: req.file ? `/uploads/${req.file.filename}` : '',
    });

    const savedUser = await newUser.save();
    const userWithoutPassword = savedUser.toObject();
    delete userWithoutPassword.password;

    res.status(201).json({
      success: true,
      message: 'User registered successfully',
      data: userWithoutPassword,
    });
  } catch (err) {
    console.error('❌ Signup error:', err);
    res.status(500).json({
      success: false,
      message: 'Server error',
    });
  }
});

// ─── Update Profile (w/ image replace & old deletion) ─────────────────────────
router.put(
  '/update-profile/:id',
  upload.single('profileImage'),
  async (req, res) => {
    try {
      const userId = req.params.id;
      const updateData = { ...req.body };

      // Normalize allergies
      if (req.body.allergies) {
        if (Array.isArray(req.body.allergies)) {
          updateData.allergies = req.body.allergies;
        } else if (typeof req.body.allergies === 'string') {
          try {
            const parsed = JSON.parse(req.body.allergies);
            updateData.allergies = Array.isArray(parsed) ? parsed : [parsed];
          } catch {
            updateData.allergies = req.body.allergies.split(',').map(a => a.trim());
          }
        }
      }

      const existing = await User.findById(userId);
      if (!existing) {
        return res.status(404).json({ success: false, message: 'User not found' });
      }

      // delete old image if new one arrives
      if (req.file) {
        if (existing.profileImage) {
          const oldName = path.basename(existing.profileImage);
          const oldPath = path.join(UPLOAD_DIR, oldName);

          if (fs.existsSync(oldPath)) {
            fs.unlink(oldPath, err => {
              if (err) console.error('Error deleting old profile image:', err);
            });
          }
        }

        updateData.profileImage = `/uploads/${req.file.filename}`;
      }

      console.log('→ update-profile payload:', updateData);
      const updatedUser = await User.findByIdAndUpdate(
        userId,
        { $set: updateData },
        { new: true }
      ).select('-password');

      console.log('← update-profile result:', updatedUser);
      res.json({ success: true, message: 'Profile updated', user: updatedUser });
    } catch (err) {
      console.error('❌ Update profile error:', err);
      res.status(500).json({ success: false, message: 'Server error' });
    }
  }
);

// ─── Get user by ID (no password) ──────────────────────────────────────────────
router.get('/user/:id', async (req, res) => {
  try {
    const userId = req.params.id;

    // Find user and exclude password field
    const user = await User.findById(userId).select('-password');
    if (!user) {
      return res
        .status(404)
        .json({ success: false, message: 'User not found' });
    }

    res.json({ success: true, data: user });
  } catch (err) {
    console.error('❌ Get user error:', err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});
// ─── check (user exist or not ) ──────────────────────────────────────────────────────────


router.post('/check', async (req, res) => {
  try {
    const { email, phone } = req.body;

    if (!email && !phone) {
      return res
        .status(400)
        .json({ success: false, message: 'Email or phone required' });
    }

    const existsEmail = email
      ? Boolean(await User.findOne({ email }))
      : false;
    const existsPhone = phone
      ? Boolean(await User.findOne({ phone }))
      : false;

    return res.json({ success: true, existsEmail, existsPhone });
  } catch (err) {
    console.error('❌ Check user error:', err);
    return res.status(500).json({ success: false, message: 'Server error' });
  }
});
// ─── Login (send OTP) ──────────────────────────────────────────────────────────
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email||!password) {
      return res.status(400).json({ success:false, message:'Email & password required' });
    }
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({ success:false, message:'Account not found' });
    }
    if (!await bcrypt.compare(password, user.password)) {
      return res.status(401).json({ success:false, message:'Invalid password' });
    }

    const otp = Math.floor(1000+Math.random()*9000).toString();
    loginOtps[email] = otp;
    await transporter.sendMail({
      from:    process.env.EMAIL_USER,
      to:      email,
      subject: 'Your OTP Code',
      text:    `Your OTP code is: ${otp}`
    });
    console.log(`📧 OTP sent to ${email}: ${otp}`);
    res.json({ success:true, message:'OTP sent to email' });
  } catch (err) {
    console.error('❌ Login error:', err);
    res.status(500).json({ success:false, message:'Server error' });
  }
});

// ─── Login without otp──────────────────────────────────────────────────────────
router.post('/login_Direct', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email||!password) {
      return res.status(400).json({ success:false, message:'Email & password required' });
    }
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({ success:false, message:'Account not found' });
    }
    if (!await bcrypt.compare(password, user.password)) {
      return res.status(401).json({ success:false, message:'Invalid password' });
    }

   
    
    res.json({ success:true, message:'Login successful', user });
  } catch (err) {
    console.error('❌ Login error:', err);
    res.status(500).json({ success:false, message:'Server error' });
  }
});
// ─── Verify Email OTP ─────────────────────────────────────────────────────────
router.post('/verify-email-otp', async (req, res) => {
  const { email, otp } = req.body;
  if (!email||!otp) {
    return res.status(400).json({ success:false, message:'Email & OTP required' });
  }
  if (loginOtps[email] !== otp) {
    return res.status(401).json({ success:false, message:'Invalid OTP' });
  }
  delete loginOtps[email];
  const user = await User.findOne({ email }).select('-password');
  if (!user) {
    return res.status(404).json({ success:false, message:'User not found' });
  }
  res.json({ success:true, message:'Login successful', user });
});

// ─── Forgot Password (verify email) ───────────────────────────────────────────
router.post('/forgot-password', async (req, res) => {
  const { email } = req.body;
  if (!email) {
    return res.status(400).json({ success:false, message:'Email required' });
  }
  if (!await User.findOne({ email })) {
    return res.status(404).json({ success:false, message:'Email not registered' });
  }
  res.json({ success:true, message:'Email verified' });
});

// ─── Send OTP to Change Password ───────────────────────────────────────────────
router.post('/change-password', async (req, res) => {
  const { email, newPassword, oldPassword } = req.body;
  if (!email||!newPassword) {
    return res.status(400).json({ success:false, message:'Email & newPassword required' });
  }
  const user = await User.findOne({ email });
  if (!user) {
    return res.status(404).json({ success:false, message:'User not found' });
  }

  if (oldPassword) {
    if (!await bcrypt.compare(oldPassword, user.password)) {
      return res.status(401).json({ success:false, message:'Old password incorrect' });
    }
  }

  const otp = Math.floor(1000+Math.random()*9000).toString();
  passwordOtps[email] = { otp, newPassword };
  await transporter.sendMail({
    from:    process.env.EMAIL_USER,
    to:      email,
    subject: 'Your OTP for password change',
    text:    `Use this code to change your password: ${otp}`
  });
  console.log(`🔐 Password‑change OTP for ${email}: ${otp}`);
  res.json({ success:true, message:'OTP sent to email' });
});

// ─── Verify Reset OTP & Update Password ────────────────────────────────────────
router.post('/verify-otp-and-update-password', async (req, res) => {
  const { email, otp } = req.body;
  if (!email||!otp) {
    return res.status(400).json({ success:false, message:'Email & OTP required' });
  }
  const stored = passwordOtps[email];
  if (!stored || stored.otp !== otp) {
    return res.status(401).json({ success:false, message:'Invalid OTP' });
  }

  const user = await User.findOne({ email });
  if (!user) {
    return res.status(404).json({ success:false, message:'User not found' });
  }

  user.password = stored.newPassword; // pre‑save hook hashes it
  await user.save();
  delete passwordOtps[email];

  const u = user.toObject();
  delete u.password;
  res.json({ success:true, message:'Password updated', user:u });
});

// ─── Resend OTP for Password Reset ────────────────────────────────────────────
router.post('/resend-otp', async (req, res) => {
  const { email } = req.body;
  if (!email) {
    return res.status(400).json({ success:false, message:'Email required' });
  }
  const user = await User.findOne({ email });
  if (!user) {
    return res.status(404).json({ success:false, message:'User not found' });
  }
  const existing = passwordOtps[email];
  if (!existing?.newPassword) {
    return res.status(400).json({ success:false, message:'No password to verify. Restart process.' });
  }

  const otp = Math.floor(1000+Math.random()*9000).toString();
  passwordOtps[email] = { otp, newPassword: existing.newPassword };
  await transporter.sendMail({
    from:    process.env.EMAIL_USER,
    to:      email,
    subject: 'Your OTP for password reset',
    text:    `Your new OTP code is: ${otp}`
  });
  console.log(`🔁 Resent OTP for ${email}: ${otp}`);
  res.json({ success:true, message:'OTP resent to email' });
});
// ─── Delete User & Clean up ───────────────────────────────────────────────
router.delete('/delete/:id', async (req, res) => {
  try {
    const userId = req.params.id;

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    // Delete profile image if exists
    if (user.profileImage) {
      const oldName = path.basename(user.profileImage);
      const oldPath = path.join(UPLOAD_DIR, oldName);

      if (fs.existsSync(oldPath)) {
        fs.unlink(oldPath, err => {
          if (err) console.error('⚠️ Error deleting profile image:', err);
        });
      }
    }
    // ✅ Delete related Food, Recipe, Pantry
    await Food.deleteMany({ userId });
    await Recipe.deleteMany({ userId });
    await Pantry.deleteMany({ userId });
    // ✅ Delete user
    await User.findByIdAndDelete(userId);



    res.json({ success: true, message: 'User and related data deleted' });
  } catch (err) {
    console.error('❌ Delete user error:', err);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

module.exports = router;
