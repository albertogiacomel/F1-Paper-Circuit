import React, { useEffect, useRef, useState } from 'react';
import { GameLog, Language, PlayerId, PlayerState } from '../types/index';
import { TRANSLATIONS, formatTranslation } from '../gameConfig/i18n/translations';

interface RaceAnnouncerProps {
  logs: GameLog[];
  winner: PlayerId | null;
  p1: PlayerState;
  p2: PlayerState;
  language: Language;
}

const ASSERTIVE_LOG_KEYS = new Set<GameLog['translationKey']>([
  'log_engine_failure',
  'log_finish',
]);

function nextAnnouncement(previous: string, message: string): string {
  if (!message) return '';
  if (previous === message) {
    return `${message}\u00A0`;
  }
  return message;
}

export function RaceAnnouncer({ logs, winner, p1, p2, language }: RaceAnnouncerProps) {
  const [politeMessage, setPoliteMessage] = useState('');
  const [assertiveMessage, setAssertiveMessage] = useState('');

  const lastLogIdRef = useRef<string | null>(
    logs.length > 0 ? logs[logs.length - 1].id : null
  );
  const lastWinnerRef = useRef<PlayerId | null>(winner);

  useEffect(() => {
    if (logs.length === 0) {
      lastLogIdRef.current = null;
      setPoliteMessage('');
      return;
    }

    const latestLog = logs[logs.length - 1];
    if (latestLog.id === lastLogIdRef.current) return;

    lastLogIdRef.current = latestLog.id;
    const message = formatTranslation(language, latestLog.translationKey, latestLog.args);

    if (ASSERTIVE_LOG_KEYS.has(latestLog.translationKey)) {
      setAssertiveMessage((prev) => nextAnnouncement(prev, message));
    } else {
      setPoliteMessage((prev) => nextAnnouncement(prev, message));
    }
  }, [logs, language]);

  useEffect(() => {
    if (winner === lastWinnerRef.current) return;

    lastWinnerRef.current = winner;
    if (winner === null) {
      setAssertiveMessage('');
      return;
    }

    const t = TRANSLATIONS[language];
    const winnerName = winner === 1 ? p1.name : p2.name;
    const message = `${t.winner} ${winnerName} ${t.wins}`;
    setAssertiveMessage((prev) => nextAnnouncement(prev, message));
  }, [winner, p1.name, p2.name, language]);

  return (
    <>
      <div
        role="status"
        aria-live="polite"
        aria-atomic="true"
        className="sr-only"
      >
        {politeMessage}
      </div>
      <div
        role="alert"
        aria-live="assertive"
        aria-atomic="true"
        className="sr-only"
      >
        {assertiveMessage}
      </div>
    </>
  );
}
