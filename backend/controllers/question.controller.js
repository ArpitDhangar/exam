import Question from "../models/question.model.js";
import { arrangeQuestions } from "../services/arrange.service.js";

export const addQuestion = async (req, res) => {
  try {
    if (req.body.type === "match_column" && req.body.mergeIntoExistingMatch) {
      const existing = await Question.findOne({
        examId: req.body.examId,
        type: "match_column",
      }).sort({ createdAt: 1 });

      if (existing) {
        const incomingPairs = Array.isArray(req.body.matchPairs)
          ? req.body.matchPairs
          : [];
        existing.matchPairs = [...(existing.matchPairs || []), ...incomingPairs];
        await existing.save();
        return res.status(200).json(existing);
      }
    }

    const question = await Question.create(req.body);
    res.status(201).json(question);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getQuestionsByExam = async (req, res) => {
  try {
    let questions = await Question.find({ examId: req.params.examId });

    questions = arrangeQuestions(questions);

    res.json(questions);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const updateQuestion = async (req, res) => {
  try {
    const allowed = {};

    if (Array.isArray(req.body.images)) {
      allowed.images = req.body.images;
    }

    if (Array.isArray(req.body.orImages)) {
      allowed.orImages = req.body.orImages;
    }

    if (typeof req.body.questionText === "string") {
      allowed.questionText = req.body.questionText;
    }

    const updated = await Question.findByIdAndUpdate(
      req.params.id,
      allowed,
      { new: true, runValidators: true },
    );

    if (!updated) {
      return res.status(404).json({ message: "Question not found." });
    }

    return res.json(updated);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};
