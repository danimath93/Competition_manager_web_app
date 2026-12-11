import React, { useEffect, useState } from 'react';
import { Alert, Button, Dialog, DialogActions, DialogContent, DialogTitle, MenuItem, TextField, Typography } from '@mui/material';
import { CompetitionTipologyLabels } from '../../constants/enums/CompetitionEnums';
import { JudgeRole } from '../../constants/enums/JudgeEnums';
import { byType, getCategoryTypeId, JUDGED_TYPE_IDS } from './judgingPanelUtils';

const NONE = 'none'; // toglie la commissione
const KEEP = 'keep'; // categorie con commissioni diverse: lascia quelle attuali

const getPanelLabel = (panel) => {
  const chief = panel.assignments.find((a) => a.role === JudgeRole.CHIEF)?.judge;
  return `Commissione ${panel.number}${chief ? ` (${chief.cognome} ${chief.nome})` : ''}`;
};

/**
 * Imposta la commissione di una o più categorie, con una scelta per ogni specialità presente.
 * onConfirm riceve [{ categoryId, judgingPanelId | null }]
 */
const PanelAssignmentModal = ({ open, onClose, onConfirm, categories, panels }) => {
  const [values, setValues] = useState({}); // scelte dell'utente: { [typeId]: id della commissione | NONE | KEEP }
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!open) return;
    setValues({});
    setError(null);
  }, [open]);

  const categoriesByType = byType((typeId) => categories.filter((cat) => getCategoryTypeId(cat) === typeId));
  const typeIds = JUDGED_TYPE_IDS.filter((typeId) => categoriesByType[typeId].length > 0);
  const excludedCount = categories.filter((cat) => !JUDGED_TYPE_IDS.includes(getCategoryTypeId(cat))).length;
  const canConfirm = typeIds.some((typeId) => panels.some((panel) => panel.competitionTypeId === typeId));

  // Valore iniziale: la commissione attuale, se è la stessa per tutte le categorie della specialità
  const getInitialValue = (typeId) => {
    const ids = [...new Set(categoriesByType[typeId].map((cat) => cat.judgingPanelId ?? NONE))];
    return ids.length > 1 ? KEEP : ids[0];
  };

  const getValue = (typeId) => values[typeId] ?? getInitialValue(typeId);

  const handleConfirm = async () => {
    const assignments = typeIds
      .filter((typeId) => getValue(typeId) !== KEEP)
      .flatMap((typeId) =>
        categoriesByType[typeId].map((cat) => ({ categoryId: cat.id, judgingPanelId: getValue(typeId) === NONE ? null : getValue(typeId) }))
      );

    setSaving(true);
    setError(null);
    try {
      if (assignments.length > 0) await onConfirm(assignments);
      onClose();
    } catch (err) {
      setError(err?.message || "Errore nell'assegnazione della commissione");
    } finally {
      setSaving(false);
    }
  };

  const renderType = (typeId) => {
    const typePanels = panels.filter((panel) => panel.competitionTypeId === typeId);
    const count = categoriesByType[typeId].length;
    const label = `${CompetitionTipologyLabels[typeId]}${categories.length > 1 ? ` (${count} ${count === 1 ? 'categoria' : 'categorie'})` : ''}`;

    if (typePanels.length === 0) {
      return (
        <Alert key={typeId} severity="warning">
          {label}: nessuna commissione disponibile. Creala prima dalla pool arbitrale.
        </Alert>
      );
    }
    return (
      <TextField
        key={typeId}
        select
        fullWidth
        label={label}
        value={getValue(typeId)}
        onChange={(e) => setValues((prev) => ({ ...prev, [typeId]: e.target.value }))}>
        {getInitialValue(typeId) === KEEP && <MenuItem value={KEEP}>Commissioni diverse: non modificare</MenuItem>}
        <MenuItem value={NONE}>Nessuna</MenuItem>
        {typePanels.map((panel) => (
          <MenuItem key={panel.id} value={panel.id}>
            {getPanelLabel(panel)}
          </MenuItem>
        ))}
      </TextField>
    );
  };

  return (
    <Dialog open={open} onClose={saving ? undefined : onClose} maxWidth="sm" fullWidth>
      <DialogTitle>
        Imposta commissione
        <Typography variant="body2" color="text.secondary">
          {categories.length === 1 ? categories[0].nome : `${categories.length} categorie selezionate`}
        </Typography>
      </DialogTitle>
      <DialogContent sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: '8px !important' }}>
        {typeIds.map(renderType)}
        {excludedCount > 0 && (
          <Alert severity="info">
            Le attività complementari non prevedono una commissione: {excludedCount === 1 ? '1 categoria esclusa' : `${excludedCount} categorie escluse`}.
          </Alert>
        )}
        {error && <Alert severity="error">{error}</Alert>}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} color="secondary" disabled={saving}>
          Annulla
        </Button>
        <Button onClick={handleConfirm} variant="contained" disabled={saving || !canConfirm}>
          Conferma
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default PanelAssignmentModal;
