import React, { useEffect, useLayoutEffect, useRef } from 'react';

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(', ');

function isElementDisabled(element: HTMLElement): boolean {
  if (element.hasAttribute('disabled')) return true;
  if (element.getAttribute('aria-disabled') === 'true') return true;
  return 'disabled' in element && Boolean((element as HTMLButtonElement).disabled);
}

function getFocusableElements(container: HTMLElement): HTMLElement[] {
  const candidates = container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR);
  const focusables: HTMLElement[] = [];
  for (const el of candidates) {
    if (isElementDisabled(el)) continue;
    if (el.getClientRects().length === 0) continue;
    const style = window.getComputedStyle(el);
    if (style.visibility === 'hidden' || style.display === 'none') continue;
    focusables.push(el);
  }
  return focusables;
}

export interface AccessibleDialogProps {
  isOpen: boolean;
  onClose?: () => void;
  ariaLabelledBy: string;
  ariaDescribedBy?: string;
  dismissible?: boolean;
  closeOnBackdropClick?: boolean;
  position?: 'center' | 'bottom';
  backdropClassName?: string;
  className?: string;
  contentKey?: string;
  children: React.ReactNode;
}

export function AccessibleDialog({
  isOpen,
  onClose,
  ariaLabelledBy,
  ariaDescribedBy,
  dismissible = true,
  closeOnBackdropClick,
  position = 'center',
  backdropClassName = 'backdrop:bg-black/60 backdrop:backdrop-blur-sm',
  className = '',
  contentKey,
  children,
}: AccessibleDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const onCloseRef = useRef(onClose);
  const dismissibleRef = useRef(dismissible);

  onCloseRef.current = onClose;
  dismissibleRef.current = dismissible;

  const canCloseOnBackdrop = closeOnBackdropClick ?? dismissible;

  useLayoutEffect(() => {
    if (!isOpen) return;
    const dialog = dialogRef.current;
    if (!dialog) return;

    const activeElement = document.activeElement;
    if (activeElement instanceof HTMLElement && !dialog.contains(activeElement)) {
      previousFocusRef.current = activeElement;
    }

    if (!dialog.open) {
      dialog.showModal();
    }

    return () => {
      if (dialog.open) {
        dialog.close();
      }
      const prev = previousFocusRef.current;
      previousFocusRef.current = null;
      if (prev && prev.isConnected && !isElementDisabled(prev)) {
        prev.focus();
      }
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const dialog = dialogRef.current;
    if (!dialog || !dialog.open) return;

    const focusables = getFocusableElements(dialog);
    if (focusables.length > 0) {
      focusables[0].focus();
    } else {
      dialog.focus();
    }
  }, [isOpen, contentKey]);

  useEffect(() => {
    if (!isOpen) return;
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleCancel = (event: Event) => {
      event.preventDefault();
      if (dismissibleRef.current) {
        onCloseRef.current?.();
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !dismissibleRef.current) {
        event.preventDefault();
        return;
      }

      if (event.key === 'Tab') {
        const focusables = getFocusableElements(dialog);
        if (focusables.length === 0) {
          event.preventDefault();
          dialog.focus();
          return;
        }
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        const active = document.activeElement;
        if (event.shiftKey) {
          if (active === first || active === dialog || !dialog.contains(active)) {
            event.preventDefault();
            last.focus();
          }
        } else if (active === last || !dialog.contains(active)) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    dialog.addEventListener('cancel', handleCancel);
    dialog.addEventListener('keydown', handleKeyDown);
    return () => {
      dialog.removeEventListener('cancel', handleCancel);
      dialog.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const handleBackdropClick = (event: React.MouseEvent<HTMLDialogElement>) => {
    if (
      dismissible &&
      canCloseOnBackdrop &&
      event.target === dialogRef.current
    ) {
      onCloseRef.current?.();
    }
  };

  const positionClassName =
    position === 'bottom' ? 'm-0 mt-auto max-w-none' : 'm-auto';

  return (
    <dialog
      ref={dialogRef}
      tabIndex={-1}
      aria-labelledby={ariaLabelledBy}
      aria-describedby={ariaDescribedBy}
      onClick={handleBackdropClick}
      className={`${positionClassName} p-0 border-0 bg-transparent text-inherit max-h-none overflow-visible focus:outline-none ${backdropClassName} ${className}`}
    >
      {children}
    </dialog>
  );
}
