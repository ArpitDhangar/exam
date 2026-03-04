import { useCallback, useEffect, useState } from "react";
import api from "../api/axios.js";
import QuestionSidebar from "../components/QuestionSidebar.jsx";
import QuestionBlock from "../components/QuestionsBlock.jsx";
import SectionHeader from "../components/SectionHeader.jsx";

const DEFAULT_EXAM_META = {
  title: "Demo Exam",
  className: "10th",
  subject: "Science",
  examDate: new Date().toISOString().slice(0, 10),
  duration: 60,
  totalMarks: 50,
};

const CLASS_OPTIONS = [
  "1st",
  "2nd",
  "3rd",
  "4th",
  "5th",
  "6th",
  "7th",
  "8th",
  "9th",
  "10th",
  "11th",
  "12th",
];

const PRINT_META = {
  schoolName: "ABC Senior Secondary School",
  schoolLogo: "",
  session: "2025-26",
  instructions: [
    "Read all questions carefully before answering.",
    "Attempt all questions.",
    "Write neat and clear answers.",
    "Follow the marks distribution for each question.",
  ],
};

const ExamBuilder = () => {
  const [examId, setExamId] = useState(null);
  const [examMeta, setExamMeta] = useState(DEFAULT_EXAM_META);
  const [questions, setQuestions] = useState({});
  const [isCreatingExam, setIsCreatingExam] = useState(true);
  const [isSavingMeta, setIsSavingMeta] = useState(false);
  const [isLoadingQuestions, setIsLoadingQuestions] = useState(false);
  const [error, setError] = useState("");
  const [metaStatus, setMetaStatus] = useState("");

  useEffect(() => {
    const createExam = async () => {
      setIsCreatingExam(true);
      setError("");
      try {
        const res = await api.post("/exams", examMeta);
        setExamId(res.data._id);
        setExamMeta((prev) => ({
          ...prev,
          title: res.data.title || prev.title,
          className: res.data.className || prev.className,
          subject: res.data.subject || prev.subject,
          examDate: res.data.examDate || prev.examDate,
          duration: Number(res.data.duration || prev.duration),
          totalMarks: Number(res.data.totalMarks || prev.totalMarks),
        }));
      } catch (err) {
        setError(err.response?.data?.message || "Could not initialize exam.");
      } finally {
        setIsCreatingExam(false);
      }
    };

    void createExam();
  }, []);

  const handleMetaChange = (key, value) => {
    setMetaStatus("");
    setExamMeta((prev) => ({ ...prev, [key]: value }));
  };

  const handleMetaNumberChange = (key, rawValue, fallback) => {
    const parsed = Number(rawValue);
    if (!Number.isFinite(parsed)) {
      handleMetaChange(key, fallback);
      return;
    }
    handleMetaChange(key, Math.max(1, parsed));
  };

  const saveExamMeta = async () => {
    if (!examId || isCreatingExam) return;
    setIsSavingMeta(true);
    setMetaStatus("");
    try {
      const payload = {
        title: examMeta.title.trim() || DEFAULT_EXAM_META.title,
        className: examMeta.className,
        subject: examMeta.subject.trim() || DEFAULT_EXAM_META.subject,
        examDate: examMeta.examDate || DEFAULT_EXAM_META.examDate,
        duration: Number(examMeta.duration) || DEFAULT_EXAM_META.duration,
        totalMarks: Number(examMeta.totalMarks) || DEFAULT_EXAM_META.totalMarks,
      };
      const res = await api.put(`/exams/${examId}`, payload);
      setExamMeta({
        title: res.data.title || DEFAULT_EXAM_META.title,
        className: res.data.className || DEFAULT_EXAM_META.className,
        subject: res.data.subject || DEFAULT_EXAM_META.subject,
        examDate: res.data.examDate || DEFAULT_EXAM_META.examDate,
        duration: Number(res.data.duration || DEFAULT_EXAM_META.duration),
        totalMarks: Number(res.data.totalMarks || DEFAULT_EXAM_META.totalMarks),
      });
      setMetaStatus("Exam details saved.");
    } catch (err) {
      setMetaStatus(err.response?.data?.message || "Could not save exam details.");
    } finally {
      setIsSavingMeta(false);
    }
  };

  const fetchQuestions = useCallback(async () => {
    if (!examId) return;

    setIsLoadingQuestions(true);
    setError("");
    try {
      const res = await api.get(`/questions/${examId}`);
      setQuestions(res.data); // now grouped object
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load questions.");
    } finally {
      setIsLoadingQuestions(false);
    }
  }, [examId]);

  useEffect(() => {
    void fetchQuestions();
  }, [fetchQuestions]);

  const handlePrint = () => {
    window.print();
  };

  const formattedPrintDate = examMeta.examDate
    ? new Date(examMeta.examDate).toLocaleDateString("en-GB")
    : "";

  let groupNumber = 1;

  return (
    <div className="exam-shell">
      <header className="exam-header">
        <div>
          <p className="kicker">Question Paper Builder</p>
          <h1>{examMeta.title}</h1>
        </div>
        <div className="meta-grid">
          <span>{examMeta.className}</span>
          <span>{examMeta.subject}</span>
          <span>{examMeta.duration} min</span>
          <span>{examMeta.totalMarks} marks</span>
        </div>
      </header>

      <div className="exam-layout">
        <QuestionSidebar
          examId={examId}
          refresh={fetchQuestions}
          isInitializing={isCreatingExam}
          questionCount={Object.values(questions).flat().length}
        />

        <main className="paper-panel">
          <section className="exam-meta-editor screen-only">
            <h3>Exam Details</h3>
            <div className="exam-meta-grid">
              <label className="field">
                Exam Name
                <input
                  type="text"
                  value={examMeta.title}
                  onChange={(e) => handleMetaChange("title", e.target.value)}
                  disabled={isCreatingExam || isSavingMeta}
                />
              </label>

              <label className="field">
                Class
                <select
                  value={examMeta.className}
                  onChange={(e) => handleMetaChange("className", e.target.value)}
                  disabled={isCreatingExam || isSavingMeta}
                >
                  {CLASS_OPTIONS.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </label>

              <label className="field">
                Subject
                <input
                  type="text"
                  value={examMeta.subject}
                  onChange={(e) => handleMetaChange("subject", e.target.value)}
                  disabled={isCreatingExam || isSavingMeta}
                />
              </label>

              <label className="field">
                Date
                <input
                  type="date"
                  value={examMeta.examDate}
                  onChange={(e) => handleMetaChange("examDate", e.target.value)}
                  disabled={isCreatingExam || isSavingMeta}
                />
              </label>

              <label className="field">
                Total Marks
                <input
                  type="number"
                  min={1}
                  value={examMeta.totalMarks}
                  onChange={(e) =>
                    handleMetaNumberChange(
                      "totalMarks",
                      e.target.value,
                      DEFAULT_EXAM_META.totalMarks,
                    )
                  }
                  disabled={isCreatingExam || isSavingMeta}
                />
              </label>
            </div>
            <div className="exam-meta-actions">
              <button
                className="button ghost"
                type="button"
                onClick={saveExamMeta}
                disabled={isCreatingExam || isSavingMeta || !examId}
              >
                {isSavingMeta ? "Saving..." : "Save Details"}
              </button>
              {metaStatus && <p className="status">{metaStatus}</p>}
            </div>
          </section>

          <div className="paper-header">
            <h2>Exam Paper</h2>
            <div className="paper-actions">
              <button
                className="button ghost screen-only"
                onClick={() => void fetchQuestions()}
                disabled={!examId || isLoadingQuestions}
                type="button"
              >
                {isLoadingQuestions ? "Refreshing..." : "Refresh"}
              </button>
              <button
                className="button primary screen-only"
                onClick={handlePrint}
                disabled={isCreatingExam || Boolean(error)}
                type="button"
              >
                Print
              </button>
            </div>
          </div>

          <section className="print-sheet-header print-only">
            <div className="print-brand-row">
              {PRINT_META.schoolLogo ? (
                <img
                  src={PRINT_META.schoolLogo}
                  alt={`${PRINT_META.schoolName} logo`}
                  className="print-school-logo"
                />
              ) : (
                <div className="print-school-logo print-school-logo-fallback">
                  {PRINT_META.schoolName.slice(0, 2).toUpperCase()}
                </div>
              )}
              <div>
                <h1>{PRINT_META.schoolName}</h1>
                <p>{examMeta.title}</p>
              </div>
            </div>
            <div className="print-meta-grid">
              <p><strong>Session:</strong> {PRINT_META.session}</p>
              <p><strong>Class:</strong> {examMeta.className}</p>
              <p><strong>Date:</strong> {formattedPrintDate}</p>
              <p><strong>Total Marks:</strong> {examMeta.totalMarks}</p>
              <p><strong>Subject:</strong> {examMeta.subject}</p>
              <p><strong>Duration:</strong> {examMeta.duration} minutes</p>
            </div>
            <div className="print-instructions">
              <h3>Instructions</h3>
              <ol>
                {PRINT_META.instructions.map((line, idx) => (
                  <li key={`ins-${idx}`}>{line}</li>
                ))}
              </ol>
            </div>
          </section>

          {isCreatingExam && (
            <p className="status">Preparing exam workspace...</p>
          )}

          {error && <p className="status error">{error}</p>}

          {!isCreatingExam &&
            !error &&
            Object.keys(questions).length === 0 && (
              <p className="status">
                No questions yet. Add one from the left panel.
              </p>
            )}

          {!error &&
            Object.entries(questions).map(([type, sectionQuestions]) => {
              const currentGroup = groupNumber++;
              const sectionLabelOffset = `${String(currentGroup).length + 3}ch`;
              return (
                <div
                  key={type}
                  className="exam-section"
                  style={{ "--section-label-offset": sectionLabelOffset }}
                >
                  <SectionHeader
                    type={type}
                    questions={sectionQuestions}
                    questionIndex={currentGroup}
                  />

                  <div className="section-questions">
                    {sectionQuestions.map((q, idx) => (
                      <QuestionBlock
                        key={q._id}
                        question={q}
                        romanNumber={idx + 1}
                      />
                    ))}
                  </div>
                </div>
              );
            })}
        </main>
      </div>
    </div>
  );
};

export default ExamBuilder;
