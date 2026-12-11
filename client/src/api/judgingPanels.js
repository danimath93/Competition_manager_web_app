import axios from './axios';

// Commissioni di una competizione (tutte le specialità)
export const getJudgingPanels = async (competitionId) => {
  try {
    const response = await axios.get(`/judging-panels/competition/${competitionId}`);
    return response.data;
  } catch (error) {
    console.error('Errore durante il caricamento delle commissioni:', error);
    throw error;
  }
};

// Sovrascrive le commissioni della competizione e ritorna quelle salvate
export const saveJudgingPanels = async (competitionId, panels) => {
  try {
    const response = await axios.put(`/judging-panels/competition/${competitionId}`, { panels });
    return response.data;
  } catch (error) {
    console.error('Errore durante il salvataggio delle commissioni:', error);
    throw error;
  }
};

// Imposta la commissione delle categorie. assignments: [{ categoryId, judgingPanelId | null }]
export const assignCategoriesToPanels = async (competitionId, assignments) => {
  try {
    const response = await axios.put(`/judging-panels/competition/${competitionId}/categories`, { assignments });
    return response.data;
  } catch (error) {
    console.error("Errore durante l'assegnazione delle commissioni:", error);
    throw error;
  }
};
