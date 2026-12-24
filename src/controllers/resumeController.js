import Resume from "../models/Resume.js";
import asyncHandler from "../utils/asyncHandler.js";

/**
 * @desc    Get all resumes
 * @route   GET /api/resumes
 */
export const getResumes = asyncHandler(async (_req, res) => {
  const resumes = await Resume.find().sort({ updatedAt: -1 });
  res.status(200).json({ success: true, count: resumes.length, data: resumes });
});

/**
 * @desc    Get a single resume by ID
 * @route   GET /api/resumes/:id
 */
export const getResumeById = asyncHandler(async (req, res) => {
  const resume = await Resume.findById(req.params.id);

  if (!resume) {
    const error = new Error("Resume not found");
    error.statusCode = 404;
    throw error;
  }

  res.status(200).json({ success: true, data: resume });
});

/**
 * @desc    Create a new resume
 * @route   POST /api/resumes
 */
export const createResume = asyncHandler(async (req, res) => {
  const resume = await Resume.create(req.body);
  res.status(201).json({ success: true, data: resume });
});

/**
 * @desc    Update an existing resume
 * @route   PUT /api/resumes/:id
 */
export const updateResume = asyncHandler(async (req, res) => {
  const resume = await Resume.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  });

  if (!resume) {
    const error = new Error("Resume not found");
    error.statusCode = 404;
    throw error;
  }

  res.status(200).json({ success: true, data: resume });
});

/**
 * @desc    Delete a resume
 * @route   DELETE /api/resumes/:id
 */
export const deleteResume = asyncHandler(async (req, res) => {
  const resume = await Resume.findByIdAndDelete(req.params.id);

  if (!resume) {
    const error = new Error("Resume not found");
    error.statusCode = 404;
    throw error;
  }

  res.status(200).json({ success: true, message: "Resume deleted successfully" });
});
