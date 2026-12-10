
import React, { useEffect, useRef } from 'react';
import { GameLog, Language } from '../types/index';
import { TRANSLATIONS } from '../gameConfig/i18n/translations';
import { AccessibleHintText, StatusBadge } from './AccessiblePrimitives';

interface GameLogsProps {
  logs: GameLog[];
  language: Language;
  isDarkMode: boolean;
}

const LOG_ROW_SURFACE_LIGHT = '#f8fafc';
const LOG_ROW_SURFACE_DARK = '#1e293b';

function getLogPillLabel(log: GameLog): string {
  if (!log.playerColor) return 'RACE';
  if (log.playerId === 1) return 'P1';
  if (log.playerId === 2) return 'P2';
  const playerArg = typeof log.args?.player === 'string' ? log.args.player.trim() : '';
  if (/^player\s*1$/i.test(playerArg)) return 'P1';
  if (/^player\s*2$/i.test(playerArg)) return 'P2';
  if (/cpu|bot|ai/i.test(playerArg)) return 'AI';
  return playerArg ? playerArg.slice(0, 3).toUpperCase() : 'TEAM';
}

export function GameLogs({ logs, language, isDarkMode }: GameLogsProps) {
  const logsContainerRef = useRef<HTMLDivElement>(null);
  const t = TRANSLATIONS[language];

  // Auto-scroll only the telemetry list container when logs change
  useEffect(() => {
    const el = logsContainerRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [logs]);

  // Helper function to translate log with args
  const translateLog = (log: GameLog) => {
    const template = t[log.translationKey];
    if (!template) return log.translationKey; // Fallback

    if (!log.args) return template;

    // Replace {key} with value
    return Object.entries(log.args).reduce((acc, [key, value]) => {
      return acc.replace(`{${key}}`, String(value));
    }, template);
  };

  const rowSurfaceHex = isDarkMode ? LOG_ROW_SURFACE_DARK : LOG_ROW_SURFACE_LIGHT;

  return (
    <div className={`w-full rounded-xl p-3 lg:p-4 border-2 shadow-none lg:shadow-[4px_4px_0px_0px_rgba(30,41,59,1)] flex flex-col overflow-hidden transition-colors
      ${isDarkMode ? 'bg-slate-900 border-slate-700 lg:shadow-black' : 'bg-white border-slate-300'}
      h-full
    `}>
      <h3 className={`hidden lg:block text-[10px] lg:text-xs font-bold uppercase mb-2 tracking-wider border-b pb-1.5 shrink-0
         ${isDarkMode ? 'text-slate-200 border-slate-700' : 'text-slate-800 border-slate-200'}
      `}>
        {t.race_telemetry}
      </h3>
      
      <div ref={logsContainerRef} className={`flex-1 overflow-y-auto space-y-2 pr-1 font-mono text-xs lg:text-sm scrollbar-thin scrollbar-track-transparent
         ${isDarkMode ? 'scrollbar-thumb-slate-700' : 'scrollbar-thumb-slate-300'}
      `}>
        {logs.length === 0 && (
          <AccessibleHintText as="div" isDarkMode={isDarkMode} className="italic text-center mt-4">
            {t.waiting_start}
          </AccessibleHintText>
        )}
        {logs.map((log) => {
          const pillLabel = getLogPillLabel(log);
          return (
            <div
              key={log.id}
              className={`px-2.5 py-2 rounded-md border flex items-center gap-2.5 leading-snug transition-colors ${
                isDarkMode
                  ? 'bg-slate-800 border-slate-700 text-slate-100'
                  : 'bg-slate-50 border-slate-200 text-slate-900'
              }`}
            >
              {log.playerColor ? (
                <StatusBadge
                  variant="team"
                  fillColor={log.playerColor}
                  surfaceColor={rowSurfaceHex}
                  isDarkMode={isDarkMode}
                >
                  {pillLabel}
                </StatusBadge>
              ) : (
                <StatusBadge variant="neutral" isDarkMode={isDarkMode}>
                  {pillLabel}
                </StatusBadge>
              )}
              <span className={log.playerColor ? 'font-bold break-words min-w-0' : 'break-words min-w-0'}>
                {translateLog(log)}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
