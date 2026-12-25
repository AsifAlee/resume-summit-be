import mongoose from "mongoose";

const { Mixed, ObjectId } = mongoose.Schema.Types;

/**
 * One resume, as the frontend edits it. `data` (the sections) and `design`
 * (template, accent, text size) are stored exactly as sent, so a new field in
 * the editor is saved without a change here.
 */
const resumeSchema = new mongoose.Schema(
  {
    user: { type: ObjectId, ref: "User", required: true },
    // Made by the frontend, like "res_1a2b3c4d". Unique within an account.
    clientId: { type: String, required: true },
    name: { type: String, required: true },
    data: { type: Mixed, required: true },
    design: { type: Mixed, required: true },
    // Goes up by one on every save, so a save based on an old copy is noticed.
    rev: { type: Number, required: true, default: 1 },
    createdAt: { type: Date, required: true },
    updatedAt: { type: Date, required: true },
  },
  // Keep empty objects: without this, Mongoose drops them.
  { minimize: false }
);

resumeSchema.index({ user: 1, clientId: 1 }, { unique: true });

const Resume = mongoose.model("Resume", resumeSchema);

export default Resume;
