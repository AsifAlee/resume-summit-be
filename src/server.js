import "dotenv/config";
import cors from "cors";
import express from "express";
import { getClientUrl } from "./config/client.js";
import { connectDB } from "./config/db.js";
import { errorHandler, notFound } from "./middleware/errorHandler.js";
import authRoutes from "./routes/authRoutes.js";
import resumeRoutes from "./routes/resumeRoutes.js";

const app = express();
const PORT = process.env.PORT || 5002;

const CLIENT_URL = getClientUrl();

// The host's proxy passes on the visitor's address, which the sign-in limit uses.
if (process.env.NODE_ENV === "production") app.set("trust proxy", 1);

app.use(cors({ origin: CLIENT_URL }));

console.log("the client url is:", CLIENT_URL);

// Basic routes
app.get("/", (_req, res) => {
  res.json({
    success: true,
    message: "Welcome to ResumeSummit Resume Builder API",
  });
});

app.get("/api/health", (_req, res) => {
  res.json({
    success: true,
    status: "ok",
    service: "resumesummit-backend",
    timestamp: new Date().toISOString(),
  });
});

// Resource routes
app.use("/api/auth", express.json(), authRoutes);
app.use("/api/resumes", resumeRoutes);

// Error handling middleware
app.use(notFound);
app.use(errorHandler);

const startServer = async () => {
  try {
    await connectDB();
    app.listen(PORT, () => {
      console.log(`ResumeSummit server running on http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error("Failed to start server:", error.message);
    process.exit(1);
  }
};

startServer();

export default app;
