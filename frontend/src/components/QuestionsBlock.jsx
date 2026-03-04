import { useEffect, useMemo, useRef, useState } from "react";
import api from "../api/axios";
import FillBlank from "./questionsTypes/FillBlanks.jsx";
import MatchColumn from "./questionsTypes/MatchColumn.jsx";
import MCQ from "./questionsTypes/MCQ.jsx";
import TrueFalse from "./questionsTypes/TrueFlase.jsx";

const labelByType = {
  mcq: "MCQ",
  true_false: "True/False",
  fill_blank: "Fill in the Blanks",
  match_column: "Match the Column",
  very_short: "Very Short",
  short: "Short",
  long: "Long",
};

const typesWithDraggableImages = new Set([
  "match_column",
  "very_short",
  "short",
  "long",
]);

const clamp = (value, min, max) => Math.min(Math.max(value, min), max);
const toRoman = (n) => {
  const romans = ["i", "ii", "iii", "iv", "v", "vi", "vii", "viii", "ix", "x"];
  return romans[n - 1] || String(n);
};

const QuestionBlock = ({ question, romanNumber }) => {
  const mainStageRef = useRef(null);
  const orStageRef = useRef(null);
  const actionRef = useRef(null);
  const saveTimerRef = useRef(null);
  const [images, setImages] = useState(question.images || []);
  const [orImages, setOrImages] = useState(question.orImages || []);

  useEffect(() => {
    setImages(question.images || []);
  }, [question.images]);

  useEffect(() => {
    setOrImages(question.orImages || []);
  }, [question.orImages]);

  useEffect(() => {
    return () => {
      if (saveTimerRef.current) {
        clearTimeout(saveTimerRef.current);
      }
    };
  }, []);

  const titleText = question.questionText;
  const showQuestionTitle = !(
    question.type === "match_column" && !question.questionText?.trim()
  );

  const canDragMainImages =
    typesWithDraggableImages.has(question.type) && images.length > 0;
  const canDragOrImages =
    typesWithDraggableImages.has(question.type) && orImages.length > 0;

  const getStageHeight = (list, enabled) => {
    if (!enabled) return 0;

    const maxBottom = list.reduce((acc, img) => {
      const y = Number(img?.y || 0);
      const height = Number(img?.height || 120);
      return Math.max(acc, y + height);
    }, 0);

    return Math.max(80, Math.ceil(maxBottom + 8));
  };

  const mainStageHeight = useMemo(
    () => getStageHeight(images, canDragMainImages),
    [canDragMainImages, images],
  );
  const orStageHeight = useMemo(
    () => getStageHeight(orImages, canDragOrImages),
    [canDragOrImages, orImages],
  );

  const saveImagePositions = (nextImages, field) => {
    if (!question._id) return;

    if (saveTimerRef.current) {
      clearTimeout(saveTimerRef.current);
    }

    saveTimerRef.current = setTimeout(() => {
      void api.patch(`/questions/${question._id}`, {
        [field]: nextImages,
      });
    }, 220);
  };

  const startMouseAction = (action, stageRef, setImagesState) => {
    actionRef.current = action;

    const onMove = (moveEvent) => {
      if (!stageRef.current || !actionRef.current) return;
      const currentAction = actionRef.current;
      const rect = stageRef.current.getBoundingClientRect();

      if (currentAction.mode === "drag") {
        const maxX = Math.max(0, rect.width - currentAction.width);
        const x = clamp(
          moveEvent.clientX - rect.left - currentAction.offsetX,
          0,
          maxX,
        );
        const y = Math.max(
          0,
          moveEvent.clientY - rect.top - currentAction.offsetY,
        );

        setImagesState((prev) =>
          prev.map((img, i) =>
            i === currentAction.index ? { ...img, x, y } : img,
          ),
        );
        return;
      }

      const dx = moveEvent.clientX - currentAction.startClientX;
      const dy = moveEvent.clientY - currentAction.startClientY;
      const maxWidth = Math.max(80, rect.width - currentAction.x);
      const width = clamp(currentAction.startWidth + dx, 80, maxWidth);
      const height = clamp(currentAction.startHeight + dy, 60, 1200);

      setImagesState((prev) =>
        prev.map((img, i) =>
          i === currentAction.index ? { ...img, width, height } : img,
        ),
      );
    };

    const onUp = () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
      actionRef.current = null;

      setImagesState((prev) => {
        saveImagePositions(prev, action.field);
        return prev;
      });
    };

    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
  };

  const getImageContext = (field) => {
    if (field === "orImages") {
      return {
        stageRef: orStageRef,
        list: orImages,
        setList: setOrImages,
      };
    }
    return {
      stageRef: mainStageRef,
      list: images,
      setList: setImages,
    };
  };

  const handleImageMouseDown = (event, index, field) => {
    const { stageRef, list, setList } = getImageContext(field);
    if (!stageRef.current || event.button !== 0) return;

    const stageRect = stageRef.current.getBoundingClientRect();
    const current = list[index];
    const width = current?.width || 180;
    const height = current?.height || 120;

    startMouseAction(
      {
        mode: "drag",
        field,
        index,
        offsetX: event.clientX - stageRect.left - (current?.x || 0),
        offsetY: event.clientY - stageRect.top - (current?.y || 0),
        width,
        height,
      },
      stageRef,
      setList,
    );
  };

  const handleResizeMouseDown = (event, index, field) => {
    const { stageRef, list, setList } = getImageContext(field);
    if (!stageRef.current || event.button !== 0) return;
    event.stopPropagation();

    const current = list[index] || {};
    startMouseAction(
      {
        mode: "resize",
        field,
        index,
        x: Number(current.x || 0),
        startWidth: Number(current.width || 180),
        startHeight: Number(current.height || 120),
        startClientX: event.clientX,
        startClientY: event.clientY,
      },
      stageRef,
      setList,
    );
  };

  const hasOrContent = Boolean(question.orQuestion?.trim()) || canDragOrImages;

  const renderImageStage = (list, stageRef, stageHeight, field, prefix) => (
    <div className="question-image-wrap">
      <div
        className="question-image-stage"
        ref={stageRef}
        style={{ height: `${stageHeight}px` }}
      >
        {list.map((img, index) => {
          const width = img.width || 180;
          const height = img.height || 120;
          return (
            <div
              className="question-image-node"
              key={`${field}-${img.url}-${index}`}
              onMouseDown={(event) => handleImageMouseDown(event, index, field)}
              style={{
                width,
                height,
                left: img.x || 0,
                top: img.y || 0,
              }}
            >
              <img
                alt={`${prefix} ${romanNumber} visual ${index + 1}`}
                className="question-image"
                draggable={false}
                src={img.url}
              />
              <button
                aria-label={`Resize image ${index + 1}`}
                className="image-resize-handle"
                onMouseDown={(event) => handleResizeMouseDown(event, index, field)}
                type="button"
              />
            </div>
          );
        })}
      </div>
    </div>
  );

  return (
    <article className="question-card">
      {showQuestionTitle && (
        <p className="question-title">
          <strong className="question-text">
            <span className="question-serial">{toRoman(romanNumber)})</span>
            <span className="question-main-text">
              {titleText || (labelByType[question.type] || question.type)}
            </span>
          </strong>
        </p>
      )}

      {question.type === "mcq" && <MCQ question={question} />}
      {question.type === "true_false" && <TrueFalse />}
      {question.type === "fill_blank" && <FillBlank />}
      {question.type === "match_column" && <MatchColumn question={question} />}

      {canDragMainImages &&
        renderImageStage(
          images,
          mainStageRef,
          mainStageHeight,
          "images",
          "Question",
        )}

      {(question.type === "very_short" ||
        question.type === "short" ||
        question.type === "long") &&
        hasOrContent && (
          <div className="descriptive-block">
            <div className="or-divider">(OR)</div>
            {question.orQuestion && (
              <div className="or-question">{question.orQuestion}</div>
            )}
            {canDragOrImages &&
              renderImageStage(
                orImages,
                orStageRef,
                orStageHeight,
                "orImages",
                "OR Question",
              )}
          </div>
        )}
    </article>
  );
};

export default QuestionBlock;
