import jwt from "jsonwebtoken";

const getJwtSecret = () => {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error("JWT_SECRET environment variable is not configured");
  }
  return secret;
};

/**
 * Sign a JWT for the given user ID.
 */
export const signToken = (userId) =>
  jwt.sign({ id: userId }, getJwtSecret(), {
    expiresIn: process.env.JWT_EXPIRES_IN || "7d",
  });

/**
 * Verify and decode a JWT string.
 */
export const verifyToken = (token) => jwt.verify(token, getJwtSecret());
