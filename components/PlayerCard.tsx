
import React, { useState, useRef, useEffect } from 'react';
import { User, Bot, Edit2, Check, Flag } from 'lucide-react';
import { PlayerState, Language } from '../types/index';
import { AVAILABLE_COLORS } from '../gameConfig/constants';
import { TRANSLATIONS } from '../gameConfig/i18n/translations';
import { F1CarIcon } from './Icons';

interface PlayerCardProps {
  player: PlayerState;
  isActive: boolean;
  isWinner: boolean;
  language: Language;
  isDarkMode: boolean;
  onNameChange: (name: string) => void;
  onColorChange: (colorIndex: number) => void;
  totalLaps: number;
}

export function PlayerCard({ player, isActive, isWinner, language, isDarkMode, onNameChange, onColorChange, totalLaps }: PlayerCardProps) {
  const t = TRANSLATIONS[language];
  const [isEditing, setIsEditing] = useState(false);
  const [tempName, setTempName] = useState(player.name);
  const inputRef = useRef<HTMLInputElement>(null);
  const editButtonRef = useRef<HTMLButtonElement>(null);
  const wasEditingRef = useRef(false);

  useEffect(() => {
    if (isEditing) {
      wasEditingRef.current = true;
      if (inputRef.current) {
        inputRef.current.focus();
      }
    } else if (wasEditingRef.current) {
      wasEditingRef.current = false;
      editButtonRef.current?.focus();
    }
  }, [isEditing]);

  const handleStartEditing = () => {
    if (player.isAi) return;
    setTempName(player.name);
    setIsEditing(true);
  };

  const handleCancel = () => {
    setTempName(player.name);
    setIsEditing(false);
  };

  const handleSave = () => {
    if (tempName.trim()) onNameChange(tempName.trim());
    else setTempName(player.name);
    setIsEditing(false);
  };

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleSave();
    }
  };

  const handleEditContainerKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      handleCancel();
    }
  };

  const ringOffsetClass = isActive
    ? (isDarkMode ? 'focus-visible:ring-offset-slate-800' : 'focus-visible:ring-offset-white')
    : (isDarkMode ? 'focus-visible:ring-offset-slate-900' : 'focus-visible:ring-offset-slate-50');

  const focusRingClass = `focus-visible:outline focus-visible:outline-2 focus-visible:outline-transparent focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 ${ringOffsetClass}`;

  return (
    <div className={`
      relative overflow-hidden rounded-xl border-2 transition-all duration-300 transform
      ${isActive 
        ? `scale-[1.02] lg:scale-105 z-10 shadow-sm lg:shadow-[8px_8px_0px_0px_rgba(0,0,0,0.3)] ring-2 lg:ring-4 ring-offset-1 lg:ring-offset-2 ${isDarkMode ? 'ring-offset-slate-900 ring-emerald-500 border-emerald-500 bg-slate-800' : 'ring-offset-white ring-emerald-600 border-emerald-600 bg-white'}` 
        : `scale-100 lg:scale-95 ${isDarkMode ? 'border-slate-700 bg-slate-900' : 'border-slate-300 bg-slate-50'}`}
      ${isWinner ? 'ring-4 ring-yellow-400 border-yellow-500 scale-105' : ''}
    `}>
      {isActive && !isWinner && (
        <div className="absolute top-1.5 lg:top-3 right-0 bg-emerald-700 text-white text-[8px] lg:text-[10px] font-black uppercase px-1.5 py-0.5 lg:px-2.5 lg:py-1 rounded-bl-lg shadow-sm z-20">
          {t.your_turn}
        </div>
      )}

      <div className={`h-1.5 lg:h-3 w-full transition-colors duration-300 ${player.color}`} />
      
      <div
        className={`p-2 lg:p-4 ${isActive && !isWinner ? 'pt-5 lg:pt-7' : ''} flex flex-col gap-1.5 lg:gap-3`}
        onKeyDown={isEditing ? handleEditContainerKeyDown : undefined}
      >
        <div className="flex justify-between items-start">
          <div className="flex-1 mr-1 min-w-0">
             <div className="flex items-center gap-1 mb-0.5 lg:mb-1 min-w-0">
                {player.isAi ? (
                  <>
                    <Bot size={14} className="text-red-500 lg:w-5 lg:h-5 shrink-0" aria-hidden="true" />
                    <span className={`font-bold text-sm lg:text-lg truncate max-w-[80px] lg:max-w-none ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                      {player.name}
                    </span>
                  </>
                ) : isEditing ? (
                  <>
                    <User size={14} className={`lg:w-5 lg:h-5 shrink-0 ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`} aria-hidden="true" />
                    <div className="flex items-center gap-1 flex-1 min-w-0">
                      <input
                        ref={inputRef}
                        type="text"
                        aria-label={t.player_name_label}
                        value={tempName}
                        onChange={(e) => setTempName(e.target.value)}
                        onKeyDown={handleInputKeyDown}
                        className={`w-full text-sm lg:text-lg font-bold bg-transparent border-b-2 rounded-sm px-1 min-w-[50px] ${focusRingClass} ${isDarkMode ? 'text-white border-blue-500' : 'text-slate-900 border-blue-500'}`}
                        maxLength={12}
                      />
                      <button
                        type="button"
                        onClick={handleSave}
                        aria-label={t.save_player}
                        className={`p-1 rounded-md text-emerald-700 hover:text-emerald-800 dark:text-emerald-400 dark:hover:text-emerald-300 transition-colors shrink-0 ${focusRingClass}`}
                      >
                        <Check size={14} aria-hidden="true" />
                      </button>
                    </div>
                  </>
                ) : (
                  <button
                    ref={editButtonRef}
                    type="button"
                    onClick={handleStartEditing}
                    aria-label={`${t.edit_player}: ${player.name}`}
                    className={`inline-flex items-center gap-1 lg:gap-1.5 -ml-1.5 px-1.5 py-0.5 rounded-md font-bold text-sm lg:text-lg group cursor-pointer max-w-full transition-colors ${focusRingClass} ${isDarkMode ? 'text-white hover:bg-slate-700/60' : 'text-slate-900 hover:bg-slate-100'}`}
                  >
                    <User size={14} className={`lg:w-5 lg:h-5 shrink-0 ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`} aria-hidden="true" />
                    <span className="truncate max-w-[80px] lg:max-w-none">{player.name}</span>
                    <Edit2 size={12} className={`shrink-0 lg:w-3.5 lg:h-3.5 transition-colors ${isDarkMode ? 'text-slate-300' : 'text-slate-600'}`} aria-hidden="true" />
                  </button>
                )}
             </div>
          </div>

          <div className="text-right shrink-0">
            <div className={`text-[8px] lg:text-[10px] uppercase font-bold tracking-wider flex items-center justify-end gap-1 ${isDarkMode ? 'text-slate-300' : 'text-slate-600'}`}>
                <Flag size={8} className="lg:w-[10px] lg:h-[10px]" aria-hidden="true" /> LAPS
            </div>
            <div className={`text-sm lg:text-2xl font-display leading-none ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                {Math.min(player.laps, totalLaps)}<span className={`text-xs lg:text-base ${isDarkMode ? 'text-slate-300' : 'text-slate-600'}`}>/{totalLaps}</span>
            </div>
          </div>
        </div>
        
        {isEditing && (
          <div className={`absolute inset-x-0 top-11 lg:top-14 z-50 p-2 shadow-lg border-y-2 max-h-48 overflow-y-auto ${isDarkMode ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'}`}>
            <div role="group" aria-label={t.select_team_color} className="grid grid-cols-1 gap-1">
              {AVAILABLE_COLORS.map((c, idx) => (
                <button
                  key={c.id}
                  type="button"
                  aria-pressed={player.hexColor === c.hex}
                  onClick={() => onColorChange(idx)}
                  className={`flex items-center gap-2 p-1.5 rounded border text-left transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-transparent focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-1 ${isDarkMode ? 'focus-visible:ring-offset-slate-800' : 'focus-visible:ring-offset-white'}
                    ${player.hexColor === c.hex 
                      ? (isDarkMode ? 'bg-blue-950 border-blue-400' : 'bg-blue-50 border-blue-600')
                      : (isDarkMode ? 'bg-slate-900 border-slate-700 hover:bg-slate-800' : 'bg-white border-slate-200 hover:bg-slate-50')}
                  `}
                >
                  <div className="w-8 h-4 shrink-0">
                    <F1CarIcon color={c.hex} borderColor={c.borderHex} className="w-full h-full" aria-hidden="true" />
                  </div>
                  <span className={`text-[10px] font-bold truncate ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>{c.teamName}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        <div className={`flex justify-between items-center rounded-lg p-1.5 lg:p-3 ${
            isActive
              ? (isDarkMode ? 'bg-emerald-950 border border-emerald-700' : 'bg-emerald-50 border border-emerald-200')
              : (isDarkMode ? 'bg-slate-800 border border-slate-700' : 'bg-white border border-slate-200')
          }`}>
           <div className="flex flex-col">
              <span className={`text-[8px] lg:text-[10px] font-bold uppercase ${isDarkMode ? 'text-slate-300' : 'text-slate-600'}`}>{t.pos}</span>
              <span className={`font-mono font-bold text-sm lg:text-lg ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>{player.position}</span>
           </div>
           <div className="flex flex-col items-end">
              <span className={`text-[8px] lg:text-[10px] font-bold uppercase ${isDarkMode ? 'text-slate-300' : 'text-slate-600'}`}>{t.last_roll}</span>
              <span className={`font-mono font-black text-base lg:text-xl ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>{player.lastRoll || '-'}</span>
           </div>
        </div>
      </div>
    </div>
  );
}
