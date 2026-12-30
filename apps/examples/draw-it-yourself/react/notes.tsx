import { layerOptions, useStackHandles } from "@stainless-code/react-layers";
import type { LayerState } from "@stainless-code/react-layers";

export const note = layerOptions<{ text: string }>({
  stack: "notes",
  key: ["note"],
});

/** Shows the three newest notes, and says how many are behind them. */
export function Notes() {
  const { states, getCall } = useStackHandles("notes");
  const notes = states as LayerState<{ text: string }>[];
  const older = Math.max(0, notes.length - 3);

  return (
    <div className="toasts" aria-live="polite">
      {older > 0 && <p>{older} more</p>}
      {notes.slice(-3).map((state) => (
        <div className="toast" key={state.id}>
          {state.payload.text}
          <button onClick={() => void getCall(state).end(undefined)}>
            Close
          </button>
        </div>
      ))}
    </div>
  );
}
