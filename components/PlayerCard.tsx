
import React, { useState, useRef, useEffect } from 'react';
import { User, Bot, Edit2, Check, Flag } from 'lucide-react';
import { PlayerState, Language } from '../types/index';
import { AVAILABLE_COLORS } from '../gameConfig/constants';
import { TRANSLATIONS } from '../gameConfig/i18n/translations';
import { F1CarIcon } from './Icons';
import { IconButton, InlineTextField } from './AccessibleControls';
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

  const editButtonLabel = `${t.edit_player}: ${player.name}`;
  const nameInputLabel = `${t.player_name_label}: ${player.name}`;
  const saveButtonLabel = `${t.save_player}: ${player.name}`;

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
      
      <div
        className="p-2 lg:p-4 flex flex-col gap-1.5 lg:gap-3"
        onKeyDown={isEditing ? handleEditContainerKeyDown : undefined}
      >
        <div className="flex justify-between items-center gap-1.5">
          <div className="flex-1 min-w-0">
             <div className="flex items-center gap-1.5 min-w-0">
                {player.isAi ? (
                  <>
                    <Bot size={14} aria-hidden="true" className="text-red-500 shrink-0 lg:w-5 lg:h-5" />
                    <span className={`font-bold text-sm lg:text-lg truncate max-w-[80px] lg:max-w-none ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                      {player.name}
                    </span>
                  </>
                ) : isEditing ? (
                  <div className="flex items-center gap-1.5 lg:gap-2 flex-1 min-w-0">
                    <InlineTextField
                      ref={inputRef}
                      ariaLabel={nameInputLabel}
                      value={tempName}
                      onChange={(e) => setTempName(e.target.value)}
                      onKeyDown={handleInputKeyDown}
                      isDarkMode={isDarkMode}
                      maxLength={12}
                    />
                    <IconButton
                      ariaLabel={saveButtonLabel}
                      onClick={handleSave}
                      className="w-7 h-7 lg:w-9 lg:h-9 rounded-lg bg-green-700 hover:bg-green-800 text-white shadow-sm"
                    >
                      <Check size={16} aria-hidden="true" />
                    </IconButton>
                  </div>
                ) : (
                  <button
                    ref={editButtonRef}
                    type="button"
                    aria-label={editButtonLabel}
                    onClick={handleStartEditing}
                    className={`a11y-target a11y-focus-ring min-h-[28px] inline-flex items-center gap-1 lg:gap-1.5 -ml-1 px-1 py-0.5 rounded-md font-bold text-sm lg:text-lg group cursor-pointer max-w-full truncate text-left transition-colors ${isDarkMode ? 'text-white hover:bg-slate-700/60' : 'text-slate-900 hover:bg-slate-100'}`}
                  >
                    <User size={14} className={`lg:w-5 lg:h-5 shrink-0 ${isDarkMode ? 'text-slate-300' : 'text-slate-700'}`} aria-hidden="true" />
                    <span className="truncate max-w-[80px] lg:max-w-none">{player.name}</span>
                    <Edit2 size={12} className={`shrink-0 lg:w-3.5 lg:h-3.5 opacity-60 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity hidden lg:block ${isDarkMode ? 'text-slate-400' : 'text-slate-500'}`} aria-hidden="true" />
                  </button>
                )}
             </div>
          </div>

          {!isEditing && (
            <div className="text-right shrink-0">
              <AccessibleHintText as="div" isDarkMode={isDarkMode} className="text-[8px] lg:text-[10px] uppercase font-bold tracking-wider flex items-center justify-end gap-1">
                  <Flag size={8} className="lg:w-[10px] lg:h-[10px]" aria-hidden="true" /> LAPS
              </AccessibleHintText>
              <div className={`text-sm lg:text-2xl font-display leading-none ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                  {Math.min(player.laps, totalLaps)}<AccessibleHintText as="span" isDarkMode={isDarkMode} className="text-xs lg:text-base font-semibold">/{totalLaps}</AccessibleHintText>
              </div>
            </div>
          )}
        </div>
        
        {isEditing && (
          <div
            role="radiogroup"
            aria-label={t.select_team_color}
            className={`rounded-lg border p-1.5 max-h-36 lg:max-h-44 overflow-y-auto ${
              isDarkMode ? 'bg-slate-900/70 border-slate-700' : 'bg-slate-50 border-slate-200'
            }`}
          >
            <div className="grid grid-cols-1 gap-1.5">
              {AVAILABLE_COLORS.map((c, idx) => (
                <button
                  key={c.id}
                  type="button"
                  role="radio"
                  aria-checked={player.hexColor === c.hex}
                  onClick={() => onColorChange(idx)}
                  className={`a11y-target a11y-focus-ring min-h-[28px] flex items-center gap-2 px-2 py-1.5 rounded-lg border text-left transition-colors
                    ${player.hexColor === c.hex 
                      ? (isDarkMode ? 'bg-blue-950 border-blue-400' : 'bg-blue-50 border-blue-600')
                      : (isDarkMode ? 'bg-slate-800 border-slate-700 hover:bg-slate-700' : 'bg-white border-slate-200 hover:bg-slate-100')}
                  `}
                >
                  <div className="w-7 h-3.5 shrink-0">
                    <F1CarIcon color={c.hex} borderColor={c.borderHex} className="w-full h-full" aria-hidden="true" />
                  </div>
                  <span className={`text-xs font-bold truncate ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>{c.teamName}</span>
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
