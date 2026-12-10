
import React, { useLayoutEffect, useRef, useState } from 'react';
import { X, Map as MapIcon, RotateCw, Dice6, Bot, User } from 'lucide-react';
import { Language, GameMode } from '../types/index';
import { TRANSLATIONS } from '../gameConfig/i18n/translations';
import { MAPS } from '../gameConfig/maps/index';
import { LAP_OPTIONS, MAP_ORDER } from '../gameConfig/constants';
import { AccessibleSelect, AccessibleSwitch, IconButton } from './AccessibleControls';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  language: Language;
  isDarkMode: boolean;
  currentMapId: string;
  onMapChange: (mapId: string) => void;
  totalLaps: number;
  onLapsChange: (laps: number) => void;
  manualDiceEnabled: boolean;
  setManualDiceEnabled: (val: boolean) => void;
  gameMode: GameMode;
  onToggleMode: () => void;
}

const TrackPreview = ({ mapId }: { mapId: string }) => {
    const map = (MAPS as any)[mapId];
    const pathRef = useRef<SVGPathElement>(null);
    // Default fallback
    const [viewBox, setViewBox] = useState("0 0 100 100");

    useLayoutEffect(() => {
        if (!map) return;

        if (map.svgPath) {
            // For SVG tracks, render the path and measure it
            if (pathRef.current) {
                try {
                    const bbox = pathRef.current.getBBox();
                    // Reduced padding (approx 5%)
                    const paddingX = bbox.width * 0.05;
                    const paddingY = bbox.height * 0.05;
                    
                    const minPad = Math.max(bbox.width, bbox.height) * 0.05;
                    const finalPadX = Math.max(paddingX, minPad);
                    const finalPadY = Math.max(paddingY, minPad);
                    
                    setViewBox(`${bbox.x - finalPadX} ${bbox.y - finalPadY} ${bbox.width + finalPadX*2} ${bbox.height + finalPadY*2}`);
                } catch(e) {
                    // fallback if getBBox fails (e.g. not attached)
                    setViewBox("0 0 500 500");
                }
            }
        } else if (map.path) {
            // Legacy Point System
            const xs = map.path.map((p:any) => p.x);
            const ys = map.path.map((p:any) => p.y);
            const minX = Math.min(...xs);
            const maxX = Math.max(...xs);
            const minY = Math.min(...ys);
            const maxY = Math.max(...ys);
            
            const padding = 2;
            const width = maxX - minX + (padding * 2);
            const height = maxY - minY + (padding * 2);
            setViewBox(`${minX - padding} ${minY - padding} ${width} ${height}`);
        }
    }, [map]);

    if (!map) return null;

    return (
        <div className="w-full h-32 bg-slate-100 dark:bg-slate-900 rounded-xl mb-4 p-4 flex items-center justify-center border-2 border-slate-200 dark:border-slate-700">
            <svg viewBox={viewBox} className="w-full h-full text-slate-400 dark:text-slate-500 stroke-current fill-none stroke-[2]">
                {map.svgPath ? (
                    <>
                        <path ref={pathRef} d={map.svgPath} stroke="currentColor" strokeWidth="15" fill="none" opacity="0.2" />
                        <path d={map.svgPath} stroke="currentColor" strokeWidth="5" fill="none" />
                    </>
                ) : (
                    <polyline points={map.path.map((p:any) => `${p.x},${p.y}`).join(' ')} strokeLinejoin="round" strokeLinecap="round" />
                )}
            </svg>
        </div>
    );
};

