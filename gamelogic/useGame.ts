
import { useState, useEffect, useCallback, useRef } from 'react';
import { PlayerId, GameMode, PlayerState, GameLog, EventKey, TranslationKey, TrackDefinition } from '../types/index';
import { INITIAL_PLAYER_1, INITIAL_PLAYER_2, AVAILABLE_COLORS, DEFAULT_LAPS, MAP_ORDER } from '../gameConfig/constants';
import { MAPS } from '../gameConfig/maps/index';
import { calculateMove } from './gameEngine';

export const STORAGE_KEY = 'f1_paper_save_v3';
export const MAX_LOGS = 100;
export const SAVE_DEBOUNCE_MS = 200;
const AUTO_CLOSE_PREF_KEY = 'f1_paper_auto_close_modals';

export interface SavedState {
  gameMode: GameMode;
  activeMapId: string;
  turn: PlayerId;
  p1: PlayerState;
  p2: PlayerState;
  winner: PlayerId | null;
  logs: GameLog[];
  totalLaps: number;
  manualDiceEnabled: boolean;
  autoCloseModals?: boolean;
}

export function capLogs(logs: GameLog[]): GameLog[] {
  return logs.length > MAX_LOGS ? logs.slice(-MAX_LOGS) : logs;
}

export function appendLogEntry(prev: GameLog[], entry: GameLog): GameLog[] {
  return capLogs([...prev, entry]);
}

function writeSavedState(state: SavedState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (e) {
    console.error("Failed to save game", e);
  }
}

