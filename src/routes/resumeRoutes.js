import express, { Router } from "express";
import {
  deleteResume,
  getResumeById,
  getResumes,
  saveResume,
} from "../controllers/resumeController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = Router();

// Signed-in users only. The larger limit is for the photo inside a resume, and
// comes after the sign-in check so strangers can't send large requests.
router.use(protect, express.json({ limit: "4mb" }));

router.route("/").get(getResumes);
router.route("/:id").get(getResumeById).put(saveResume).delete(deleteResume);

export default router;
