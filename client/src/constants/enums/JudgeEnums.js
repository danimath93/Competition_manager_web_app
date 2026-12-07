// Livelli dei giudici (devono coincidere con l'ENUM del modello Giudice lato server)
export const JudgeLevel = Object.freeze({
  I: 'I',
  II: 'II',
  III: 'III',
});

export const JUDGE_LEVEL_OPTIONS = Object.values(JudgeLevel);

export const DEFAULT_JUDGE_NATION = 'Italia';
