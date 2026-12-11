import { CompetitionTipology } from '../../constants/enums/CompetitionEnums';
import { DEFAULT_ROLE_COUNTS, JudgeLevel, JudgeRole, JUDGE_ROLE_ORDER } from '../../constants/enums/JudgeEnums';

/*
 * Struttura di lavoro di una commissione: { id?, categoriesCount, slots: [{ key, role, judgeId | null }] }
 * Uno slot con judgeId null è un posto vuoto.
 */

// Specialità che richiedono la pool arbitrale (le attività complementari no)
export const JUDGED_TYPE_IDS = [CompetitionTipology.QUYEN, CompetitionTipology.COMBATTIMENTO];

// Specialità di una categoria
export const getCategoryTypeId = (category) => category.tipoCategoria?.tipoCompetizione?.id;

// Oggetto { [typeId]: valore } con una voce per specialità
export const byType = (getValue) => Object.fromEntries(JUDGED_TYPE_IDS.map((typeId) => [typeId, getValue(typeId)]));

const LEVEL_RANK = { [JudgeLevel.III]: 3, [JudgeLevel.II]: 2, [JudgeLevel.I]: 1 };

let slotCounter = 0;
export const createSlot = (role, judgeId = null) => ({ key: `slot_${slotCounter++}`, role, judgeId });

// Dal livello più alto al più basso, poi in ordine alfabetico
export const sortJudgesByLevel = (judges) =>
  [...judges].sort(
    (a, b) => (LEVEL_RANK[b.livello] || 0) - (LEVEL_RANK[a.livello] || 0) || `${a.cognome} ${a.nome}`.localeCompare(`${b.cognome} ${b.nome}`)
  );

// Le commissioni già salvate vengono riutilizzate in ordine, così restano collegate alle loro categorie
const createPanel = (savedPanel, slots) => ({ id: savedPanel?.id, categoriesCount: savedPanel?.categoriesCount || 0, slots });

/**
 * Genera le commissioni con i posti richiesti, riempiendoli un ruolo alla volta, un giudice per commissione a giro.
 * Ogni giudice viene usato una sola volta; nelle modifiche manuali può invece comparire in più commissioni.
 */
export const generatePanels = ({ counts, judges, savedPanels }) => {
  const panels = counts.map((panelCounts, index) =>
    createPanel(
      savedPanels[index],
      JUDGE_ROLE_ORDER.flatMap((role) => Array.from({ length: role === JudgeRole.CHIEF ? 1 : panelCounts[role] }, () => createSlot(role)))
    )
  );

  const queue = sortJudgesByLevel(judges);
  JUDGE_ROLE_ORDER.forEach((role) => {
    const slotsByPanel = panels.map((panel) => panel.slots.filter((slot) => slot.role === role));
    const rounds = Math.max(0, ...slotsByPanel.map((slots) => slots.length));
    for (let round = 0; round < rounds; round += 1) {
      slotsByPanel.forEach((slots) => {
        if (slots[round] && queue.length > 0) slots[round].judgeId = queue.shift().id;
      });
    }
  });
  return panels;
};

// Porta le commissioni al numero richiesto mantenendo quelle esistenti e svuotando i posti dei giudici non più selezionati
export const adaptPanels = ({ panels, length, judgeIds, savedPanels }) =>
  Array.from({ length }, (_, index) => {
    const panel = panels[index];
    if (!panel) return createPanel(savedPanels[index], [createSlot(JudgeRole.CHIEF)]);
    return {
      ...panel,
      slots: panel.slots.map((slot) => (slot.judgeId !== null && !judgeIds.includes(slot.judgeId) ? { ...slot, judgeId: null } : slot)),
    };
  });

// Dal formato del server a quello di lavoro, per una specialità
export const fromServer = (serverPanels, typeId) =>
  serverPanels
    .filter((panel) => panel.competitionTypeId === typeId)
    .map((panel) => {
      const slots = panel.assignments.map((a) => createSlot(a.role, a.judgeId));
      // La riga del capo commissione è sempre presente e sempre la prima
      const chiefSlot = slots.find((slot) => slot.role === JudgeRole.CHIEF) || createSlot(JudgeRole.CHIEF);
      return { id: panel.id, categoriesCount: panel.categories.length, slots: [chiefSlot, ...slots.filter((slot) => slot !== chiefSlot)] };
    });

// Dal formato di lavoro a quello del server: i posti vuoti non vengono salvati
export const toServer = (panelsByType) =>
  JUDGED_TYPE_IDS.flatMap((typeId) =>
    panelsByType[typeId].map((panel) => ({
      id: panel.id,
      competitionTypeId: typeId,
      assignments: panel.slots.filter((slot) => slot.judgeId !== null).map(({ judgeId, role }) => ({ judgeId, role })),
    }))
  );

export const getPanelsJudgeIds = (panels) => panels.flatMap((panel) => panel.slots.map((slot) => slot.judgeId)).filter((id) => id !== null);

// true se il posto di capo commissione è occupato
export const hasChief = (panel) => panel.slots.some((slot) => slot.role === JudgeRole.CHIEF && slot.judgeId !== null);

export const getPanelsCounts = (panels) =>
  panels.map((panel) => Object.fromEntries(JUDGE_ROLE_ORDER.map((role) => [role, panel.slots.filter((slot) => slot.role === role).length])));

// Modifica il numero di commissioni mantenendo i valori già inseriti
export const resizeCounts = (counts, length) => Array.from({ length }, (_, index) => counts[index] || { ...DEFAULT_ROLE_COUNTS });

// Numero minimo di commissioni: quelle con categorie assegnate non si possono eliminare
export const getMinPanels = (savedPanels) => savedPanels.reduce((min, panel, index) => (panel.categoriesCount > 0 ? index + 1 : min), 0);
