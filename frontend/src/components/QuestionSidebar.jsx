import { useState } from "react";
import QuestionForm from "./QuestionForm";

const typeOptions = [
  { value: "mcq", label: "MCQ", hint: "Multiple choice options" },
  { value: "true_false", label: "True/False", hint: "Binary statement" },
  { value: "fill_blank", label: "Fill Blank", hint: "Single word/phrase" },
  { value: "match_column", label: "Match Column", hint: "Pair matching" },

  // NEW TYPES
  { value: "very_short", label: "Very Short", hint: "1–2 line answer" },
  { value: "short", label: "Short Answer", hint: "3–4 line answer (OR allowed)" },
  { value: "long", label: "Long Answer", hint: "Detailed answer (OR allowed)" }
];

const QuestionSidebar = ({ examId, refresh, isInitializing, questionCount }) => {
  const [type, setType] = useState(null);

  return (
    <aside className="sidebar-panel">
      <div className="sidebar-title">
        <h3>Add Question</h3>
        <span>{questionCount} added</span>
      </div>

      <div className="type-grid">
        {typeOptions.map((item) => (
          <button
            key={item.value}
            className={`type-button ${type === item.value ? "active" : ""}`}
            onClick={() => setType(item.value)}
            disabled={isInitializing}
            type="button"
          >
            <strong>{item.label}</strong>
            <small>{item.hint}</small>
          </button>
        ))}
      </div>

      {isInitializing && (
        <p className="status">Please wait while the exam is initialized.</p>
      )}

      {type && (
        <QuestionForm
          examId={examId}
          type={type}
          refresh={refresh}
          close={() => setType(null)}
          isDisabled={isInitializing}
        />
      )}
    </aside>
  );
};

export default QuestionSidebar;