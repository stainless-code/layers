import { layerOptions } from "@stainless-code/layers";
import type { LayerCallContext } from "@stainless-code/layers";

interface Question {
  title: string;
  action: string;
}

function confirmDialog(
  call: LayerCallContext<Question, boolean>,
  payload: Question,
) {
  const dialog = document.createElement("dialog");
  dialog.ariaLabel = payload.title;
  dialog.addEventListener("cancel", (event) => {
    event.preventDefault();
    void call.end(false);
  });

  const title = document.createElement("h2");
  title.textContent = payload.title;
  const keep = document.createElement("button");
  keep.textContent = "Keep it";
  keep.addEventListener("click", () => void call.end(false));
  const go = document.createElement("button");
  go.textContent = payload.action;
  go.addEventListener("click", () => void call.end(true));

  dialog.append(title, keep, go);
  return dialog;
}

export const confirm = layerOptions<Question, boolean>({
  key: ["confirm"],
  component: confirmDialog,
});
