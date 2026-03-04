import mongoose from "mongoose";

const questionSchema = new mongoose.Schema(
  {
    examId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Exam",
      required: true,
    },

    type: {
      type: String,
      enum: [
        "mcq",
        "fill_blank",
        "true_false",
        "match_column",
        "very_short",
        "short",
        "long",
      ],
      required: true,
    },

    questionText: {
      type: String,
      required: function () {
        return this.type !== "match_column";
      },
    },
    marks: { type: Number, required: true },

    options: [
      {
        text: String,
        isCorrect: Boolean,
      },
    ],

    correctAnswer: String,
    orQuestion: String,

    matchPairs: [
      {
        left: String,
        right: String,
        leftImage: {
          url: String,
          width: { type: Number, default: 160 },
          height: { type: Number, default: 110 },
        },
        rightImage: {
          url: String,
          width: { type: Number, default: 160 },
          height: { type: Number, default: 110 },
        },
      },
    ],

    images: [
      {
        url: { type: String, required: true },
        width: { type: Number, default: 180 },
        height: { type: Number, default: 120 },
        x: { type: Number, default: 12 },
        y: { type: Number, default: 12 },
      },
    ],
    orImages: [
      {
        url: { type: String, required: true },
        width: { type: Number, default: 180 },
        height: { type: Number, default: 120 },
        x: { type: Number, default: 12 },
        y: { type: Number, default: 12 },
      },
    ],

    order: Number,
  },
  { timestamps: true },
);

export default mongoose.model("Question", questionSchema);
