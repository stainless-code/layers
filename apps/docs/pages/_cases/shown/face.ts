import type { Question } from "./layers";

/** Draws the question, and gives the answer to `end`. */
export type Face = (
  question: Question,
  end: (answer: boolean) => void,
) => HTMLElement;
