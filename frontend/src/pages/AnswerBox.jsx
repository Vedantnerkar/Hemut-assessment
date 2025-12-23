import { useState, useEffect } from "react";

export default function AnswerBox({ onSubmit, existingAnswer }) {
  const [text, setText] = useState("");

  useEffect(() => {
    if (existingAnswer) {
      setText(existingAnswer);
    }
  }, [existingAnswer]);

  return (
    <div style={{ marginTop: "6px" }}>
      <textarea
        rows={2}
        style={{ width: "100%", padding: "4px" }}
        placeholder="Write answer..."
        value={text}
        onChange={e => setText(e.target.value)}
      />
      <button
        style={{ marginTop: "4px" }}
        onClick={() => onSubmit(text)}
      >
        Save Answer
      </button>
    </div>
  );
}
