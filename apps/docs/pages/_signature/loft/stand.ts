/** From what Layers holds to what hangs where. The server and the browser use the same. */
import { CUES, settled } from "../../_home/cues";
import type { CueState } from "../../_home/cues";
import type { Height, Stand } from "./model";

const HEIGHTS: Record<CueState["is"], Height> = {
  closed: "up",
  leaving: "up",
  "in line": "ready",
  open: "down",
};

/** The code of a line as it stands in the edge of the page. */
export const lineOf = (
  states: readonly CueState[],
  line: number,
): { file: string; code: string; value?: string } => {
  const { file, code } = CUES[line]!;
  const { got, percent } = states[line]!;
  if (got) {
    const [before, value] = settled(CUES[line]!, got.value);
    return { file, code: before, value };
  }
  return { file, code: code.replace("percent", `percent: ${percent}`) };
};

export const standOf = (
  states: readonly CueState[],
  line: number,
  answer?: string,
): Stand => {
  const [cloth, plate, gauge, gate] = states.map(({ is }) => HEIGHTS[is]);
  const user = states[3]!.got?.value;
  return {
    hangs: [cloth!, plate!, gauge!, gate!],
    percent: states[2]!.percent,
    line: lineOf(states, line),
    ...(answer !== undefined && { answer }),
    ...(typeof user === "string" && { user }),
  };
};

/** At the end of each line of code. */
export const wordsFor = (
  { got, is, percent }: CueState,
  line: number,
): string => {
  if (got) return `= ${settled(CUES[line]!, got.value)[1]}`;
  if (is === "in line") return "in line";
  if (is === "leaving") return "goes up";
  if (is === "closed") return "run";
  return line === 0 ? "open" : line === 2 ? `${percent} %` : "waits";
};
