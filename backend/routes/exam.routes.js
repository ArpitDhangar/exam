import express from "express";
import { createExam, getExam, updateExam } from "../controllers/exam.controller.js";

const router = express.Router();

router.post("/", createExam);
router.get("/:id", getExam);
router.put("/:id", updateExam);

export default router;
