import React, { useEffect, useState } from 'react';
import { Alert, Box, Button, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle, IconButton } from '@mui/material';
import { Close } from '@mui/icons-material';
import { loadAllJudges } from '../../api/judges';
import { getJudgingPanels, saveJudgingPanels } from '../../api/judgingPanels';
import { CompetitionTipologyLabels } from '../../constants/enums/CompetitionEnums';
import { DEFAULT_ROLE_COUNTS } from '../../constants/enums/JudgeEnums';
import HorizontalStepper from '../common/HorizontalStepper';
import ConfirmActionModal from '../common/ConfirmActionModal';
import JudgeSelectionStep from './JudgeSelectionStep';
import PanelSetupStep from './PanelSetupStep';
import PanelCompositionStep from './PanelCompositionStep';
import PanelSummaryStep from './PanelSummaryStep';
import {
  adaptPanels,
  byType,
  fromServer,
  generatePanels,
  getMinPanels,
  getPanelsCounts,
  getPanelsJudgeIds,
  hasChief,
  JUDGED_TYPE_IDS,
  resizeCounts,
  toServer,
} from './judgingPanelUtils';

const STEPS = [
  { label: 'Selezione giudici', number: 1 },
  { label: 'Commissioni', number: 2 },
  { label: 'Composizione', number: 3 },
  { label: 'Riepilogo', number: 4 },
];

// Stato di lavoro a partire dalle commissioni salvate. I valori a oggetto sono divisi per specialità
const buildPool = (serverPanels) => {
  const saved = byType((typeId) => fromServer(serverPanels, typeId));
  return {
    saved,
    panels: saved,
    selection: byType((typeId) => getPanelsJudgeIds(saved[typeId])),
    counts: byType((typeId) => (saved[typeId].length > 0 ? getPanelsCounts(saved[typeId]) : resizeCounts([], 1))),
    sharedCounts: byType(() => ({ ...DEFAULT_ROLE_COUNTS })),
    applyToAll: byType(() => true),
    autoGenerate: false,
    dirty: false,
  };
};

/**
 * Modale a tutto schermo per comporre le commissioni giudicanti di una competizione, per Quyen e Combattimento.
 */
