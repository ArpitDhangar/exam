import express from "express";
import {
  addQuestion,
  getQuestionsByExam,
  updateQuestion,
} from "../controllers/question.controller.js";

const router = express.Router();

router.post("/", addQuestion);
router.get("/:examId", getQuestionsByExam);
router.patch("/:id", updateQuestion);

export default router;
