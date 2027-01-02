import { createLayer, LayerClient, layerOptions } from "@stainless-code/layers";

export interface Question {
  title: string;
  text: string;
}
export interface Export {
  month: string;
  done: number;
  total: number;
  file?: { name: string; url: string; size: number };
  isHidden?: boolean;
}
export interface Undo {
  text: string;
  time: number;
}

/** How long something takes to leave. The styles move it in this time. */
const exitingDelay = 260;
export const client = new LayerClient();

export const confirm = createLayer(
  layerOptions<Question, boolean>({
    key: ["confirm"],
    stack: "questions",
    exitingDelay,
  }),
  client,
);
export const card = createLayer(
  layerOptions<Export, void>({ key: ["export"], stack: "work", exitingDelay }),
  client,
);
export const undo = createLayer(
  layerOptions<Undo, boolean>({ key: ["undo"], stack: "toasts", exitingDelay }),
  client,
);