const JudgingPanelsModal = ({ open, onClose, competitionId }) => {
  const [judges, setJudges] = useState([]);
  const [pool, setPool] = useState(null); // null finché non caricato
  const [step, setStep] = useState(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [confirmClose, setConfirmClose] = useState(false);

  useEffect(() => {
    if (!open) return undefined;
    let cancelled = false;

    setPool(null);
    setStep(0);
    setError(null);
    setSuccess(null);
    Promise.all([loadAllJudges(), getJudgingPanels(competitionId)])
      .then(([judgesData, panelsData]) => {
        if (cancelled) return;
        setJudges(judgesData);
        setPool(buildPool(panelsData));
        // Con commissioni già salvate si parte dal riepilogo
        if (panelsData.length > 0) setStep(STEPS.length - 1);
      })
      .catch((err) => {
        if (!cancelled) setError(err?.message || 'Errore nel caricamento dei dati');
      });

    return () => {
      cancelled = true;
    };
  }, [open, competitionId]);

  const getSelectedJudges = (typeId) => judges.filter((j) => pool.selection[typeId].includes(j.id));

  const updatePool = (changes) => setPool((prev) => ({ ...prev, ...changes }));

  const setTypePanels = (typeId, panels) => {
    setError(null);
    setPool((prev) => ({ ...prev, panels: { ...prev.panels, [typeId]: panels }, dirty: true }));
  };

  const isSetupBlocked = pool ? JUDGED_TYPE_IDS.some((typeId) => pool.counts[typeId].length < getMinPanels(pool.saved[typeId])) : false;

  const goToStep = (nextStep) => {
    setError(null);
    setSuccess(null);
    setStep(nextStep);
  };

  // Passa alla composizione: genera le commissioni oppure mantiene quelle attuali, adattandone il numero
  const handleCompose = () => {
    if (pool.autoGenerate) {
      updatePool({
        panels: byType((typeId) =>
          generatePanels({
            counts: pool.applyToAll[typeId] ? pool.counts[typeId].map(() => pool.sharedCounts[typeId]) : pool.counts[typeId],
            judges: getSelectedJudges(typeId),
            savedPanels: pool.saved[typeId],
          })
        ),
        // Si genera una volta sola: tornando indietro e poi avanti le modifiche manuali non vanno perse
        autoGenerate: false,
        dirty: true,
      });
    } else {
      updatePool({
        panels: byType((typeId) =>
          adaptPanels({
            panels: pool.panels[typeId],
            length: pool.counts[typeId].length,
            judgeIds: pool.selection[typeId],
            savedPanels: pool.saved[typeId],
          })
        ),
      });
    }
    goToStep(2);
  };

  const handleSave = async () => {
    setSaving(true);
    setError(null);
    setSuccess(null);
    try {
      const serverPanels = await saveJudgingPanels(competitionId, toServer(pool.panels));
      const saved = byType((typeId) => fromServer(serverPanels, typeId));
      // I posti vuoti restano visibili: della risposta servono solo gli id delle commissioni
      const panels = byType((typeId) => pool.panels[typeId].map((panel, index) => ({ ...panel, id: saved[typeId][index].id })));
      updatePool({ saved, panels, dirty: false });
      setSuccess('Commissioni salvate con successo');
    } catch (err) {
      setError(err?.message || 'Errore nel salvataggio delle commissioni');
    } finally {
      setSaving(false);
    }
  };

  const handleClose = () => {
    if (saving) return;
    if (pool?.dirty) {
      setConfirmClose(true);
    } else {
      onClose();
    }
  };

  // Va al riepilogo solo se ogni commissione ha il capo
  const handleReview = () => {
    const missing = JUDGED_TYPE_IDS.flatMap((typeId) =>
      pool.panels[typeId].flatMap((panel, index) => (hasChief(panel) ? [] : [`${CompetitionTipologyLabels[typeId]} - Commissione ${index + 1}`]))
    );
    if (missing.length > 0) {
      setError(`Manca il capo commissione in: ${missing.join(', ')}`);
      return;
    }
    goToStep(3);
  };

  const handleNext = () => {
    if (step === 1) handleCompose();
    else if (step === 2) handleReview();
    else goToStep(step + 1);
  };

  return (
    <Dialog open={open} onClose={handleClose} fullScreen>
      <DialogTitle sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        Gestione pool arbitrale
        <IconButton onClick={handleClose} aria-label="Chiudi" disabled={saving}>
          <Close />
        </IconButton>
      </DialogTitle>

      <DialogContent dividers sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        <HorizontalStepper steps={STEPS} activeStep={step} />

        {!pool && !error && (
          <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
            <CircularProgress />
          </Box>
        )}

        {pool && step === 0 && (
          <JudgeSelectionStep judges={judges} selection={pool.selection} onChange={(selection) => updatePool({ selection, dirty: true })} />
        )}

        {pool && step === 1 && <PanelSetupStep pool={pool} onCountsChange={(counts) => updatePool({ counts, dirty: true })} onOptionsChange={updatePool} />}

        {pool && step > 1 && (
          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            {JUDGED_TYPE_IDS.map((typeId) =>
              step === 2 ? (
                <PanelCompositionStep
                  key={typeId}
                  typeId={typeId}
                  panels={pool.panels[typeId]}
                  judges={getSelectedJudges(typeId)}
                  onChange={(panels) => setTypePanels(typeId, panels)}
                />
              ) : (
                <PanelSummaryStep key={typeId} typeId={typeId} panels={pool.panels[typeId]} judges={judges} />
              )
            )}
          </Box>
        )}
      </DialogContent>

      {/* Fuori dall'area scorrevole, così i messaggi sono sempre visibili */}
      {error && (
        <Alert severity="error" onClose={() => setError(null)} sx={{ mx: 3, mt: 2, flexShrink: 0 }}>
          {error}
        </Alert>
      )}
      {success && (
        <Alert severity="success" onClose={() => setSuccess(null)} sx={{ mx: 3, mt: 2, flexShrink: 0 }}>
          {success}
        </Alert>
      )}

      <DialogActions sx={{ px: 3, py: 2, justifyContent: 'space-between' }}>
        <Button onClick={step === 0 ? handleClose : () => goToStep(step - 1)} variant="outlined" disabled={saving}>
          {step === 0 ? 'Chiudi' : 'Indietro'}
        </Button>

        {pool &&
          (step < STEPS.length - 1 ? (
            <Button variant="contained" onClick={handleNext} disabled={step === 1 && isSetupBlocked}>
              Avanti
            </Button>
          ) : (
            <Button variant="contained" onClick={handleSave} disabled={saving} startIcon={saving ? <CircularProgress size={18} color="inherit" /> : null}>
              Salva commissioni
            </Button>
          ))}
      </DialogActions>

      <ConfirmActionModal
        open={confirmClose}
        onClose={() => setConfirmClose(false)}
        title="Modifiche non salvate"
        message="Chiudendo la finestra le modifiche alle commissioni andranno perse."
        primaryButton={{
          text: 'Chiudi senza salvare',
          onClick: () => {
            setConfirmClose(false);
            onClose();
          },
        }}
        secondaryButton={{ text: 'Annulla', onClick: () => setConfirmClose(false) }}
      />
    </Dialog>
  );
};

export default JudgingPanelsModal;
