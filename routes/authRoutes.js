const express = require("express");
const appleSignin = require("apple-signin-auth");
const User = require("../models/User"); // mongoose model
const { OAuth2Client } = require("google-auth-library");
const path       = require('path');
const fs         = require('fs');
const router = express.Router();
const client = new OAuth2Client(
    "790605273542-ho72nrtp2sr08iue7cfl3kv2uhjfnq5l.apps.googleusercontent.com"
  );
router.post("/apple", async (req, res) => {
  const { identityToken, userId, email, fullName } = req.body;
  console.log(req.body, "apple login body");

  try {
    // ✅ Verify token with Apple
    const decodedToken = await appleSignin.verifyIdToken(identityToken, {
      audience: "Nutrly---com.cloudwebsolutions.Nutrly", // 👈 bundle ID / service ID
      ignoreExpiration: false,
    });

    // ✅ Extract full name
    let name = "";
    if (fullName?.givenName || fullName?.familyName) {
      name = `${fullName.givenName || ""} ${fullName.familyName || ""}`.trim();
    }

    // ✅ Check if user already exists by email
    const existingUser = await User.findOne({ email: email || decodedToken.email });

    if (existingUser) {
      return res.status(200).json({
        success: false,
        message: "User already exists",
        user: {
          id: existingUser._id,
          email: existingUser.email,
          name: existingUser.name,
        },
      });
    }

    // ✅ If not exist, you can either create or just send back token data
    return res.status(200).json({
      success: true,
      message: "User does not exist. Proceed with signup flow.",
      data: {
        userId: userId || decodedToken.sub,
        email: email || decodedToken.email || null,
        fullName: name || null,
      },
    });

  } catch (error) {
    console.error("Apple login error:", error);
    res.status(401).json({
      success: false,
      message: "Invalid Apple token",
      error: error.message,
    });
  }
});

  
router.post("/google", async (req, res) => {
    const { fullName, email, photo, idToken } = req.body;
  console.log(req.body, "google login body");
    try {
      // 1️⃣ Verify token
      const ticket = await client.verifyIdToken({
        idToken,
        audience: "790605273542-ho72nrtp2sr08iue7cfl3kv2uhjfnq5l.apps.googleusercontent.com",
      });
  
      const payload = ticket.getPayload();
      if (!payload || payload.email !== email) {
        return res.status(401).json({ success: false, message: "Invalid token" });
      }
  
      // 2️⃣ Check if user exists
      const existingUser = await User.findOne({ email });
      if (existingUser) {
        return res.status(200).json({
          success: false,
          message: "User already exists",
          user: { email: existingUser.email, id: existingUser._id },
        });
      }
  
      // 3️⃣ Download photo and save locally
      const photoResponse = await fetch(photo);
      const buffer = await photoResponse.arrayBuffer();
      const fileName = `${Date.now()}_${email.replace(/[@.]/g, "_")}.jpg`;
      const filePath = path.join(__dirname, "../uploads", fileName);
  
      fs.writeFileSync(filePath, Buffer.from(buffer));
  
      // 4️⃣ Respond back to frontend
      res.status(200).json({
        success: true,
        message: "User does not exist. Proceed with signup flow.",
        data: {
          fullName: fullName,
          email,
          profileImage: `/uploads/${fileName}`, // path to save in DB later
        },
      });
  
    } catch (error) {
      console.error("Google login error:", error);
      res.status(401).json({ success: false, message: "Invalid Google token", error: error.message });
    }
  });
module.exports = router;
