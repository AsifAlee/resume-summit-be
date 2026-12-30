import { clearSignInLimit } from "../middleware/signInLimiter.js";
import User from "../models/User.js";
import asyncHandler from "../utils/asyncHandler.js";
import { canSendEmail } from "../utils/email.js";
import { createHttpError } from "../utils/httpError.js";
import { signToken } from "../utils/jwt.js";
import {
  createResetToken,
  hashResetToken,
  RESET_COOLDOWN_MS,
  RESET_MINUTES,
  sendResetEmail,
} from "../utils/passwordReset.js";

/** True for text that isn't empty. JSON can also hold objects, lists and numbers. */
const isText = (value) => typeof value === "string" && value !== "";

const formatUserResponse = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  createdAt: user.createdAt,
});

/**
 * @desc    Register a new user
 * @route   POST /api/auth/register
 */
export const register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;

  if (!isText(name) || !isText(email) || !isText(password)) {
    throw createHttpError("Name, email, and password are required", 400);
  }

  const normalizedEmail = email.toLowerCase().trim();
  const existingUser = await User.findOne({ email: normalizedEmail });
  if (existingUser) {
    throw createHttpError("An account with that email already exists", 409);
  }

  const user = await User.create({
    name,
    email: normalizedEmail,
    password,
  });

  const token = signToken(user._id);

  res.status(201).json({
    success: true,
    token,
    user: formatUserResponse(user),
  });
});

/**
 * @desc    Authenticate user and return JWT
 * @route   POST /api/auth/login
 */
export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  if (!isText(email) || !isText(password)) {
    throw createHttpError("Email and password are required", 400);
  }

  const user = await User.findOne({ email: email.toLowerCase().trim() }).select(
    "+password"
  );

  if (!user || !(await user.comparePassword(password))) {
    throw createHttpError("Invalid email or password", 401);
  }

  const token = signToken(user._id);

  res.status(200).json({
    success: true,
    token,
    user: formatUserResponse(user),
  });
});

/**
 * @desc    Get current authenticated user
 * @route   GET /api/auth/me
 */
export const getMe = asyncHandler(async (req, res) => {
  res.status(200).json({
    success: true,
    user: formatUserResponse(req.user),
  });
});

/**
 * Email a link for choosing a new password. The reply is the same, and comes
 * just as fast, whether or not the address has an account, so it can't be used
 * to find out who does.
 *
 * @desc    Ask for a password reset link
 * @route   POST /api/auth/forgot-password
 */
export const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;
  if (!isText(email) || !email.trim()) {
    throw createHttpError("Email is required", 400);
  }
  if (!(await canSendEmail())) {
    throw createHttpError("We can’t send emails right now. Try again later.", 503);
  }

  issueResetLink(email.toLowerCase().trim()).catch((err) => {
    console.error("Password reset email failed:", err.message);
  });

  res.status(200).json({
    success: true,
    message: "If that email has an account, a reset link is on its way",
  });
});

const issueResetLink = async (email) => {
  const { token, hash } = createResetToken();
  const now = Date.now();
  // One step, so several requests at once still send a single email.
  const user = await User.findOneAndUpdate(
    {
      email,
      $or: [
        { resetRequestedAt: { $exists: false } },
        { resetRequestedAt: { $lte: new Date(now - RESET_COOLDOWN_MS) } },
      ],
    },
    {
      $set: {
        resetTokenHash: hash,
        resetExpiresAt: new Date(now + RESET_MINUTES * 60 * 1000),
        resetRequestedAt: new Date(now),
      },
    }
  );
  if (!user) return;

  try {
    await sendResetEmail(user.email, token);
  } catch (err) {
    // Nothing arrived, so let them ask again straight away.
    await User.updateOne(
      { _id: user._id, resetTokenHash: hash },
      { $unset: { resetTokenHash: 1, resetExpiresAt: 1, resetRequestedAt: 1 } }
    );
    throw err;
  }
};

/**
 * @desc    Choose a new password with the link from the email, and sign in
 * @route   POST /api/auth/reset-password
 */
export const resetPassword = asyncHandler(async (req, res) => {
  const { token, password } = req.body;
  if (typeof token !== "string" || !token) {
    throw createHttpError("This link is incomplete. Ask for a new one.", 400);
  }
  if (typeof password !== "string" || password.length < 8) {
    throw createHttpError("Use a password of at least 8 characters", 400);
  }

  // Finding the link also uses it up, so it can't work twice.
  const user = await User.findOneAndUpdate(
    { resetTokenHash: hashResetToken(token), resetExpiresAt: { $gt: new Date() } },
    { $unset: { resetTokenHash: 1, resetExpiresAt: 1, resetRequestedAt: 1 } },
    { returnDocument: "after" }
  );
  if (!user) {
    throw createHttpError("This link has expired or was already used. Ask for a new one.", 400);
  }

  user.password = password;
  // Tokens count in whole seconds, so round down or the new one would be too old.
  user.passwordChangedAt = new Date(Math.floor(Date.now() / 1000) * 1000);
  await user.save();
  clearSignInLimit(req, user.email);

  res.status(200).json({
    success: true,
    token: signToken(user._id),
    user: formatUserResponse(user),
  });
});

/**
 * @desc    Logout current user (stateless JWT client acknowledgment)
 * @route   POST /api/auth/logout
 */
export const logout = (_req, res) => {
  res.status(200).json({
    success: true,
    message: "Logged out successfully",
  });
};


