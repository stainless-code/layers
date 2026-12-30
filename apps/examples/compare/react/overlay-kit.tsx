import { overlay, OverlayProvider } from "overlay-kit";

import { Question } from "./Question";

export const ask = (title: string): Promise<boolean> =>
  overlay.openAsync<boolean>(({ close, unmount }) => (
    <Question
      title={title}
      onAnswer={(ok) => {
        close(ok);
        unmount();
      }}
    />
  ));

export const Root = () => <OverlayProvider />;
