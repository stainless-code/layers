import { useCallback, useState } from "react";

/** Remembers what had the focus, and gives it back when the dialog closes. */
export function useOpener() {
  const [opener] = useState(() => document.activeElement);

  return useCallback(
    (event: Event) => {
      event.preventDefault();
      if (opener instanceof HTMLElement) opener.focus();
    },
    [opener],
  );
}
