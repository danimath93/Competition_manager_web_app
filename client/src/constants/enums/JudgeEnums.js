// Livelli dei giudici (devono coincidere con l'ENUM del modello Giudice lato server)
export const JudgeLevel = Object.freeze({
  I: 'I',
  II: 'II',
  III: 'III',
});

export const JUDGE_LEVEL_OPTIONS = Object.values(JudgeLevel);

export const DEFAULT_JUDGE_NATION = 'Italia';

// Ruoli in commissione (devono coincidere con l'ENUM del modello JudgeAssignment lato server)
export const JudgeRole = Object.freeze({
  CHIEF: 'C',
  JUDGE: 'J',
  MIXED: 'M',
  RESERVE: 'R',
  TABLE: 'T',
});

export const JudgeRoleLabels = Object.freeze({
  [JudgeRole.CHIEF]: 'Capo commissione',
  [JudgeRole.JUDGE]: 'Giudice',
  [JudgeRole.MIXED]: 'Misto (giudice / tavolo)',
  [JudgeRole.RESERVE]: 'Riserva',
  [JudgeRole.TABLE]: 'Tavolo',
});

// Ordine di visualizzazione e di riempimento automatico: i livelli più alti occupano i primi ruoli
export const JUDGE_ROLE_ORDER = [JudgeRole.CHIEF, JudgeRole.JUDGE, JudgeRole.MIXED, JudgeRole.RESERVE, JudgeRole.TABLE];

// Posti predefiniti per commissione. Il capo commissione è sempre uno
export const DEFAULT_ROLE_COUNTS = Object.freeze({
  [JudgeRole.CHIEF]: 1,
  [JudgeRole.JUDGE]: 4,
  [JudgeRole.MIXED]: 0,
  [JudgeRole.RESERVE]: 0,
  [JudgeRole.TABLE]: 2,
});
