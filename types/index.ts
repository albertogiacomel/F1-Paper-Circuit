
export type PlayerId = 1 | 2;
export type GameMode = 'PVP' | 'AI' | null;
export type Language = 'it' | 'en';

export type LogType = 'info' | 'success' | 'danger' | 'warning';

export type TranslationKey = 
  | 'title' | 'start_pvp' | 'start_pvp_desc' | 'start_ai' | 'start_ai_desc' | 'reset' | 'play_again' | 'next_race' | 'winner' | 'wins' | 'race_finished' | 'rolling' | 'ai_thinking' | 'roll_dice' | 'enter_dice' | 'race_telemetry' | 'waiting_start' | 'pos' | 'laps' | 'last_roll' | 'your_turn' | 'settings' | 'language' | 'close' | 'start_finish_label' | 'settings_title' | 'total_laps' | 'version' | 'help_title' | 'rule_movement_title' | 'rule_movement_desc' | 'rule_six_title' | 'rule_six_desc' | 'rule_pit_title' | 'rule_pit_desc' | 'rule_danger_title' | 'rule_danger_desc' | 'rule_drs_title' | 'rule_drs_desc' | 'rule_win_title' | 'rule_win_desc' | 'rule_engine_title' | 'rule_engine_desc' | 'manual_dice_label' | 'manual_dice_desc' | 'auto_close_modals_label' | 'auto_close_modals_desc' | 'game_mode_label' | 'select_value'
  | 'modal_continue' | 'modal_pause' | 'modal_resume' | 'modal_closing_in' | 'modal_timer_paused' | 'modal_keyboard_hint' | 'modal_enter_dice_title' | 'modal_you_rolled'
  | 'edit_player' | 'player_name_label' | 'save_player' | 'select_team_color'
  | 'log_start' | 'log_roll' | 'log_roll_6' | 'log_lap_complete' | 'log_finish' | 'log_pitstop' | 'log_danger' | 'log_move_back' | 'log_drs' | 'log_skip_turn' | 'log_engine_failure'
  | 'track_map_title' | 'track_map_summary' | 'track_map_none';

export interface GameLog {
  id: string;
  translationKey: TranslationKey; 
  args?: Record<string, string | number>; 
  type: LogType;
  playerColor?: string; // Hex color del player
  playerId?: PlayerId;
}

export interface PlayerState {
  id: PlayerId;
  position: number;
  laps: number; 
  lastRoll: number | null;
  name: string;
  color: string; 
  borderColor: string; 
  hexColor: string; 
  hexBorderColor: string; 
  isAi: boolean;
  skipTurn?: boolean;
  consecutiveSixes: number;
}

export type EventKey = 'PIT_STOP' | 'DANGER_ZONE' | 'NORMAL_MOVE' | 'FINISH' | 'DRS_ZONE' | 'LAP_COMPLETE' | 'ENGINE_FAILURE';

export interface MoveResult {
  landedPosition: number; 
  newPosition: number;    
  newLaps: number; 
  translationKey: TranslationKey; 
  logArgs: Record<string, string | number>;
  logType: LogType;
  extraTurn: boolean;
  skipTurn: boolean;
  eventKey: EventKey;
  rollValue: number;
  consecutiveSixes: number;
}

export interface Point {
  x: number;
  y: number;
}

export interface TrackDefinition {
  id: string;
  name: string;
  totalCells: number;
  path: Point[];
  svgPath: string;
  pitStops: number[];
  dangerZones: number[];
  drsZones: number[];
  complete: boolean; // Flag per tracciati già elaborati
}

export interface TeamColor {
  id: string;
  teamName: string;
  tailwind: string;
  border: string;
  hex: string;
  borderHex: string;
  textLight: string;
  textDark: string;
}