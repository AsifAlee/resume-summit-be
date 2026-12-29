import User from "../models/User.js";
import asyncHandler from "../utils/asyncHandler.js";
import { createHttpError } from "../utils/httpError.js";
import { verifyToken } from "../utils/jwt.js";

/**
 * Verify the Bearer JWT and attach the authenticated user to req.user.
 */
export const protect = asyncHandler(async (req, _res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    throw createHttpError("Not authorized, missing token", 401);
  }

  const token = authHeader.split(" ")[1];
  const decoded = verifyToken(token);
  const user = await User.findById(decoded.id);

  if (!user) {
    throw createHttpError("Not authorized, user no longer exists", 401);
  }

  // A reset signs out every device that was using the old password.
  if (user.passwordChangedAt && decoded.iat * 1000 < user.passwordChangedAt.getTime()) {
    throw createHttpError("Not authorized, password has changed", 401);
  }

  req.user = user;
  next();
});
