const SectionHeader = ({ type, questions, questionIndex }) => {
  const titles = {
    mcq: "MCQ",
    fill_blank: "Fill in the Blanks",
    true_false: "True / False",
    match_column: "Match the Column",
    very_short: "Very Short",
    short: "Short",
    long: "Long",
  };
  const questionCount = questions?.length || 0;
  const totalPairs =
    type === "match_column"
      ? (questions || []).reduce(
          (sum, q) => sum + ((q.matchPairs && q.matchPairs.length) || 0),
          0,
        )
      : 0;
  const marksPerQuestion =
    type === "match_column" ? 1 : Number(questions?.[0]?.marks) || 0;
  const quantity = type === "match_column" ? totalPairs : questionCount;
  const totalMarks = quantity * marksPerQuestion;

  return (
    <div className="section-header">
      <h3>
        Q{questionIndex}. {titles[type]}
      </h3>
      <span className="section-header-formula">
        ({quantity}x{marksPerQuestion}={totalMarks})
      </span>
    </div>
  );
};

export default SectionHeader;
