import { useEffect, useRef } from "react";
import type { ReactNode } from "react";

interface OwnDialogProps {
  title: string;
  onClose: () => void;
  children: ReactNode;
}

export function OwnDialog({ title, onClose, children }: OwnDialogProps) {
  const dialog = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    dialog.current?.focus();
    return () => opener?.focus();
  }, []);

  return (
    <div
      ref={dialog}
      role="dialog"
      aria-modal="true"
      aria-label={title}
      tabIndex={-1}
      onKeyDown={(event) => {
        if (event.key !== "Escape") return;
        // The dialog below must not hear it, too.
        event.stopPropagation();
        if (event.repeat || event.nativeEvent.isComposing) return;
        onClose();
      }}
    >
      {children}
    </div>
  );
}
