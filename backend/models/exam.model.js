import mongoose from "mongoose";

const examSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    className: String,
    subject: String,
    examDate: String,
    duration: Number,
    totalMarks: Number,
    autoArrange: { type: Boolean, default: true }
  },
  { timestamps: true }
);

export default mongoose.model("Exam", examSchema);
