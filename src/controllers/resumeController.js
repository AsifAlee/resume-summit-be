import Resume from "../models/Resume.js";
import asyncHandler from "../utils/asyncHandler.js";
import { createHttpError } from "../utils/httpError.js";

// Every query here includes `user: req.user._id`. That is what keeps one
// account from reading or changing another's resumes.

const formatResume = (r) => ({
  id: r.clientId,
  name: r.name,
  data: r.data,
  design: r.design,
  rev: r.rev,
  createdAt: r.createdAt,
  updatedAt: r.updatedAt,
});

const isObject = (v) => v !== null && typeof v === "object" && !Array.isArray(v);

const readDate = (value, field) => {
  const date = value === undefined ? new Date() : new Date(value);
  if (Number.isNaN(date.getTime())) throw createHttpError(`Invalid ${field}`, 400);
  return date;
};

/** Pick out and check the parts of a resume a client may set. */
const readBody = (body) => {
  const { name, data, design, rev } = body ?? {};
  if (typeof name !== "string" || !name.trim() || name.length > 200) {
    throw createHttpError("A resume needs a name of up to 200 characters", 400);
  }
  if (!isObject(data) || !isObject(design)) {
    throw createHttpError("A resume needs its data and design", 400);
  }
  if (rev !== undefined && !Number.isInteger(rev)) {
    throw createHttpError("Invalid rev", 400);
  }
  return {
    fields: { name, data, design, updatedAt: readDate(body.updatedAt, "updatedAt") },
    createdAt: readDate(body.createdAt, "createdAt"),
    rev,
    force: body.force === true,
  };
};

/**
 * @desc    Get the signed-in user's resumes, newest first
 * @route   GET /api/resumes
 */
export const getResumes = asyncHandler(async (req, res) => {
  const resumes = await Resume.find({ user: req.user._id }).sort({ createdAt: -1 }).lean();
  res.status(200).json({ success: true, count: resumes.length, data: resumes.map(formatResume) });
});

/**
 * @desc    Get one of the signed-in user's resumes
 * @route   GET /api/resumes/:id
 */
export const getResumeById = asyncHandler(async (req, res) => {
  const resume = await Resume.findOne({ user: req.user._id, clientId: req.params.id }).lean();
  if (!resume) throw createHttpError("Resume not found", 404);
  res.status(200).json({ success: true, data: formatResume(resume) });
});

/**
 * Create or replace a resume. `rev` is the one the client last saw, left out
 * for a resume it has never saved. If the stored resume has moved on since,
 * nothing changes and the reply is 409 with the stored copy; `force: true`
 * replaces it anyway. A resume deleted elsewhere is created again, so edits
 * made in the meantime aren't lost.
 *
 * @desc    Save one of the signed-in user's resumes
 * @route   PUT /api/resumes/:id
 */
export const saveResume = asyncHandler(async (req, res) => {
  const key = { user: req.user._id, clientId: req.params.id };
  if (!/^[\w-]{1,64}$/.test(key.clientId)) throw createHttpError("Invalid resume id", 400);
  const { fields, createdAt, rev, force } = readBody(req.body);

  if (force || rev !== undefined) {
    const updated = await Resume.findOneAndUpdate(
      force ? key : { ...key, rev },
      { $set: fields, $inc: { rev: 1 } },
      { returnDocument: "after" }
    ).lean();
    if (updated) {
      res.status(200).json({ success: true, data: formatResume(updated) });
      return;
    }
  }

  try {
    const created = await Resume.create({ ...key, ...fields, createdAt });
    res.status(201).json({ success: true, data: formatResume(created) });
  } catch (err) {
    if (err.code !== 11000) throw err;
    const current = await Resume.findOne(key).lean();
    res.status(409).json({
      success: false,
      message: "This resume was changed somewhere else",
      data: current ? formatResume(current) : null,
    });
  }
});

/**
 * @desc    Delete one of the signed-in user's resumes
 * @route   DELETE /api/resumes/:id
 */
export const deleteResume = asyncHandler(async (req, res) => {
  const { deletedCount } = await Resume.deleteOne({ user: req.user._id, clientId: req.params.id });
  if (!deletedCount) throw createHttpError("Resume not found", 404);
  res.status(200).json({ success: true, message: "Resume deleted successfully" });
});
