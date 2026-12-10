
import React, { useState, useRef, useEffect } from 'react';
import { User, Bot, Edit2, Check, Flag } from 'lucide-react';
import { PlayerState, Language } from '../types/index';
import { AVAILABLE_COLORS } from '../gameConfig/constants';
import { TRANSLATIONS } from '../gameConfig/i18n/translations';
import { F1CarIcon } from './Icons';
import { AccessibleHintText, StatusBadge } from './AccessiblePrimitives';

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

  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isEditing]);

  const handleSave = () => {
    if (tempName.trim()) onNameChange(tempName.trim());
    else setTempName(player.name);
    setIsEditing(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') handleSave();
    if (e.key === 'Escape') { setTempName(player.name); setIsEditing(false); }
  };

  return (
    <div className={`
      relative overflow-hidden rounded-xl border-2 transition-all duration-300
      ${isActive 
        ? `z-10 shadow-sm lg:shadow-[4px_4px_0px_0px_rgba(0,0,0,0.2)] ${isDarkMode ? 'border-emerald-500 bg-slate-800' : 'border-emerald-600 bg-white'}` 
        : `opacity-100 border-dashed ${isDarkMode ? 'border-slate-600 bg-slate-900' : 'border-slate-300 bg-slate-50'}`}
      ${isWinner ? 'ring-4 ring-yellow-400 border-yellow-500 border-solid opacity-100' : ''}
    `}>
      <div className={`h-1.5 lg:h-2 w-full transition-colors duration-300 ${player.color}`} />

      {isActive && !isWinner && (
        <StatusBadge variant="turn" isDarkMode={isDarkMode}>
          {t.your_turn}
        </StatusBadge>
      )}
      
      <div className="p-2 lg:p-4 flex flex-col gap-1.5 lg:gap-3">
        <div className="flex justify-between items-start">
          <div className="flex-1 mr-1 min-w-0">
             <div className="flex items-center gap-1 mb-0.5 lg:mb-1">
                {player.isAi ? <Bot size={14} className="text-red-500 lg:w-5 lg:h-5"/> : <User size={14} className={`lg:w-5 lg:h-5 ${isDarkMode ? "text-slate-300" : "text-slate-700"}`}/>}
                
                {isEditing ? (
                  <div className="flex items-center gap-1 flex-1">
                    <input
                      ref={inputRef}
                      type="text"
                      value={tempName}
                      onChange={(e) => setTempName(e.target.value)}
                      onKeyDown={handleKeyDown}
                      className={`w-full text-sm lg:text-lg font-bold bg-transparent border-b-2 outline-none min-w-[50px] ${isDarkMode ? 'text-white border-blue-500' : 'text-slate-900 border-blue-500'}`}
                      maxLength={12}
                    />
                    <button onClick={handleSave} className="text-green-500"><Check size={14} /></button>
                  </div>
                ) : (
                  <div 
                    className={`font-bold text-sm lg:text-lg flex items-center gap-1 lg:gap-2 group cursor-pointer truncate ${isDarkMode ? 'text-white' : 'text-slate-900'}`}
                    onClick={() => !player.isAi && setIsEditing(true)}
                  >
                    <span className="truncate max-w-[80px] lg:max-w-none">{player.name}</span>
                    {!player.isAi && <Edit2 size={12} className="opacity-0 group-hover:opacity-50 transition-opacity hidden lg:block" />}
                  </div>
                )}
             </div>
          </div>

          <div className="text-right shrink-0">
            <AccessibleHintText as="div" isDarkMode={isDarkMode} className="text-[8px] lg:text-[10px] uppercase font-bold tracking-wider flex items-center justify-end gap-1">
                <Flag size={8} className="lg:w-[10px] lg:h-[10px]" aria-hidden="true" /> LAPS
            </AccessibleHintText>
            <div className={`text-sm lg:text-2xl font-display leading-none ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                {Math.min(player.laps, totalLaps)}<AccessibleHintText as="span" isDarkMode={isDarkMode} className="text-xs lg:text-base font-semibold">/{totalLaps}</AccessibleHintText>
            </div>
          </div>
        </div>
        
        {isEditing && (
          <div className="absolute inset-x-0 top-10 bg-white dark:bg-slate-800 z-50 p-2 shadow-lg border-y-2 border-slate-200 dark:border-slate-700 max-h-48 overflow-y-auto">
            <div className="grid grid-cols-1 gap-1">
              {AVAILABLE_COLORS.map((c, idx) => (
                <button
                  key={c.id}
                  onClick={() => onColorChange(idx)}
                  className={`flex items-center gap-2 p-1.5 rounded border text-left
                    ${player.hexColor === c.hex 
                      ? (isDarkMode ? 'bg-blue-900/60 border-blue-400' : 'bg-blue-50 border-blue-500')
                      : (isDarkMode ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-100')}
                  `}
                >
                  <div className="w-8 h-4 shrink-0">
                    <F1CarIcon color={c.hex} borderColor={c.borderHex} className="w-full h-full" />
                  </div>
                  <span className={`text-[10px] font-bold truncate ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>{c.teamName}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        <div className={`flex justify-between items-center rounded-lg p-1.5 lg:p-3 border ${
            isActive
              ? (isDarkMode ? 'bg-emerald-950/60 border-emerald-700' : 'bg-emerald-50 border-emerald-200')
              : (isDarkMode ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200')
          }`}>
           <div className="flex flex-col">
              <AccessibleHintText as="span" isDarkMode={isDarkMode} className="text-[8px] lg:text-[10px] font-bold uppercase tracking-wider">{t.pos}</AccessibleHintText>
              <span className={`font-mono font-bold text-sm lg:text-lg ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>{player.position}</span>
           </div>
           <div className="flex flex-col items-end">
              <AccessibleHintText as="span" isDarkMode={isDarkMode} className="text-[8px] lg:text-[10px] font-bold uppercase tracking-wider">{t.last_roll}</AccessibleHintText>
              <span className={`font-mono font-black text-base lg:text-xl ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>{player.lastRoll || '-'}</span>
           </div>
        </div>
      </div>
    </div>
  );
}
