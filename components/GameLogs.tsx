
import React, { useEffect, useRef } from 'react';
import { GameLog, Language } from '../types/index';
import { TRANSLATIONS } from '../gameConfig/i18n/translations';
import { AVAILABLE_COLORS } from '../gameConfig/constants';
import { getContrastRatio } from '../gameConfig/colorTokens';

interface GameLogsProps {
  logs: GameLog[];
  language: Language;
  isDarkMode: boolean;
}

export function GameLogs({ logs, language, isDarkMode }: GameLogsProps) {
  const logsEndRef = useRef<HTMLDivElement>(null);
  const t = TRANSLATIONS[language];

  // Auto-scroll to bottom when logs change
  useEffect(() => {
    logsEndRef.current?.scrollIntoView({ behavior: 'smooth' });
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

  const surfaceHex = isDarkMode ? '#1E293B' : '#F8FAFC';

  const getPlayerAccentColor = (playerColor: string) => {
    const team = AVAILABLE_COLORS.find(
      (c) => c.hex.toLowerCase() === playerColor.toLowerCase()
    );
    if (getContrastRatio(playerColor, surfaceHex) >= 1.8) {
      return playerColor;
    }
    if (team) {
      if (getContrastRatio(team.borderHex, surfaceHex) >= 1.8) {
        return team.borderHex;
      }
      return isDarkMode ? team.textDark : team.textLight;
    }
    return isDarkMode ? '#CBD5E1' : '#475569';
  };

  return (
    <div className={`w-full rounded-xl p-3 lg:p-4 border-2 shadow-none lg:shadow-[4px_4px_0px_0px_rgba(30,41,59,1)] flex flex-col overflow-hidden transition-colors
      ${isDarkMode ? 'bg-slate-900 border-slate-700 lg:shadow-black' : 'bg-white border-slate-200'}
      h-full
    `}>
      <h3 className={`hidden lg:block text-[10px] lg:text-xs font-bold uppercase mb-2 tracking-widest border-b pb-1 shrink-0
         ${isDarkMode ? 'text-slate-300 border-slate-700' : 'text-slate-700 border-slate-200'}
      `}>
        {t.race_telemetry}
      </h3>
      
      <div className={`flex-1 overflow-y-auto space-y-2 pr-1 font-mono text-xs lg:text-sm scrollbar-thin scrollbar-track-transparent
         ${isDarkMode ? 'scrollbar-thumb-slate-700' : 'scrollbar-thumb-slate-300'}
      `}>
        {logs.length === 0 && (
          <div className={`${isDarkMode ? 'text-slate-300' : 'text-slate-600'} italic text-center mt-4`}>
            {t.waiting_start}
          </div>
        )}
        {logs.map((log) => {
          const isPlayerLog = Boolean(log.playerColor);
          const accentColor = log.playerColor ? getPlayerAccentColor(log.playerColor) : undefined;
          const swatchBorderColor = isDarkMode ? '#CBD5E1' : '#475569';

          return (
            <div 
              key={log.id} 
              className={`p-1.5 lg:p-2 rounded border-l-4 leading-tight transition-all flex items-center gap-2
                ${isPlayerLog
                  ? (isDarkMode ? 'bg-slate-800 text-slate-100 font-bold' : 'bg-slate-50 text-slate-900 font-bold') :
                log.type === 'success' 
                  ? (isDarkMode ? 'bg-slate-800 border-emerald-400 text-slate-100' : 'bg-emerald-50 border-emerald-600 text-slate-900') :
                log.type === 'danger' 
                  ? (isDarkMode ? 'bg-slate-800 border-red-400 text-slate-100' : 'bg-red-50 border-red-600 text-slate-900') :
                log.type === 'warning' 
                  ? (isDarkMode ? 'bg-slate-800 border-amber-400 text-slate-100' : 'bg-amber-50 border-amber-600 text-slate-900') :
                  (isDarkMode ? 'bg-slate-800 border-blue-400 text-slate-100' : 'bg-slate-50 border-blue-600 text-slate-900')
              }`}
              style={accentColor ? { borderLeftColor: accentColor } : undefined}
            >
              {log.playerColor && (
                <span
                  aria-hidden="true"
                  className="inline-block w-2.5 h-2.5 rounded-sm border shrink-0"
                  style={{
                    backgroundColor: log.playerColor,
                    borderColor: swatchBorderColor,
                  }}
                />
              )}
              <span>{translateLog(log)}</span>
            </div>
          );
        })}
        <div ref={logsEndRef} />
      </div>
    </div>
  );
}
