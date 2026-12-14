"use client";

import { type ReactNode, useEffect, useId, useRef } from "react";

export function ConfirmationDialog({
  open,
  title,
  children,
  confirmLabel,
  onConfirm,
  onClose,
  busy = false,
}: {
  open: boolean;
  title: string;
  children?: ReactNode;
  confirmLabel: string;
  onConfirm: () => void;
  onClose: () => void;
  busy?: boolean;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || dialog.open === open) return;
    if (open) {
      dialog.showModal();
      cancelRef.current?.focus();
    } else {
      dialog.close();
    }
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      aria-describedby={children ? descriptionId : undefined}
      onCancel={event => {
        event.preventDefault();
        if (!busy) onClose();
      }}
      className="asrt-panel m-auto w-[calc(100%_-_2rem)] max-w-md p-6 text-asrt-text backdrop:bg-black/70"
    >
      <h2 id={titleId} className="font-display text-3xl font-semibold leading-tight">{title}</h2>
      {children && <div id={descriptionId} className="mt-2 text-sm text-asrt-muted">{children}</div>}
      <div className="mt-6 flex flex-wrap justify-end gap-2">
        <button ref={cancelRef} type="button" onClick={onClose} disabled={busy} className="asrt-button asrt-button--secondary">
          Cancel
        </button>
        <button type="button" onClick={onConfirm} disabled={busy} aria-busy={busy} className="asrt-button asrt-button--danger">
          {busy ? "Working…" : confirmLabel}
        </button>
      </div>
    </dialog>
  );
}
