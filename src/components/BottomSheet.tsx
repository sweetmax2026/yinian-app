import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { Icon } from './Icon';

export function BottomSheet({ titleId, className, onDismiss, children }: {
  titleId: string;
  className?: string;
  onDismiss: () => void;
  children: ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);

  useLayoutEffect(() => {
    const panel = dialog.current!;
    const opener = document.activeElement;
    const overflow = document.body.style.overflow;
    panel.showModal();
    panel.querySelector<HTMLElement>('[data-sheet-focus]')?.focus({ preventScroll: true });
    document.body.style.overflow = 'hidden';
    return () => {
      panel.close();
      document.body.style.overflow = overflow;
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus({ preventScroll: true });
    };
  }, []);

  return (
    <dialog ref={dialog} className={`bottom-sheet glass ${className ?? ''}`} aria-labelledby={titleId}
      onCancel={(event) => { event.preventDefault(); onDismiss(); }}
      onClick={(event) => {
        if (event.target !== event.currentTarget) return;
        const { left, right, top, bottom } = event.currentTarget.getBoundingClientRect();
        if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) onDismiss();
      }}>
      {children}
    </dialog>
  );
}

export function SheetHeading({ id, children, closeLabel, onClose }: {
  id: string;
  children: ReactNode;
  closeLabel: string;
  onClose: () => void;
}) {
  return (
    <header className="sheet-heading">
      <h2 id={id} data-sheet-focus tabIndex={-1}>{children}</h2>
      <button type="button" className="icon-button" aria-label={closeLabel} onClick={onClose}><Icon name="close" /></button>
    </header>
  );
}
