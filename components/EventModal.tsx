import React, { useCallback, useEffect, useId, useRef, useState } from 'react';
import { Clock, Dice1, Dice2, Dice3, Dice4, Dice5, Dice6, Pause, Play } from 'lucide-react';
import { EventKey, Language } from '../types/index';
import { GAME_EVENTS } from '../gameConfig/events';
import { TRANSLATIONS } from '../gameConfig/i18n/translations';
import { AccessibleHintText } from './AccessiblePrimitives';
import { AccessibleDialog } from './AccessibleDialog';

interface EventModalProps {
  isOpen: boolean;
  type: 'DICE' | 'EVENT' | 'MANUAL_INPUT';
  eventKey?: EventKey;
  rollValue?: number;
  onClose: () => void;
  onManualSelect?: (val: number) => void;
  language: Language;
  autoCloseModals?: boolean;
}

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

const getInitialSeconds = (type: EventModalProps['type']): number | null => {
  if (type === 'DICE') return 2;
  if (type === 'EVENT') return 10;
  return null;
};

export function EventModal({
  isOpen,
  type,
  eventKey,
  rollValue,
  onClose,
  onManualSelect,
  language,
  autoCloseModals = true,
}: EventModalProps) {
  const t = TRANSLATIONS[language];
  const titleId = useId();
  const descId = useId();

  const dialogRef = useRef<HTMLDivElement | null>(null);
  const primaryActionRef = useRef<HTMLButtonElement | null>(null);
  const previousActiveElementRef = useRef<HTMLElement | null>(null);
  const wasOpenRef = useRef(false);
  const hasClosedRef = useRef(false);

  const [remainingSeconds, setRemainingSeconds] = useState<number | null>(() =>
    isOpen ? getInitialSeconds(type) : null
  );
  const [isPaused, setIsPaused] = useState<boolean>(!autoCloseModals);

  const safeClose = useCallback(() => {
    if (hasClosedRef.current) return;
    hasClosedRef.current = true;
    onClose();
  }, [onClose]);

  // Reset double-close guard and countdown whenever modal opens or transitions content
  useEffect(() => {
    if (!isOpen) {
      setRemainingSeconds(null);
      return;
    }
    hasClosedRef.current = false;
    setRemainingSeconds(getInitialSeconds(type));
    setIsPaused(!autoCloseModals);
  }, [isOpen, type, eventKey, rollValue, autoCloseModals]);

  // Capture previously focused element on open and restore focus on close
  useEffect(() => {
    if (isOpen && !wasOpenRef.current) {
      previousActiveElementRef.current = document.activeElement as HTMLElement | null;
      wasOpenRef.current = true;
    } else if (!isOpen && wasOpenRef.current) {
      wasOpenRef.current = false;
      const target = previousActiveElementRef.current;
      previousActiveElementRef.current = null;
      if (target && target.isConnected && typeof target.focus === 'function') {
        target.focus();
      }
    }
  }, [isOpen]);

  // Restore focus on unmount if modal unmounts while open
  useEffect(() => {
    return () => {
      if (wasOpenRef.current) {
        wasOpenRef.current = false;
        const target = previousActiveElementRef.current;
        previousActiveElementRef.current = null;
        if (target && target.isConnected && typeof target.focus === 'function') {
          target.focus();
        }
      }
    };
  }, []);

  // Move focus into the modal when opened or when switching modal type
  useEffect(() => {
    if (!isOpen) return;
    const focusTarget = primaryActionRef.current || dialogRef.current;
    if (focusTarget && typeof focusTarget.focus === 'function') {
      focusTarget.focus();
    }
  }, [isOpen, type, eventKey, rollValue]);

  // Keyboard handling: Escape to dismiss, Tab/Shift+Tab focus trap
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        safeClose();
        return;
      }

      if (event.key === 'Tab' && dialogRef.current) {
        const focusables = Array.from(
          dialogRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)
        ).filter((el) => el.offsetParent !== null || el === document.activeElement);

        if (focusables.length === 0) {
          event.preventDefault();
          dialogRef.current.focus();
          return;
        }

        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        const active = document.activeElement as HTMLElement | null;

        if (event.shiftKey) {
          if (!active || active === first || !dialogRef.current.contains(active)) {
            event.preventDefault();
            last.focus();
          }
        } else {
          if (!active || active === last || !dialogRef.current.contains(active)) {
            event.preventDefault();
            first.focus();
          }
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, safeClose]);

  // Countdown timer with pause/resume and autoCloseModals opt-out
  useEffect(() => {
    if (!isOpen || (type !== 'DICE' && type !== 'EVENT')) return;
    if (!autoCloseModals || isPaused || remainingSeconds === null) return;

    const timer = setTimeout(() => {
      if (remainingSeconds <= 1) {
        safeClose();
      } else {
        setRemainingSeconds(remainingSeconds - 1);
      }
    }, 1000);

    return () => clearTimeout(timer);
  }, [isOpen, type, autoCloseModals, isPaused, remainingSeconds, safeClose]);

  if (!isOpen) return null;

  const displaySeconds = remainingSeconds ?? getInitialSeconds(type) ?? 0;
  const timerStatusText = isPaused
    ? t.modal_timer_paused
    : t.modal_closing_in.replace('{seconds}', String(displaySeconds));

  const renderTimerBar = () => {
    if (!autoCloseModals) return null;
    return (
      <div
        className="w-full mb-5 flex items-center justify-between gap-3 py-0.5"
        data-purpose="timer-control-bar"
      >
        <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
          <Clock size={16} className="shrink-0" aria-hidden="true" />
          <span className="font-mono text-xs font-medium" aria-live="off" data-purpose="timer-countdown">
            {timerStatusText}
          </span>
        </div>
        <button
          type="button"
          onClick={() => setIsPaused((prev) => !prev)}
          aria-pressed={isPaused}
          data-purpose="pause-timer-button"
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 dark:border-slate-300 bg-slate-100 dark:bg-slate-700 px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-white transition-colors hover:bg-slate-200 dark:hover:bg-slate-600 focus:outline-none focus:ring-2 focus:ring-cyan-400 focus:ring-offset-1"
        >
          {isPaused ? (
            <Play size={12} className="shrink-0 fill-current" aria-hidden="true" />
          ) : (
            <Pause size={12} className="shrink-0 fill-current" aria-hidden="true" />
          )}
          <span>{isPaused ? t.modal_resume : t.modal_pause}</span>
        </button>
      </div>
    );
  };

  if (type === 'MANUAL_INPUT') {
    const DiceIcons = [Dice1, Dice2, Dice3, Dice4, Dice5, Dice6];
    return (
      <AccessibleDialog
        isOpen={isOpen}
        onClose={onClose}
        ariaLabelledBy={titleId}
        ariaDescribedBy={descId}
        contentKey={type}
        backdropClassName="backdrop:bg-black/60 backdrop:backdrop-blur-sm"
        className="w-full max-w-sm p-4 animate-in fade-in duration-200"
      >
        <div
          ref={dialogRef}
          tabIndex={-1}
          onClick={(e) => e.stopPropagation()}
          data-purpose="manual-input-modal-card"
          className="bg-white dark:bg-slate-800 p-6 sm:p-8 rounded-3xl shadow-2xl border-4 border-slate-900 dark:border-slate-500 max-w-sm w-full max-h-[90dvh] overflow-y-auto"
        >
          <h2 id={titleId} className="text-2xl font-display uppercase mb-6 text-slate-900 dark:text-white text-center">
            {t.modal_enter_dice_title}
          </h2>
          <div className="grid grid-cols-3 gap-4">
            {DiceIcons.map((Icon, idx) => (
              <button
                key={idx}
                ref={idx === 0 ? primaryActionRef : undefined}
                type="button"
                onClick={() => onManualSelect?.(idx + 1)}
                className="flex flex-col items-center gap-2 p-4 rounded-xl border-2 hover:bg-blue-50 dark:hover:bg-slate-700 transition-all border-slate-200 dark:border-slate-700 hover:border-blue-500 focus:outline-none focus:ring-2 focus:ring-cyan-400 focus:ring-offset-2 text-slate-900 dark:text-white"
              >
                <Icon size={48} className="text-blue-600 dark:text-blue-400" aria-hidden="true" />
                <span className="font-bold text-xl text-slate-900 dark:text-white">{idx + 1}</span>
              </button>
            ))}
          </div>
          <AccessibleHintText id={descId} className="mt-6 text-center text-xs uppercase font-bold tracking-widest">
            {t.select_value}
          </AccessibleHintText>
        </div>
      </AccessibleDialog>
    );
  }

  if (type === 'DICE' && rollValue) {
    const DiceIcon = [Dice1, Dice2, Dice3, Dice4, Dice5, Dice6][rollValue - 1] || Dice6;
    return (
      <AccessibleDialog
        isOpen={isOpen}
        onClose={onClose}
        ariaLabelledBy={titleId}
        contentKey={type}
        backdropClassName="backdrop:bg-slate-950/55 backdrop:backdrop-blur-sm"
        className="p-4 animate-in fade-in duration-200"
      >
        <div
          ref={dialogRef}
          tabIndex={-1}
          onClick={(e) => e.stopPropagation()}
          data-purpose="dice-modal-card"
          className="bg-white dark:bg-slate-800 p-6 sm:p-8 rounded-[20px] shadow-2xl border-[3px] border-slate-900 dark:border-slate-400 max-w-[380px] w-full max-h-[90dvh] overflow-y-auto transform scale-100 animate-in zoom-in-95 duration-300 flex flex-col items-center text-center"
        >
          <h2 id={titleId} className="text-2xl font-display uppercase mb-4 text-slate-900 dark:text-white">
            {t.modal_you_rolled}
          </h2>
          <div className="text-blue-600 dark:text-blue-400 animate-bounce">
            <DiceIcon size={96} aria-hidden="true" />
          </div>
          <div className="text-6xl font-black font-mono mt-4 mb-6 text-slate-900 dark:text-white">
            {rollValue}
          </div>
          {renderTimerBar()}
          <button
            ref={primaryActionRef}
            type="button"
            onClick={safeClose}
            data-purpose="continue-button"
            className="w-full rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-200 py-3.5 text-sm font-bold uppercase tracking-wider text-white dark:text-slate-900 transition-colors focus:outline-none focus:ring-2 focus:ring-cyan-400 focus:ring-offset-2 focus:ring-offset-white dark:focus:ring-offset-slate-800"
          >
            {t.modal_continue}
          </button>
          <p className="mt-3.5 text-center text-xs text-slate-500 dark:text-slate-400">
            {t.modal_keyboard_hint}
          </p>
        </div>
      </AccessibleDialog>
    );
  }

  if (type === 'EVENT' && eventKey && GAME_EVENTS[eventKey]) {
    const event = GAME_EVENTS[eventKey]!;
    const Illustration = event.Illustration;
    const borderColorClass =
      event.color.split(' ').find((cls) => cls.startsWith('border-')) || 'border-cyan-400';

    return (
      <AccessibleDialog
        isOpen={isOpen}
        onClose={onClose}
        ariaLabelledBy={titleId}
        ariaDescribedBy={descId}
        contentKey={`${type}:${eventKey}`}
        backdropClassName="backdrop:bg-slate-950/60 backdrop:backdrop-blur-md"
        className="w-full max-w-[420px] p-4 animate-in fade-in duration-300"
      >
        <div
          ref={dialogRef}
          tabIndex={-1}
          onClick={(e) => e.stopPropagation()}
          data-purpose="event-modal-card"
          className={`relative w-full max-w-[420px] max-h-[90dvh] overflow-y-auto rounded-[20px] border-[3px] ${borderColorClass} bg-white dark:bg-slate-800 px-6 sm:px-8 py-7 sm:py-9 shadow-2xl transform transition-all scale-100 flex flex-col items-center text-center`}
        >
          <div className="mx-auto flex items-center justify-center transform hover:scale-105 transition-transform duration-300">
            <Illustration />
          </div>
          <h2
            id={titleId}
            className="mt-6 text-center text-[28px] font-extrabold font-display uppercase tracking-tight text-slate-900 dark:text-white"
          >
            {event.title[language]}
          </h2>
          <p
            id={descId}
            className="w-full my-4 py-4 border-y border-slate-200 dark:border-slate-700 text-center font-mono text-[14.5px] leading-relaxed text-slate-700 dark:text-slate-300"
          >
            {event.description[language]}
          </p>
          {renderTimerBar()}
          <button
            ref={primaryActionRef}
            type="button"
            onClick={safeClose}
            data-purpose="continue-button"
            className="w-full rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-200 py-3.5 text-sm font-bold uppercase tracking-wider text-white dark:text-slate-900 transition-colors focus:outline-none focus:ring-2 focus:ring-cyan-400 focus:ring-offset-2 focus:ring-offset-white dark:focus:ring-offset-slate-800"
          >
            {t.modal_continue}
          </button>
          <p className="mt-3.5 text-center text-xs text-slate-500 dark:text-slate-400">
            {t.modal_keyboard_hint}
          </p>
        </div>
      </AccessibleDialog>
    );
  }

  return null;
}
