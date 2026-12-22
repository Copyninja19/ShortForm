const { registerUser, loginUser,getUserById } = require("../services/authServices");
const jwt = require("jsonwebtoken");

const register = async (req, res, next) => {
  try {
    const { email, name, password } = req.body || {};

    if (typeof name !== "string" || !name.trim() || name.trim().length > 100) {
      return res.status(400).json({
        message: "Invalid name",
      });
    }

    if (
      typeof email !== "string" ||
      email.trim().length > 255 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
    ) {
      return res.status(400).json({
        message: "Invalid email",
      });
    }

    if (
      typeof password !== "string" ||
      password.length < 8 ||
      !password.trim() ||
      Buffer.byteLength(password, "utf8") > 72
    ) {
      return res.status(400).json({
        message: "Invalid password",
      });
    }

    const user = await registerUser(
      name.trim(),
      email.trim().toLowerCase(), // FIXED
      password,
    );

    return res.status(201).json({
      message: "Registration successful",
      user,
    });
  } catch (err) {
    // ADDED: Duplicate email handling
    if (err.code === "23505" && err.constraint === "users_email_key") {
      return res.status(409).json({
        message: "Email already registered",
      });
    }

    next(err); // ADDED
  }
};

const login = async (req, res, next) => {
  try {
    const { email, password } = req.body || {};

    if (
      typeof email !== "string" ||
      email.trim().length > 255 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
      typeof password !== "string" ||
      !password.trim() ||
      Buffer.byteLength(password, "utf8") > 72
    ) {
      return res.status(400).json({
        message: "invalid email or password",
      });
    }

    const user = await loginUser(email.trim().toLowerCase(), password);
    if (!user) {
      return res.status(401).json({
        message: "Invalid email or password",
      });
    }

    const token = jwt.sign({ sub: String(user.id) }, process.env.JWT_SECRET, {
      expiresIn: "7d",
    });

    res.cookie("token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    return res.status(200).json({
      message: "Login successful",
      user,
    });
  } catch (err) {
    next(err);
  }
};

const getProfile = async (req, res, next) => {
    try {
        const user = await getUserById(req.user.id);

        if (!user) {
            return res.status(404).json({
                message: 'User not found'
            });
        }

        return res.status(200).json({ user });

    } catch (err) {
        next(err);
    }
};

const logout = (req, res) => {
    res.clearCookie("token", {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: process.env.NODE_ENV === "production" ? "none" : "lax"
    });

    return res.status(200).json({
        message: "Logout successful"
    });
};

module.exports = { register, login, getProfile,logout };
