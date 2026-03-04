const MatchColumn = ({ question }) => {
  const pairs = question.matchPairs || [];
  const normalizeImage = (image) => {
    if (!image) return null;
    if (typeof image === "string") {
      return { url: image, width: 160, height: 110 };
    }
    if (!image.url) return null;
    return {
      url: image.url,
      width: Number(image.width || 160),
      height: Number(image.height || 110),
    };
  };

  const renderSide = (label, text, image, side) => {
    const parsed = normalizeImage(image);
    return (
      <div className="match-item">
        <span className="match-label">{label}</span>
        <div className="match-item-content">
          {text && <span>{text}</span>}
          {parsed?.url && (
            <img
              src={parsed.url}
              alt={`${side} side visual`}
              className="match-item-image"
              style={{
                width: `${parsed.width}px`,
                height: `${parsed.height}px`,
              }}
            />
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="match-print">
      <div className="match-grid">
        {pairs.map((pair, index) => (
          <div className="match-row" key={`pair-${index}`}>
            {renderSide(`${index + 1}. `, pair.left, pair.leftImage, "Left")}
            {renderSide(
              `${String.fromCharCode(65 + index)}. `,
              pair.right,
              pair.rightImage,
              "Right",
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

export default MatchColumn;
