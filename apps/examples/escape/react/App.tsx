import {
  layerOptions,
  StackOutlet,
  StackProvider,
  useLayer,
} from "@stainless-code/react-layers";
import type { LayerComponentProps } from "@stainless-code/react-layers";
import type { ReactNode } from "react";

import { Modal } from "./Modal";
import { OwnDialog } from "./OwnDialog";

interface Card {
  number: number;
  isOwn: boolean;
}

function CardDialog({ call, payload }: LayerComponentProps<Card>): ReactNode {
  const next = useLayer(card);
  const Dialog = payload.isOwn ? OwnDialog : Modal;

  return (
    <Dialog title={`Card ${payload.number}`} onClose={() => void call.end()}>
      <label>
        Note <input />
      </label>
      <button
        onClick={() =>
          void next.open({ ...payload, number: payload.number + 1 })
        }
      >
        One more
      </button>
    </Dialog>
  );
}

const card = layerOptions({ key: ["card"], component: CardDialog });

function Page() {
  const { open } = useLayer(card);

  return (
    <>
      <button onClick={() => void open({ number: 1, isOwn: false })}>
        With the dialog element
      </button>
      <button onClick={() => void open({ number: 1, isOwn: true })}>
        With a dialog of your own
      </button>
    </>
  );
}

export default function App() {
  return (
    <StackProvider>
      <Page />
      <StackOutlet />
    </StackProvider>
  );
}
