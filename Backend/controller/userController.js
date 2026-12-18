import bcrypt from "bcrypt";
import User from "../model/usermodel.js";
import { generateToken } from "../utils/jwt.js";

export const register = async (req, res) => {
  try {
    console.log("🔥 REGISTER CONTROLLER HIT");
    console.log("🔥 REQUEST BODY:", req.body);

    const {
      first_name,
      last_name,
      gender,
      phone,
      email,
      address,
      password,
    } = req.body;

    console.log("🔥 Extracted data:", {
      first_name,
      last_name,
      phone,
      email,
      passwordExists: !!password,
    });

    if (!first_name || !last_name || !phone || !email || !password) {
      console.log("❌ Missing required fields");

      return res.status(400).json({
        success: false,
        message: "Missing Details",
      });
    }

    console.log("🔍 Checking existing user...");

    const existingUser = await User.findOne({
      $or: [{ email }, { phone }],
    });

    console.log("🔍 Existing user:", existingUser);

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "User already exists",
      });
    }

    console.log("🔐 Hashing password...");

    const hashpassword = await bcrypt.hash(password, 10);

    console.log("💾 Creating user...");

    const user = await User.create({
      first_name,
      last_name,
      gender,
      phone,
      email,
      address,
      password: hashpassword,
    });

    console.log("✅ USER CREATED:", user._id);

    return res.status(201).json({
      success: true,
      message: "User registered successfully",
      user: {
        id: user._id,
        first_name: user.first_name,
        last_name: user.last_name,
        email: user.email,
        phone: user.phone,
      },
    });
  } catch (error) {
    console.error("❌ REGISTER ERROR:", error);

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};
export const login = async (req, res) => {
  try {
    // console.log(req.body)
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required",
      });
    }

    const user = await User.findOne({ email });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    const checkPassword = await bcrypt.compare(password, user.password);

    if (!checkPassword) {
      return res.status(401).json({
        success: false,
        message: "Invalid password",
      });
    }
    const token = generateToken(user._id, process.env.secretKey, "7d");
    console.log(token);
    res.cookie("token", token, {
      httpOnly: true,
      secure: "production",
      sameSite: "strict",
      maxage: 7 * 24 * 60 * 60 * 1000, //7days
    });

    return res.status(200).json({
      success: true,
      message: "Login successful",
      user:{
        id:user._id,
        email:user.email,
        name:user.first_name,
        
      },
      token,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

export const logout = async (req, res) => {
  try {
    res.clearCookie("token", {
      httpOnly: true,
      secure: "production",
      sameSite: "strict",
    });
    res.status(200).json({
      success: true,
      message: "Logged out successfully",
    });
  } catch (error) {
    res
      .status(500)
      .json({ success: false, message: error.message || "Logout failed" });
  }
};
