
import { Language, TranslationKey } from '../../types/index';

export const TRANSLATIONS: Record<Language, Record<TranslationKey, string>> = {
  it: {
    title: 'F1 PAPER CIRCUIT',
    start_pvp: '1 VS 1 LOCALE',
    start_pvp_desc: 'Gioca contro un amico',
    start_ai: '1 VS AI BOT',
    start_ai_desc: 'Sfida il computer',
    reset: 'Riavvia',
    play_again: 'Gioca Ancora',
    next_race: 'Prossima Gara',
    winner: 'VINCITORE!',
    wins: 'vince il trofeo!',
    race_finished: 'Gara Terminata',
    rolling: 'Lancio...',
    ai_thinking: 'AI sta pensando...',
    roll_dice: 'Lancia Dado',
    enter_dice: 'Inserisci Dado',
    race_telemetry: 'Telemetria Gara',
    waiting_start: 'In attesa dello start...',
    pos: 'POS',
    laps: 'GIRI',
    last_roll: 'DADO',
    your_turn: 'IL TUO TURNO',
    settings: 'Impostazioni',
    language: 'Lingua',
    close: 'Chiudi',
    start_finish_label: 'START / FINISH', 
    settings_title: 'CONFIGURAZIONE',
    total_laps: 'Giri Totali',
    version: 'Versione',
    help_title: 'REGOLAMENTO DI GARA',
    rule_movement_title: 'MOVIMENTO',
    rule_movement_desc: 'Lancia il dado per avanzare lungo il tracciato.',
    rule_six_title: 'IL 6 MAGICO',
    rule_six_desc: 'Se ottieni un 6, guadagni immediatamente un turno extra!',
    rule_pit_title: 'PIT STOP',
    rule_pit_desc: 'Fermarsi ai Box ti farà saltare il turno successivo.',
    rule_danger_title: 'ZONA PERICOLO',
    rule_danger_desc: 'Evita i detriti! Se ci finisci sopra, arretri di 1 posizione.',
    rule_drs_title: 'ZONA DRS',
    rule_drs_desc: 'Attiva l\'ala mobile per scattare avanti di 2 caselle extra.',
    rule_win_title: 'VITTORIA',
    rule_win_desc: 'Completa tutti i giri previsti e taglia il traguardo per primo.',
    rule_engine_title: 'ROTTURA MOTORE',
    rule_engine_desc: 'Attenzione! Se fai tre 6 di fila, il motore esplode e vieni eliminato.',
    manual_dice_label: 'DADO FISICO',
    manual_dice_desc: 'Inserisci manualmente il valore del dado reale.',
    game_mode_label: 'MODALITÀ GARA',
    select_value: 'Seleziona valore uscito',

    // Game Logs
    log_start: 'Gara Iniziata! Buona fortuna!',
    log_roll: '{player} ha tirato {roll}.',
    log_roll_6: '{player} ha fatto 6! Tira ancora! 🎲',
    log_lap_complete: 'Giro {lap} iniziato!',
    log_finish: '{player} vince la gara!',
    log_pitstop: 'PIT STOP! {player} si ferma per un turno.',
    log_danger: 'PERICOLO! {player} perde terreno. ⚠️',
    log_move_back: 'Arretra di 1 casella.',
    log_drs: 'DRS ATTIVO! {player} guadagna velocità! ⚡',
    log_skip_turn: '{player} è ai Box. Salta il turno.',
    log_engine_failure: 'ROTTURA MOTORE! {player} ha fatto troppi fuori giri! 💥',

    // Track Map Accessibility
    track_map_title: 'Mappa del circuito {circuit}',
    track_map_summary: 'Tracciato di {total} caselle. {p1Name} alla casella {p1Pos}, giro {p1Lap}. {p2Name} alla casella {p2Pos}, giro {p2Lap}. Pit Stop: {pitStops}. Zone Pericolo: {dangerZones}. Zone DRS: {drsZones}.',
    track_map_none: 'nessuna'
  },
  en: {
    title: 'F1 PAPER CIRCUIT',
    start_pvp: '1 VS 1 LOCAL',
    start_pvp_desc: 'Play against a friend',
    start_ai: '1 VS AI BOT',
    start_ai_desc: 'Challenge the computer',
    reset: 'Reset',
    play_again: 'Play Again',
    next_race: 'Next Grand Prix',
    winner: 'WINNER!',
    wins: 'takes the trophy!',
    race_finished: 'Race Finished',
    rolling: 'Rolling...',
    ai_thinking: 'AI is thinking...',
    roll_dice: 'Roll Dice',
    enter_dice: 'Enter Dice',
    race_telemetry: 'Race Telemetry',
    waiting_start: 'Waiting for start...',
    pos: 'POS',
    laps: 'LAPS',
    last_roll: 'ROLL',
    your_turn: 'YOUR TURN',
    settings: 'Settings',
    language: 'Language',
    close: 'Close',
    start_finish_label: 'START / FINISH', 
    settings_title: 'CONFIGURATION',
    total_laps: 'Total Laps',
    version: 'Version',
    help_title: 'RACE RULES',
    rule_movement_title: 'MOVEMENT',
    rule_movement_desc: 'Roll the dice to move your car along the track.',
    rule_six_title: 'THE MAGIC 6',
    rule_six_desc: 'Rolling a 6 grants you an immediate extra turn!',
    rule_pit_title: 'PIT STOP',
    rule_pit_desc: 'Landing in the pits will cause you to skip your next turn.',
    rule_danger_title: 'DANGER ZONE',
    rule_danger_desc: 'Watch out! Landing here moves you back 1 space.',
    rule_drs_title: 'DRS ZONE',
    rule_drs_desc: 'Open your rear wing to boost forward 2 extra spaces.',
    rule_win_title: 'WINNING',
    rule_win_desc: 'Complete all required laps and cross the finish line first.',
    rule_engine_title: 'ENGINE FAILURE',
    rule_engine_desc: 'Warning! Rolling three 6s in a row blows your engine and eliminates you.',
    manual_dice_label: 'PHYSICAL DICE',
    manual_dice_desc: 'Manually input the value from your real dice.',
    game_mode_label: 'RACE MODE',
    select_value: 'Select the rolled value',

    // Game Logs
    log_start: 'Race Started! Good luck!',
    log_roll: '{player} rolled a {roll}.',
    log_roll_6: '{player} rolled a 6! Roll again! 🎲',
    log_lap_complete: 'Lap {lap} started!',
    log_finish: '{player} wins the race!',
    log_pitstop: 'PIT STOP! {player} stops for 1 turn.',
    log_danger: 'DANGER! {player} moves back. ⚠️',
    log_move_back: 'Moves back 1 space.',
    log_drs: 'DRS ENABLED! {player} boosts forward! ⚡',
    log_skip_turn: '{player} is in the Pits. Turn skipped.',
    log_engine_failure: 'ENGINE BLOWN! {player} pushed too hard! 💥',

    // Track Map Accessibility
    track_map_title: '{circuit} circuit map',
    track_map_summary: 'Track with {total} spaces. {p1Name} at space {p1Pos}, lap {p1Lap}. {p2Name} at space {p2Pos}, lap {p2Lap}. Pit Stops: {pitStops}. Danger Zones: {dangerZones}. DRS Zones: {drsZones}.',
    track_map_none: 'none'
  }
};

export function formatTranslation(
  language: Language,
  key: TranslationKey,
  args?: Record<string, string | number>
): string {
  const template = TRANSLATIONS[language][key];
  if (!template) return key;
  if (!args) return template;

  return Object.entries(args).reduce((acc, [argKey, value]) => {
    return acc.replace(`{${argKey}}`, String(value));
  }, template);
}
