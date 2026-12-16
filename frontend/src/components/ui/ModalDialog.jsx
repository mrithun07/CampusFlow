import { useEffect, useId, useRef } from 'react';
import { X } from 'lucide-react';

export function ModalDialog({
  open,
  onClose,
  title,
  subtitle,
  children,
  maxWidthClass = 'max-w-2xl',
}) {
  const dialogRef = useRef(null);
  const pointerDownOutside = useRef(false);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  const isOutsideDialogBox = (event, dialog) => {
    const rect = dialog.getBoundingClientRect();
    return (
      event.clientX < rect.left ||
      event.clientX > rect.right ||
      event.clientY < rect.top ||
      event.clientY > rect.bottom
    );
  };

  const handleClose = () => {
    const dialog = dialogRef.current;
    if (dialog) dialog.returnValue = '';
    onClose?.();
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      className={`cf-dialog ${maxWidthClass}`}
      onClose={handleClose}
      onCancel={(event) => {
        event.preventDefault();
        handleClose();
      }}
      onPointerDown={(event) => {
        const dialog = dialogRef.current;
        pointerDownOutside.current = dialog ? isOutsideDialogBox(event, dialog) : false;
      }}
      onPointerUp={(event) => {
        const dialog = dialogRef.current;
        if (pointerDownOutside.current && dialog && isOutsideDialogBox(event, dialog)) {
          handleClose();
        }
        pointerDownOutside.current = false;
      }}
    >
      <div className="flex max-h-[88dvh] flex-col overflow-hidden rounded-3xl border border-blue-100 bg-white/95 shadow-2xl shadow-blue-900/15 backdrop-blur-xl">
        <div className="flex items-start justify-between gap-4 border-b border-slate-200/80 bg-[#F8FAFF] px-6 py-4">
          <div className="min-w-0">
            <h2 id={titleId} className="text-lg font-bold tracking-tight text-[#0F1E3D]">
              {title}
            </h2>
            {subtitle && <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close dialog"
            className="rounded-xl p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-[#0F1E3D] focus-visible:outline-2 focus-visible:outline-blue-600"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
        <div className="overflow-y-auto px-6 py-5 text-[#334155]">{children}</div>
      </div>
    </dialog>
  );
}
