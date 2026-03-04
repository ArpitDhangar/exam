import { useEffect, useMemo, useRef, useState } from "react";
import api from "../api/axios";

const prettyType = {
  mcq: "MCQ",
  true_false: "True/False",
  fill_blank: "Fill Blank",
  match_column: "Match Column",
  very_short: "Very Short Answer",
  short: "Short Answer",
  long: "Long Answer",
};

const QuestionForm = ({ examId, type, refresh, close, isDisabled }) => {
  const supportsImages = ["match_column", "very_short", "short", "long"].includes(type);

  const [questionText, setQuestionText] = useState("");
  const [marks, setMarks] = useState(1);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [mainImageUrl, setMainImageUrl] = useState("");
  const [mainImages, setMainImages] = useState([]);
  const [orImageUrl, setOrImageUrl] = useState("");
  const [orImages, setOrImages] = useState([]);
  const mainFileInputRef = useRef(null);
  const orFileInputRef = useRef(null);

  const [options, setOptions] = useState([
    { text: "", isCorrect: false },
    { text: "", isCorrect: false },
    { text: "", isCorrect: false },
    { text: "", isCorrect: false },
  ]);

  const [correctAnswer, setCorrectAnswer] = useState("");
  const [orQuestion, setOrQuestion] = useState("");

  const [matchPairs, setMatchPairs] = useState([
    { left: "", right: "", leftImage: null, rightImage: null },
  ]);

  /* ---------------- RESET ON TYPE CHANGE ---------------- */
  useEffect(() => {
    setQuestionText("");
    setCorrectAnswer("");
    setOrQuestion("");
    setError("");
    setMainImageUrl("");
    setMainImages([]);
    setOrImageUrl("");
    setOrImages([]);

    // Auto mark suggestion
    if (type === "very_short") setMarks(1);
    else if (type === "short") setMarks(3);
    else if (type === "long") setMarks(5);
    else setMarks(1);

    setOptions([
      { text: "", isCorrect: false },
      { text: "", isCorrect: false },
      { text: "", isCorrect: false },
      { text: "", isCorrect: false },
    ]);

    setMatchPairs([{ left: "", right: "", leftImage: null, rightImage: null }]);
  }, [type]);

  /* ---------------- VALIDATION ---------------- */
  const canSubmit = useMemo(() => {
    if (!examId || isDisabled || isSubmitting) return false;

    if (type === "mcq") {
      const hasCorrect = options.some((opt) => opt.isCorrect);
      const allFilled =
        options.length >= 2 && options.every((opt) => opt.text.trim());
      return hasCorrect && allFilled;
    }

    if (type === "true_false" || type === "fill_blank") {
      return Boolean(correctAnswer.trim());
    }

    if (type === "match_column") {
      return (
        matchPairs.length > 0 &&
        matchPairs.every((pair) => {
          const leftImageUrl =
            typeof pair.leftImage === "string"
              ? pair.leftImage
              : pair.leftImage?.url;
          const rightImageUrl =
            typeof pair.rightImage === "string"
              ? pair.rightImage
              : pair.rightImage?.url;
          const hasLeft = Boolean(pair.left?.trim() || leftImageUrl);
          const hasRight = Boolean(pair.right?.trim() || rightImageUrl);
          return hasLeft && hasRight;
        })
      );
    }

    // Descriptive questions
    if (type === "very_short" || type === "short" || type === "long") {
      return Boolean(questionText.trim());
    }

    return true;
  }, [
    correctAnswer,
    examId,
    isDisabled,
    isSubmitting,
    matchPairs,
    options,
    questionText,
    type,
  ]);

  /* ---------------- SUBMIT ---------------- */
  const handleSubmit = async () => {
    if (!canSubmit) {
      setError(
        examId
          ? "Complete all required fields before saving."
          : "Exam is not ready yet.",
      );
      return;
    }

    const payload = {
      examId,
      type,
      questionText:
        type === "match_column" ? "" : questionText.trim(),
      marks: Number(marks),
    };

    if (type === "mcq") payload.options = options;

    if (type === "true_false" || type === "fill_blank")
      payload.correctAnswer = correctAnswer.trim();

    if (type === "match_column") {
      payload.mergeIntoExistingMatch = true;
      payload.matchPairs = matchPairs.map((pair) => ({
        left: pair.left?.trim() || "",
        right: pair.right?.trim() || "",
        leftImage:
          typeof pair.leftImage === "string"
            ? { url: pair.leftImage, width: 160, height: 110 }
            : pair.leftImage || null,
        rightImage:
          typeof pair.rightImage === "string"
            ? { url: pair.rightImage, width: 160, height: 110 }
            : pair.rightImage || null,
      }));
    }

    if (type === "short" || type === "long")
      payload.orQuestion = orQuestion.trim();

    if (supportsImages && mainImages.length > 0) {
      payload.images = mainImages;
    }

    if ((type === "short" || type === "long") && orImages.length > 0) {
      payload.orImages = orImages;
    }

    setIsSubmitting(true);
    setError("");

    try {
      await api.post("/questions", payload);
      await refresh();
      close();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to save question.");
    } finally {
      setIsSubmitting(false);
    }
  };

  /* ---------------- UI ---------------- */
  const IMAGE_DEFAULT_WIDTH = 180;
  const IMAGE_DEFAULT_HEIGHT = 120;
  const IMAGE_GAP = 12;
  const IMAGE_COLUMNS = 3;

  const getDefaultImagePosition = (index) => {
    const row = Math.floor(index / IMAGE_COLUMNS);
    const col = index % IMAGE_COLUMNS;
    return {
      x: 12 + col * (IMAGE_DEFAULT_WIDTH + IMAGE_GAP),
      y: 12 + row * (IMAGE_DEFAULT_HEIGHT + IMAGE_GAP),
    };
  };

  const createImagePayload = (url, index) => {
    const position = getDefaultImagePosition(index);
    return {
      url,
      width: IMAGE_DEFAULT_WIDTH,
      height: IMAGE_DEFAULT_HEIGHT,
      x: position.x,
      y: position.y,
    };
  };

  const addImageFromUrl = (urlState, setUrlState, setImagesState) => {
    const cleanUrl = urlState.trim();
    if (!cleanUrl) return;
    setImagesState((prev) => [...prev, createImagePayload(cleanUrl, prev.length)]);
    setUrlState("");
  };

  const handleImageFileSelect = async (event, setImagesState) => {
    const files = Array.from(event.target.files || []);
    if (files.length === 0) return;

    const toDataUrl = (file) =>
      new Promise((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ""));
        reader.readAsDataURL(file);
      });

    const encodedImages = await Promise.all(files.map((file) => toDataUrl(file)));
    setImagesState((prev) => {
      const startIndex = prev.length;
      const next = encodedImages
        .filter(Boolean)
        .map((url, idx) => createImagePayload(url, startIndex + idx));
      return [...prev, ...next];
    });
    event.target.value = "";
  };

  const updateMatchPair = (index, key, value) => {
    setMatchPairs((prev) =>
      prev.map((pair, i) => (i === index ? { ...pair, [key]: value } : pair)),
    );
  };

  const getMatchSideImage = (pair, side) => {
    const value = side === "left" ? pair.leftImage : pair.rightImage;
    if (!value) return null;
    if (typeof value === "string") {
      return { url: value, width: 160, height: 110 };
    }
    return {
      url: value.url || "",
      width: Number(value.width || 160),
      height: Number(value.height || 110),
    };
  };

  const handleMatchSideImageImport = async (event, index, side) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const toDataUrl = (targetFile) =>
      new Promise((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ""));
        reader.readAsDataURL(targetFile);
      });

    const image = await toDataUrl(file);
    if (image) {
      const field = side === "left" ? "leftImage" : "rightImage";
      updateMatchPair(index, field, { url: image, width: 160, height: 110 });
    }
    event.target.value = "";
  };

  const resizeMatchSideImage = (index, side, dimension, rawValue) => {
    const value = Number(rawValue);
    if (!Number.isFinite(value)) return;
    const field = side === "left" ? "leftImage" : "rightImage";
    const size = dimension === "width"
      ? Math.min(Math.max(value, 60), 420)
      : Math.min(Math.max(value, 40), 320);

    setMatchPairs((prev) =>
      prev.map((pair, i) => {
        if (i !== index) return pair;
        const image = getMatchSideImage(pair, side);
        if (!image?.url) return pair;
        return {
          ...pair,
          [field]: {
            ...image,
            [dimension]: size,
          },
        };
      }),
    );
  };

  return (
    <div className="form-panel">
      <h4>Create {prettyType[type] || type}</h4>

      {type !== "match_column" && (
        <label className="field">
          Question Text
          <textarea
            rows={3}
            placeholder="Enter the question statement"
            value={questionText}
            onChange={(e) => setQuestionText(e.target.value)}
            disabled={isDisabled || isSubmitting}
          />
        </label>
      )}

      <label className="field">
        Marks
        <input
          type="number"
          min={1}
          value={marks}
          onChange={(e) => setMarks(e.target.value)}
          disabled={isDisabled || isSubmitting}
        />
      </label>

      {/* MCQ */}
      {type === "mcq" &&
        options.map((opt, i) => (
          <div className="inline-field" key={i}>
            <input
              type="text"
              placeholder={`Option ${String.fromCharCode(65 + i)}`}
              value={opt.text}
              onChange={(e) => {
                const newOptions = [...options];
                newOptions[i].text = e.target.value;
                setOptions(newOptions);
              }}
              disabled={isDisabled || isSubmitting}
            />

            <label className="radio-pill">
              <input
                type="radio"
                name="correct"
                checked={opt.isCorrect}
                onChange={() => {
                  const newOptions = options.map((o, index) => ({
                    ...o,
                    isCorrect: index === i,
                  }));
                  setOptions(newOptions);
                }}
                disabled={isDisabled || isSubmitting}
              />
              Correct
            </label>
          </div>
        ))}

      {type === "mcq" && (
        <button
          className="button ghost"
          type="button"
          onClick={() =>
            setOptions([...options, { text: "", isCorrect: false }])
          }
          disabled={isDisabled || isSubmitting}
        >
          Add Option
        </button>
      )}

      {/* True False */}
      {type === "true_false" && (
        <label className="field">
          Correct Answer
          <select
            value={correctAnswer}
            onChange={(e) => setCorrectAnswer(e.target.value)}
            disabled={isDisabled || isSubmitting}
          >
            <option value="">Select Answer</option>
            <option value="true">True</option>
            <option value="false">False</option>
          </select>
        </label>
      )}

      {/* Fill Blank */}
      {type === "fill_blank" && (
        <label className="field">
          Correct Answer
          <input
            type="text"
            placeholder="Correct answer"
            value={correctAnswer}
            onChange={(e) => setCorrectAnswer(e.target.value)}
            disabled={isDisabled || isSubmitting}
          />
        </label>
      )}

      {/* Match Column */}
      {type === "match_column" &&
        matchPairs.map((pair, i) => {
          const leftImage = getMatchSideImage(pair, "left");
          const rightImage = getMatchSideImage(pair, "right");
          return (
            <div className="match-inline-field" key={i}>
              <div className="match-side-input">
                <input
                  placeholder="Left text (optional if image added)"
                  value={pair.left}
                  onChange={(e) => updateMatchPair(i, "left", e.target.value)}
                  disabled={isDisabled || isSubmitting}
                />
                <div className="match-side-actions">
                  <button
                    className="button ghost"
                    type="button"
                    onClick={() =>
                      document.getElementById(`match-left-file-${i}`)?.click()
                    }
                    disabled={isDisabled || isSubmitting}
                  >
                    Import Left Image
                  </button>
                  {leftImage?.url && (
                    <button
                      className="button ghost"
                      type="button"
                      onClick={() => updateMatchPair(i, "leftImage", null)}
                      disabled={isDisabled || isSubmitting}
                    >
                      Remove Image
                    </button>
                  )}
                </div>
                <input
                  id={`match-left-file-${i}`}
                  type="file"
                  accept="image/*"
                  onChange={(event) =>
                    handleMatchSideImageImport(event, i, "left")
                  }
                  disabled={isDisabled || isSubmitting}
                  style={{ display: "none" }}
                />
                {leftImage?.url && (
                  <>
                    <img
                      src={leftImage.url}
                      alt={`Left item ${i + 1}`}
                      className="match-side-preview"
                      style={{
                        width: `${leftImage.width}px`,
                        height: `${leftImage.height}px`,
                      }}
                    />
                    <div className="match-size-row">
                      <label>
                        W
                        <input
                          type="number"
                          min={60}
                          max={420}
                          value={leftImage.width}
                          onChange={(e) =>
                            resizeMatchSideImage(i, "left", "width", e.target.value)
                          }
                          disabled={isDisabled || isSubmitting}
                        />
                      </label>
                      <label>
                        H
                        <input
                          type="number"
                          min={40}
                          max={320}
                          value={leftImage.height}
                          onChange={(e) =>
                            resizeMatchSideImage(i, "left", "height", e.target.value)
                          }
                          disabled={isDisabled || isSubmitting}
                        />
                      </label>
                    </div>
                  </>
                )}
              </div>

              <div className="match-side-input">
                <input
                  placeholder="Right text (optional if image added)"
                  value={pair.right}
                  onChange={(e) => updateMatchPair(i, "right", e.target.value)}
                  disabled={isDisabled || isSubmitting}
                />
                <div className="match-side-actions">
                  <button
                    className="button ghost"
                    type="button"
                    onClick={() =>
                      document.getElementById(`match-right-file-${i}`)?.click()
                    }
                    disabled={isDisabled || isSubmitting}
                  >
                    Import Right Image
                  </button>
                  {rightImage?.url && (
                    <button
                      className="button ghost"
                      type="button"
                      onClick={() => updateMatchPair(i, "rightImage", null)}
                      disabled={isDisabled || isSubmitting}
                    >
                      Remove Image
                    </button>
                  )}
                </div>
                <input
                  id={`match-right-file-${i}`}
                  type="file"
                  accept="image/*"
                  onChange={(event) =>
                    handleMatchSideImageImport(event, i, "right")
                  }
                  disabled={isDisabled || isSubmitting}
                  style={{ display: "none" }}
                />
                {rightImage?.url && (
                  <>
                    <img
                      src={rightImage.url}
                      alt={`Right item ${String.fromCharCode(65 + i)}`}
                      className="match-side-preview"
                      style={{
                        width: `${rightImage.width}px`,
                        height: `${rightImage.height}px`,
                      }}
                    />
                    <div className="match-size-row">
                      <label>
                        W
                        <input
                          type="number"
                          min={60}
                          max={420}
                          value={rightImage.width}
                          onChange={(e) =>
                            resizeMatchSideImage(i, "right", "width", e.target.value)
                          }
                          disabled={isDisabled || isSubmitting}
                        />
                      </label>
                      <label>
                        H
                        <input
                          type="number"
                          min={40}
                          max={320}
                          value={rightImage.height}
                          onChange={(e) =>
                            resizeMatchSideImage(i, "right", "height", e.target.value)
                          }
                          disabled={isDisabled || isSubmitting}
                        />
                      </label>
                    </div>
                  </>
                )}
              </div>
            </div>
          );
        })}

      {type === "match_column" && (
        <button
          className="button ghost"
          type="button"
          onClick={() =>
            setMatchPairs([
              ...matchPairs,
              { left: "", right: "", leftImage: null, rightImage: null },
            ])
          }
          disabled={isDisabled || isSubmitting}
        >
          Add Pair
        </button>
      )}

      {supportsImages && (
        <div className="field">
          Main Question Images
          <div className="image-row">
            <input
              type="text"
              placeholder="Paste image URL"
              value={mainImageUrl}
              onChange={(e) => setMainImageUrl(e.target.value)}
              disabled={isDisabled || isSubmitting}
            />
            <button
              className="button ghost"
              type="button"
              onClick={() =>
                addImageFromUrl(mainImageUrl, setMainImageUrl, setMainImages)
              }
              disabled={isDisabled || isSubmitting || !mainImageUrl.trim()}
            >
              Add URL
            </button>
            <button
              className="button ghost"
              type="button"
              onClick={() => mainFileInputRef.current?.click()}
              disabled={isDisabled || isSubmitting}
            >
              Import from System
            </button>
          </div>
          <input
            ref={mainFileInputRef}
            type="file"
            accept="image/*"
            multiple
            onChange={(event) => handleImageFileSelect(event, setMainImages)}
            disabled={isDisabled || isSubmitting}
            style={{ display: "none" }}
          />

          {mainImages.length > 0 && (
            <div className="image-list">
              {mainImages.map((img, i) => (
                <div key={`${img.url}-${i}`} className="image-list-item">
                  <span>Image {i + 1}</span>
                  <button
                    className="button ghost"
                    type="button"
                    onClick={() =>
                      setMainImages((prev) => prev.filter((_, idx) => idx !== i))
                    }
                    disabled={isDisabled || isSubmitting}
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* OR FIELD FOR SHORT/LONG */}
      {(type === "short" || type === "long") && (
        <>
          <label className="field">
            OR Question (Optional)
            <textarea
              rows={2}
              placeholder="Alternative question"
              value={orQuestion}
              onChange={(e) => setOrQuestion(e.target.value)}
              disabled={isDisabled || isSubmitting}
            />
          </label>

          <div className="field">
            OR Question Images
            <div className="image-row">
              <input
                type="text"
                placeholder="Paste image URL"
                value={orImageUrl}
                onChange={(e) => setOrImageUrl(e.target.value)}
                disabled={isDisabled || isSubmitting}
              />
              <button
                className="button ghost"
                type="button"
                onClick={() =>
                  addImageFromUrl(orImageUrl, setOrImageUrl, setOrImages)
                }
                disabled={isDisabled || isSubmitting || !orImageUrl.trim()}
              >
                Add URL
              </button>
              <button
                className="button ghost"
                type="button"
                onClick={() => orFileInputRef.current?.click()}
                disabled={isDisabled || isSubmitting}
              >
                Import from System
              </button>
            </div>
            <input
              ref={orFileInputRef}
              type="file"
              accept="image/*"
              multiple
              onChange={(event) => handleImageFileSelect(event, setOrImages)}
              disabled={isDisabled || isSubmitting}
              style={{ display: "none" }}
            />

            {orImages.length > 0 && (
              <div className="image-list">
                {orImages.map((img, i) => (
                  <div key={`${img.url}-${i}`} className="image-list-item">
                    <span>OR Image {i + 1}</span>
                    <button
                      className="button ghost"
                      type="button"
                      onClick={() =>
                        setOrImages((prev) => prev.filter((_, idx) => idx !== i))
                      }
                      disabled={isDisabled || isSubmitting}
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}

      {error && <p className="status error">{error}</p>}

      <div className="actions">
        <button
          className="button primary"
          onClick={handleSubmit}
          disabled={!canSubmit}
          type="button"
        >
          {isSubmitting ? "Saving..." : "Save"}
        </button>

        <button
          className="button ghost"
          onClick={close}
          disabled={isSubmitting}
          type="button"
        >
          Cancel
        </button>
      </div>
    </div>
  );
};

export default QuestionForm;
