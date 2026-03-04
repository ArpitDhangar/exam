const MCQ = ({ question }) => {
  const options = question.options || [];
  const a = options[0]?.text || "";
  const b = options[1]?.text || "";
  const c = options[2]?.text || "";
  const d = options[3]?.text || "";

  return (
    <div className="mcq-print">
      <div className="mcq-row">
        <div className="mcq-item">
          <span className="mcq-label">a.</span>
          <span>{a}</span>
        </div>
        <div className="mcq-item">
          <span className="mcq-label">b.</span>
          <span>{b}</span>
        </div>
      </div>
      <div className="mcq-row">
        <div className="mcq-item">
          <span className="mcq-label">c.</span>
          <span>{c}</span>
        </div>
        <div className="mcq-item">
          <span className="mcq-label">d.</span>
          <span>{d}</span>
        </div>
      </div>
    </div>
  );
};

export default MCQ;