export function SettingsModal({ 
  isOpen, onClose, language, isDarkMode, currentMapId,
  onMapChange, totalLaps, onLapsChange, manualDiceEnabled, setManualDiceEnabled,
  gameMode, onToggleMode
}: SettingsModalProps) {
  if (!isOpen) return null;

  const t = TRANSLATIONS[language];
  const sortedMaps = MAP_ORDER.map(id => (MAPS as any)[id] || null).filter(m => m !== null);

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-modal-title"
        className={`w-full max-w-md p-6 rounded-2xl shadow-2xl transform transition-all scale-100 max-h-[90dvh] overflow-y-auto
        ${isDarkMode ? 'bg-slate-800 border-2 border-slate-700 text-white' : 'bg-white border-2 border-slate-800 text-slate-900'}`}
      >
        
        <div className="flex justify-between items-center mb-6">
          <h2 id="settings-modal-title" className="font-display text-2xl uppercase tracking-wide">{language === 'it' ? 'Configurazione gara' : 'Race setup'}</h2>
          <IconButton
            ariaLabel={t.close}
            size="md"
            onClick={onClose}
            className="hover:bg-slate-200 dark:hover:bg-slate-700 rounded-full"
          >
            <X size={24} aria-hidden="true" />
          </IconButton>
        </div>

        <div className="space-y-6">
          {/* Game Mode Toggle */}
          <div>
            <span id="game-mode-label" className="flex items-center gap-2 font-bold mb-3 text-lg">
              <Bot size={20} aria-hidden="true" />
              {t.game_mode_label}
            </span>
            <button
              type="button"
              aria-labelledby="game-mode-label"
              onClick={onToggleMode}
              className={`a11y-target a11y-focus-ring w-full min-h-[44px] flex items-center justify-between p-3 rounded-xl border-2 transition-colors font-bold
                ${isDarkMode ? 'bg-slate-700 border-slate-500 text-white' : 'bg-slate-100 border-slate-400 text-slate-900'}
              `}
            >
              <div className="flex items-center gap-2">
                {gameMode === 'AI' ? <Bot size={20} aria-hidden="true" className="text-purple-500" /> : <User size={20} aria-hidden="true" className="text-blue-500" />}
                <span>{gameMode === 'AI' ? t.start_ai : t.start_pvp}</span>
              </div>
              <div className={`text-xs underline uppercase ${isDarkMode ? 'text-blue-300' : 'text-blue-700'}`}>Switch</div>
            </button>
          </div>

          <hr className={`border-t-2 ${isDarkMode ? 'border-slate-700' : 'border-slate-100'}`} />

          {/* Manual Dice Toggle */}
          <div>
             <span id="manual-dice-label" className="flex items-center gap-2 font-bold mb-1 text-lg">
               <Dice6 size={20} aria-hidden="true" />
               {t.manual_dice_label}
             </span>
             <p id="manual-dice-desc" className={`text-xs mb-3 ${isDarkMode ? 'text-slate-300' : 'text-slate-600'}`}>{t.manual_dice_desc}</p>
             <AccessibleSwitch
               id="manual-dice-switch"
               checked={manualDiceEnabled}
               onChange={setManualDiceEnabled}
               ariaLabelledBy="manual-dice-label"
               ariaDescribedBy="manual-dice-desc"
               isDarkMode={isDarkMode}
             />
          </div>

          <hr className={`border-t-2 ${isDarkMode ? 'border-slate-700' : 'border-slate-100'}`} />

          {/* Map Selector */}
          <div>
            <label htmlFor="settings-circuit-select" className="flex items-center gap-2 font-bold mb-3 text-lg">
              <MapIcon size={20} aria-hidden="true" />
              Circuit / Tracciato
            </label>
            
            <TrackPreview mapId={currentMapId} />

            <AccessibleSelect
              id="settings-circuit-select"
              value={currentMapId}
              onChange={(e) => onMapChange(e.target.value)}
              isDarkMode={isDarkMode}
            >
              {sortedMaps.map((map, index) => (
                <option key={map.id} value={map.id}>
                  {index + 1}. {map.name}
                </option>
              ))}
            </AccessibleSelect>
          </div>

          <hr className={`border-t-2 ${isDarkMode ? 'border-slate-700' : 'border-slate-100'}`} />
          
          {/* Lap Selector */}
          <div>
             <span className="flex items-center gap-2 font-bold mb-3 text-lg">
               <RotateCw size={20} aria-hidden="true" />
               {t.total_laps}
             </span>
             <div className="flex gap-2">
                 {LAP_OPTIONS.map((opt) => (
                     <button
                        key={opt}
                        type="button"
                        aria-pressed={totalLaps === opt}
                        onClick={() => onLapsChange(opt)}
                        className={`a11y-target a11y-focus-ring flex-1 min-h-[40px] py-2 rounded-lg font-bold border-2 transition-colors
                           ${totalLaps === opt
                             ? 'bg-green-700 text-white border-green-800'
                             : (isDarkMode ? 'bg-slate-700 border-slate-500 text-white hover:border-green-400' : 'bg-slate-100 border-slate-400 text-slate-900 hover:border-green-600')
                           }
                        `}
                     >
                        {opt}
                     </button>
                 ))}
             </div>
          </div>

          <hr className={`border-t-2 ${isDarkMode ? 'border-slate-700' : 'border-slate-100'}`} />

        </div>

        <div className="mt-8 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className={`a11y-target a11y-focus-ring min-h-[40px] px-6 py-2 font-bold rounded-lg transition-colors ${
              isDarkMode ? 'bg-slate-700 hover:bg-slate-600 text-white' : 'bg-slate-200 hover:bg-slate-300 text-slate-900'
            }`}
          >
            {t.close}
          </button>
        </div>
      </div>
    </div>
  );
}
