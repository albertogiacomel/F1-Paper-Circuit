
import React, { useId, useLayoutEffect, useRef, useState } from 'react';
import { Map as MapIcon, RotateCw, Dice6, Bot, User, Clock } from 'lucide-react';
import { Language, GameMode } from '../types/index';
import { TRANSLATIONS } from '../gameConfig/i18n/translations';
import { MAPS } from '../gameConfig/maps/index';
import { LAP_OPTIONS, MAP_ORDER } from '../gameConfig/constants';
import { AccessibleDialog } from './AccessibleDialog';
import {
  MODAL_FOCUS_RING,
  ModalCloseButton,
  ModalSelectField,
  ModalSwitchField,
  ModalToggleGroup,
} from './ModalControls';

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
  autoCloseModals: boolean;
  setAutoCloseModals: (val: boolean) => void;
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
            <svg
                aria-hidden="true"
                focusable="false"
                viewBox={viewBox}
                className="w-full h-full text-slate-400 dark:text-slate-500 stroke-current fill-none stroke-[2]"
            >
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
  autoCloseModals, setAutoCloseModals,
  gameMode, onToggleMode
}: SettingsModalProps) {
  const gameModeLabelId = useId();
  const gameModeValueId = useId();
  if (!isOpen) return null;

  const t = TRANSLATIONS[language];
  const sortedMaps = MAP_ORDER.map(id => (MAPS as any)[id] || null).filter(m => m !== null);
  const mapOptions = sortedMaps.map((map, index) => ({
    value: map.id,
    label: `${index + 1}. ${map.name}`,
  }));
  const lapOptions = LAP_OPTIONS.map((opt) => ({
    value: opt,
    label: String(opt),
  }));

  return (
    <AccessibleDialog
      isOpen={isOpen}
      onClose={onClose}
      ariaLabelledBy="settings-modal-title"
      backdropClassName="backdrop:bg-black/50 backdrop:backdrop-blur-sm"
      className="w-full max-w-md p-4 animate-in fade-in duration-200"
    >
      <div className={`w-full p-6 rounded-2xl shadow-2xl transform transition-all scale-100 max-h-[90dvh] overflow-y-auto
        ${isDarkMode ? 'bg-slate-800 border-2 border-slate-700 text-white' : 'bg-white border-2 border-slate-800 text-slate-900'}`}>
        
        <div className="flex justify-between items-center mb-6">
          <h2 id="settings-modal-title" className="font-display text-2xl uppercase tracking-wide">{language === 'it' ? 'Configurazione gara' : 'Race setup'}</h2>
          <ModalCloseButton onClick={onClose} label={t.close} />
        </div>

        <div className="space-y-6">
          {/* Game Mode Toggle */}
          <div>
            <div id={gameModeLabelId} className="flex items-center gap-2 font-bold mb-3 text-lg">
              <Bot size={20} aria-hidden="true" />
              {t.game_mode_label}
            </div>
            <button
              type="button"
              aria-labelledby={`${gameModeLabelId} ${gameModeValueId}`}
              onClick={onToggleMode}
              className={`w-full min-h-[44px] flex items-center justify-between p-3 rounded-xl border-2 transition-colors font-bold ${MODAL_FOCUS_RING}
                ${isDarkMode ? 'bg-slate-700 border-slate-500 text-white' : 'bg-slate-100 border-slate-400 text-slate-900'}
              `}
            >
              <span className="flex items-center gap-2">
                {gameMode === 'AI' ? (
                  <Bot size={20} className="text-purple-500" aria-hidden="true" />
                ) : (
                  <User size={20} className="text-blue-500" aria-hidden="true" />
                )}
                <span id={gameModeValueId}>{gameMode === 'AI' ? t.start_ai : t.start_pvp}</span>
              </span>
              <span className={`text-xs underline uppercase ${isDarkMode ? 'text-blue-300' : 'text-blue-700'}`} aria-hidden="true">Switch</span>
            </button>
          </div>

          <hr className={`border-t-2 ${isDarkMode ? 'border-slate-700' : 'border-slate-100'}`} />

          {/* Manual Dice Toggle */}
          <ModalSwitchField
            id="manual-dice-switch"
            label={t.manual_dice_label}
            description={t.manual_dice_desc}
            icon={<Dice6 size={20} aria-hidden="true" />}
            checked={manualDiceEnabled}
            onChange={setManualDiceEnabled}
            isDarkMode={isDarkMode}
          />

          <hr className={`border-t-2 ${isDarkMode ? 'border-slate-700' : 'border-slate-100'}`} />

          {/* Auto-Close Modals Toggle */}
          <div>
             <label className="flex items-center gap-2 font-bold mb-1 text-lg" id="auto-close-modals-label">
               <Clock size={20} aria-hidden="true" />
               {t.auto_close_modals_label}
             </label>
             <p className="text-xs mb-3 opacity-60" id="auto-close-modals-desc">{t.auto_close_modals_desc}</p>
             <button
               type="button"
               role="switch"
               aria-checked={autoCloseModals}
               aria-labelledby="auto-close-modals-label"
               aria-describedby="auto-close-modals-desc"
               data-setting-auto-close="true"
               onClick={() => setAutoCloseModals(!autoCloseModals)}
               className={`w-full flex items-center justify-between p-3 rounded-xl border-2 transition-all font-bold
                 ${autoCloseModals 
                   ? 'bg-green-600/20 border-green-500 text-green-600 dark:text-green-400' 
                   : (isDarkMode ? 'bg-slate-700 border-slate-600 text-slate-400' : 'bg-slate-100 border-slate-300 text-slate-500')}
               `}
             >
               <span>{autoCloseModals ? 'ON' : 'OFF'}</span>
               <div className={`w-10 h-6 rounded-full relative transition-colors ${autoCloseModals ? 'bg-green-500' : 'bg-slate-400'}`}>
                  <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all ${autoCloseModals ? 'left-5' : 'left-1'}`} />
               </div>
             </button>
          </div>

          <hr className={`border-t-2 ${isDarkMode ? 'border-slate-700' : 'border-slate-100'}`} />

          {/* Map Selector */}
          <ModalSelectField
            id="settings-circuit-select"
            label="Circuit / Tracciato"
            icon={<MapIcon size={20} aria-hidden="true" />}
            value={currentMapId}
            onChange={onMapChange}
            options={mapOptions}
            isDarkMode={isDarkMode}
            beforeSelect={<TrackPreview mapId={currentMapId} />}
          />

          <hr className={`border-t-2 ${isDarkMode ? 'border-slate-700' : 'border-slate-100'}`} />
          
          {/* Lap Selector */}
          <ModalToggleGroup
            legend={t.total_laps}
            icon={<RotateCw size={20} aria-hidden="true" />}
            options={lapOptions}
            value={totalLaps}
            onChange={onLapsChange}
            isDarkMode={isDarkMode}
          />

          <hr className={`border-t-2 ${isDarkMode ? 'border-slate-700' : 'border-slate-100'}`} />

        </div>

        <div className="mt-8 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className={`min-h-[40px] px-6 py-2 font-bold rounded-lg transition-colors ${MODAL_FOCUS_RING} ${
              isDarkMode ? 'bg-slate-700 hover:bg-slate-600 text-white' : 'bg-slate-200 hover:bg-slate-300 text-slate-900'
            }`}
          >
            {t.close}
          </button>
        </div>
      </div>
    </AccessibleDialog>
  );
}
