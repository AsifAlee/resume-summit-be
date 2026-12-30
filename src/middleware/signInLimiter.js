import { ipKeyGenerator, rateLimit } from "express-rate-limit";
import { createHttpError } from "../utils/httpError.js";

const WINDOW_MINUTES = 15;
const MAX_WRONG_PASSWORDS = 10;

/** One count per account and address, so a stranger can't easily lock someone else out. */
const limitKey = (req, email) =>
  `${typeof email === "string" ? email.toLowerCase().trim() : ""}|${ipKeyGenerator(req.ip ?? "")}`;

/**
 * Stops someone guessing a password over and over. Only wrong passwords count.
 * The counts are in memory: they start again when the server restarts.
 */
export const signInLimiter = rateLimit({
  windowMs: WINDOW_MINUTES * 60 * 1000,
  limit: MAX_WRONG_PASSWORDS,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => limitKey(req, req.body?.email),
  skipSuccessfulRequests: true,
  requestWasSuccessful: (_req, res) => res.statusCode !== 401,
  handler: (_req, _res, next) =>
    next(
      createHttpError(
        `Too many tries. Wait ${WINDOW_MINUTES} minutes, or reset your password.`,
        429
      )
    ),
});

/** After a password reset, the earlier wrong guesses no longer matter. */
export const clearSignInLimit = (req, email) => signInLimiter.resetKey(limitKey(req, email));
