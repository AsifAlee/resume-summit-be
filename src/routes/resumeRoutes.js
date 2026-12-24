import { Router } from "express";
import {
  createResume,
  deleteResume,
  getResumeById,
  getResumes,
  updateResume,
} from "../controllers/resumeController.js";

const router = Router();

router.route("/").get(getResumes).post(createResume);
router.route("/:id").get(getResumeById).put(updateResume).delete(deleteResume);

export default router;
