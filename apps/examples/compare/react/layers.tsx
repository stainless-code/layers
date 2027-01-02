import {
  createLayer,
  LayerClient,
  layerOptions,
  StackOutlet,
  StackProvider,
} from "@stainless-code/react-layers";
import type { LayerComponentProps } from "@stainless-code/react-layers";

import { Question } from "./Question";

function Confirm({
  call,
  payload,
}: LayerComponentProps<{ title: string }, boolean>) {
  return (
    <Question title={payload.title} onAnswer={(ok) => void call.end(ok)} />
  );
}

const client = new LayerClient();
const confirm = createLayer(
  layerOptions({ key: ["confirm"], component: Confirm }),
  client,
);

export const ask = (title: string): Promise<boolean> => confirm.open({ title });

export const Root = () => (
  <StackProvider client={client}>
    <StackOutlet />
  </StackProvider>
);
