import User from "../models/User.js";
import asyncHandler from "../utils/asyncHandler.js";
import { createHttpError } from "../utils/httpError.js";
import { signToken } from "../utils/jwt.js";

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

  if (!name || !email || !password) {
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

  if (!email || !password) {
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
 * @desc    Logout current user (stateless JWT client acknowledgment)
 * @route   POST /api/auth/logout
 */
export const logout = (_req, res) => {
  res.status(200).json({
    success: true,
    message: "Logged out successfully",
  });
};


