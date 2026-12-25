import "dotenv/config";
import cors from "cors";
import express from "express";
import { connectDB } from "./config/db.js";
import { errorHandler, notFound } from "./middleware/errorHandler.js";
import authRoutes from "./routes/authRoutes.js";
import resumeRoutes from "./routes/resumeRoutes.js";

const app = express();
const PORT = process.env.PORT || 5002;

app.use(
  cors({
    origin: process.env.CLIENT_URL || "http://localhost:5173",
  }),
);

console.log("the client url is:", process.env.CLIENT_URL);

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