export function useGame() {
  const [initialized, setInitialized] = useState(false);
  const [activeMap, setActiveMap] = useState<TrackDefinition>(MAPS.australia);
  const [gameMode, setGameMode] = useState<GameMode>(null);
  const [turn, setTurn] = useState<PlayerId>(1);
  const [p1, setP1] = useState<PlayerState>(INITIAL_PLAYER_1);
  const [p2, setP2] = useState<PlayerState>(INITIAL_PLAYER_2);
  const [winner, setWinner] = useState<PlayerId | null>(null);
  const [logs, setLogs] = useState<GameLog[]>([]);
  const [totalLaps, setTotalLaps] = useState<number>(DEFAULT_LAPS);
  const [manualDiceEnabled, setManualDiceEnabled] = useState<boolean>(false);
  const [autoCloseModals, setAutoCloseModals] = useState<boolean>(true);
  const [isRolling, setIsRolling] = useState(false);

  const [modalState, setModalState] = useState<{
    isOpen: boolean;
    type: 'DICE' | 'EVENT' | 'MANUAL_INPUT';
    eventKey?: EventKey;
    rollValue?: number;
  }>({ isOpen: false, type: 'DICE' });

  const [pendingUpdate, setPendingUpdate] = useState<{
    playerId: PlayerId;
    landedPosition: number;
    finalPosition: number;
    newLaps: number;
    extraTurn: boolean;
    skipTurn: boolean;
    consecutiveSixes: number;
    eventKey: EventKey;
  } | null>(null);

  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingSaveRef = useRef<SavedState | null>(null);
  const immediateSaveRef = useRef(false);
  const prevGameModeRef = useRef<GameMode>(null);
  const prevWinnerRef = useRef<PlayerId | null>(null);

  const flushPendingSave = useCallback(() => {
    if (saveTimerRef.current !== null) {
      clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
    const pending = pendingSaveRef.current;
    if (!pending) return;
    pendingSaveRef.current = null;
    writeSavedState(pending);
  }, []);

  const addLog = useCallback((key: TranslationKey, args: Record<string, string|number> = {}, type: GameLog['type'] = 'info', playerColor?: string, playerId?: PlayerId) => {
    setLogs(prev => appendLogEntry(prev, { 
        id: `${Date.now().toString(36)}-${prev.length}`, 
        translationKey: key, 
        args, 
        type,
        playerColor,
        playerId
    }));
  }, []);

  useEffect(() => {
    const savedAutoClose = localStorage.getItem(AUTO_CLOSE_PREF_KEY);
    let resolvedAutoClose = savedAutoClose === null ? true : savedAutoClose !== 'false';

    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed: SavedState = JSON.parse(saved);
        const map = Object.values(MAPS).find(m => m.id === parsed.activeMapId) || MAPS.australia;
        setActiveMap(map);
        setGameMode(parsed.gameMode);
        setTurn(parsed.turn);
        setP1(parsed.p1);
        setP2(parsed.p2);
        setWinner(parsed.winner);
        setLogs(Array.isArray(parsed.logs) ? capLogs(parsed.logs) : []);
        setTotalLaps(parsed.totalLaps || DEFAULT_LAPS);
        setManualDiceEnabled(!!parsed.manualDiceEnabled);
        prevGameModeRef.current = parsed.gameMode;
        prevWinnerRef.current = parsed.winner;
        if (typeof parsed.autoCloseModals === 'boolean') {
          resolvedAutoClose = parsed.autoCloseModals;
        }
      }
    } catch (e) {
      console.error("Failed to load save", e);
    }
    setAutoCloseModals(resolvedAutoClose);
    setInitialized(true);
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handleFlush = () => {
      flushPendingSave();
    };
    window.addEventListener('pagehide', handleFlush);
    window.addEventListener('beforeunload', handleFlush);
    return () => {
      window.removeEventListener('pagehide', handleFlush);
      window.removeEventListener('beforeunload', handleFlush);
      flushPendingSave();
    };
  }, [flushPendingSave]);

  useEffect(() => {
    if (!initialized) return;
    if (saveTimerRef.current !== null) {
      clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }

    if (!gameMode) {
      pendingSaveRef.current = null;
      immediateSaveRef.current = false;
      prevGameModeRef.current = null;
      prevWinnerRef.current = winner;
      try {
        localStorage.removeItem(STORAGE_KEY);
      } catch (e) {
        console.error("Failed to clear save", e);
      }
      return;
    }

    const stateToSave: SavedState = {
      gameMode,
      activeMapId: activeMap.id,
      turn,
      p1,
      p2,
      winner,
      logs,
      totalLaps,
      manualDiceEnabled,
      autoCloseModals
    };

    const shouldWriteImmediately =
      immediateSaveRef.current ||
      !prevGameModeRef.current ||
      (winner !== null && winner !== prevWinnerRef.current);

    immediateSaveRef.current = false;
    prevGameModeRef.current = gameMode;
    prevWinnerRef.current = winner;

    if (shouldWriteImmediately) {
      pendingSaveRef.current = null;
      writeSavedState(stateToSave);
      return;
    }

    pendingSaveRef.current = stateToSave;
    saveTimerRef.current = setTimeout(() => {
      flushPendingSave();
    }, SAVE_DEBOUNCE_MS);
  }, [gameMode, activeMap, turn, p1, p2, winner, logs, totalLaps, manualDiceEnabled, autoCloseModals, initialized, flushPendingSave]);

  useEffect(() => {
    if (!initialized) return;
    localStorage.setItem(AUTO_CLOSE_PREF_KEY, String(autoCloseModals));
  }, [autoCloseModals, initialized]);

  useEffect(() => {
    if (!gameMode || winner || isRolling || modalState.isOpen) return;
    const currentPlayer = turn === 1 ? p1 : p2;
    if (currentPlayer.skipTurn) {
        const timer = setTimeout(() => {
            addLog('log_skip_turn', { player: currentPlayer.name }, 'warning', currentPlayer.hexColor, currentPlayer.id);
            const updateFn = turn === 1 ? setP1 : setP2;
            updateFn(prev => ({ ...prev, skipTurn: false }));
            setTurn(prev => prev === 1 ? 2 : 1);
        }, 1000);
        return () => clearTimeout(timer);
    }
  }, [turn, gameMode, winner, isRolling, modalState.isOpen, p1, p2, addLog]);

  const toggleMode = () => {
    const newMode = gameMode === 'AI' ? 'PVP' : 'AI';
    setGameMode(newMode);
    setP2(prev => ({
      ...prev,
      isAi: newMode === 'AI',
      name: newMode === 'AI' ? "CPU Bot" : (prev.name === "CPU Bot" ? "Player 2" : prev.name)
    }));
  };

  const changeMap = (mapId: string) => {
    const newMap = Object.values(MAPS).find(m => m.id === mapId) || MAPS.australia;
    setActiveMap(newMap);
    resetGame(newMap); 
  };

  const goToNextMap = () => {
    const currentIndex = MAP_ORDER.indexOf(activeMap.id);
    const nextIndex = (currentIndex + 1) % MAP_ORDER.length;
    const nextMapId = MAP_ORDER[nextIndex];
    const nextMap = (MAPS as any)[nextMapId] || MAPS.australia;
    setActiveMap(nextMap);
    resetGame(nextMap);
  };
  
  const startGame = (mode: GameMode) => {
    immediateSaveRef.current = true;
    setGameMode(mode);
    setP1({ ...INITIAL_PLAYER_1 });
    setP2({ 
      ...INITIAL_PLAYER_2, 
      name: mode === 'AI' ? "CPU Bot" : "Player 2",
      isAi: mode === 'AI'
    });
    setLogs([]);
    setWinner(null);
    setTurn(1);
    addLog('log_start', {}, 'info');
  };

  const resetGame = (newMap?: TrackDefinition) => {
    if (!gameMode) return; 
    immediateSaveRef.current = true;
    setTurn(1);
    setP1({ ...INITIAL_PLAYER_1, name: p1.name });
    setP2({ 
        ...INITIAL_PLAYER_2,
        name: p2.name, 
        isAi: p2.isAi
    });
    setWinner(null);
    setLogs([]);
    setModalState({ isOpen: false, type: 'DICE' });
    if(newMap) setActiveMap(newMap);
    addLog('log_start', {}, 'info');
  };

  const processRollResult = (roll: number) => {
    const currentPlayer = turn === 1 ? p1 : p2;
    const result = calculateMove(currentPlayer, roll, activeMap, totalLaps);
    addLog(result.translationKey, result.logArgs, result.logType, currentPlayer.hexColor, currentPlayer.id);
    setPendingUpdate({
      playerId: turn,
      landedPosition: result.landedPosition,
      finalPosition: result.newPosition,
      newLaps: result.newLaps,
      extraTurn: result.extraTurn,
      skipTurn: result.skipTurn,
      consecutiveSixes: result.consecutiveSixes,
      eventKey: result.eventKey
    });
    setModalState({
      isOpen: true,
      type: 'DICE',
      rollValue: roll,
      eventKey: result.eventKey
    });
  };

  const handleModalClose = () => {
    setModalState(prev => ({ ...prev, isOpen: false }));
    if (!pendingUpdate) return;
    if (modalState.type === 'DICE') {
      const updateFn = pendingUpdate.playerId === 1 ? setP1 : setP2;
      updateFn(prev => ({
          ...prev,
          position: pendingUpdate.landedPosition,
          lastRoll: modalState.rollValue || prev.lastRoll,
          consecutiveSixes: pendingUpdate.consecutiveSixes
      }));
      
      // If Engine Failure, skip animation delays and go straight to event
      if (pendingUpdate.eventKey === 'ENGINE_FAILURE') {
         setModalState({ isOpen: true, type: 'EVENT', eventKey: 'ENGINE_FAILURE' });
         return;
      }

      const currentPos = pendingUpdate.playerId === 1 ? p1.position : p2.position;
      let distance = Math.abs(pendingUpdate.landedPosition - currentPos);
      if (pendingUpdate.landedPosition < currentPos) {
          distance = (activeMap.totalCells - currentPos) + pendingUpdate.landedPosition;
      }
      const animationDelay = (distance * 200) + 400;
      const isSpecialEvent = modalState.eventKey && modalState.eventKey !== 'NORMAL_MOVE' && modalState.eventKey !== 'LAP_COMPLETE';
      if (isSpecialEvent) {
        setTimeout(() => {
            setModalState({ isOpen: true, type: 'EVENT', eventKey: modalState.eventKey });
        }, animationDelay);
      } else {
        setTimeout(() => { finishTurnLogic(); }, animationDelay);
      }
    } 
    else if (modalState.type === 'EVENT') {
       if (pendingUpdate.eventKey === 'ENGINE_FAILURE') {
            // Instant Loss Logic
            finishTurnLogic();
            return;
       }

       const updateFn = pendingUpdate.playerId === 1 ? setP1 : setP2;
       updateFn(prev => ({
           ...prev,
           position: pendingUpdate.finalPosition,
           laps: pendingUpdate.newLaps
       }));
       setTimeout(() => { finishTurnLogic(); }, 500); 
    }
  };

  const finishTurnLogic = () => {
    if (!pendingUpdate) return;
    const { playerId, newLaps, skipTurn, extraTurn, eventKey } = pendingUpdate;

    if (eventKey === 'ENGINE_FAILURE') {
        // Player 1 blew up? Player 2 wins.
        setWinner(playerId === 1 ? 2 : 1);
        setIsRolling(false);
        setPendingUpdate(null);
        return;
    }

    const updateFn = playerId === 1 ? setP1 : setP2;
    updateFn(prev => ({
        ...prev,
        position: pendingUpdate.finalPosition,
        laps: pendingUpdate.newLaps,
        skipTurn: skipTurn
    }));
    
    if (newLaps > totalLaps) setWinner(playerId);
    else if (!extraTurn) setTurn(prev => prev === 1 ? 2 : 1);
    setIsRolling(false);
    setPendingUpdate(null);
  };

  const performRoll = useCallback(() => {
    if (winner || isRolling) return;
    const currentPlayer = turn === 1 ? p1 : p2;
    if (currentPlayer.skipTurn) return;

    if (manualDiceEnabled && !currentPlayer.isAi) {
      setModalState({ isOpen: true, type: 'MANUAL_INPUT' });
      return;
    }

    setIsRolling(true);
    setTimeout(() => {
      let s = (Date.now() + logs.length) >>> 0;
      try {
        if (typeof window !== 'undefined') {
          const m = /(?:^|[#&])seed=(\d+)/.exec(window.location.hash);
          const q = new URLSearchParams(window.location.search).get('seed');
          const raw = m?.[1] ?? (q && /^\d+$/.test(q) ? q : null);
          if (raw) s = (Number.parseInt(raw, 10) + logs.length) >>> 0;
        }
      } catch { /* ignore */ }
      s = (s + 0x6d2b79f5) | 0;
      let h = Math.imul(s ^ (s >>> 15), 1 | s);
      h = (h + Math.imul(h ^ (h >>> 7), 61 | h)) ^ h;
      const rand = ((h ^ (h >>> 14)) >>> 0) / 4294967296;
      const roll = Math.floor(rand * 6) + 1;
      processRollResult(roll);
    }, 500);
  }, [winner, isRolling, turn, p1, p2, activeMap, totalLaps, manualDiceEnabled]);

  useEffect(() => {
    if (gameMode === 'AI' && turn === 2 && !winner && !isRolling && !modalState.isOpen) {
      if (!p2.skipTurn) {
          const timer = setTimeout(() => { performRoll(); }, 1500);
          return () => clearTimeout(timer);
      }
    }
  }, [turn, gameMode, winner, isRolling, performRoll, modalState.isOpen, p2.skipTurn]);

  return {
    gameMode,
    toggleMode,
    activeMap,
    changeMap,
    goToNextMap,
    turn,
    p1,
    p2,
    winner,
    logs,
    isRolling,
    startGame,
    resetGame,
    performRoll,
    processRollResult,
    updatePlayerName: (id: PlayerId, name: string) => id === 1 ? setP1(p => ({...p, name})) : setP2(p => ({...p, name})),
    updatePlayerColor: (id: PlayerId, idx: number) => {
      const c = AVAILABLE_COLORS[idx];
      const u = (p: PlayerState) => ({...p, color: c.tailwind, borderColor: c.border, hexColor: c.hex, hexBorderColor: c.borderHex});
      if (id === 1) setP1(u); else setP2(u);
    },
    modalState,
    handleModalClose,
    totalLaps,
    changeTotalLaps: setTotalLaps,
    manualDiceEnabled,
    setManualDiceEnabled,
    autoCloseModals,
    setAutoCloseModals
  };
}