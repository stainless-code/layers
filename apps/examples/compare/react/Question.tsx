import { useId, useLayoutEffect, useRef } from "react";

interface QuestionProps {
  title: string;
  onAnswer: (ok: boolean) => void;
}

/** The dialog itself, the same for all four. It isn't in the sizes. */
export function Question({ title, onAnswer }: QuestionProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const id = useId();

  useLayoutEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);

  return (
    <dialog
      ref={dialog}
      aria-labelledby={id}
      onCancel={(event) => {
        event.preventDefault();
        onAnswer(false);
      }}
    >
      <h2 id={id}>{title}</h2>
      <button onClick={() => onAnswer(false)}>Keep it</button>
      <button onClick={() => onAnswer(true)}>Delete</button>
    </dialog>
  );
}
