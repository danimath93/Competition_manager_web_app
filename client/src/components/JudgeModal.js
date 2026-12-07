import React from 'react';
import { TextField, Button, Autocomplete, Alert, Box, MenuItem } from '@mui/material';
import { Delete as DeleteIcon } from '@mui/icons-material';
import { loadAllClubs } from '../api/clubs';
import DrawerModal from './common/DrawerModal';
import ConfirmActionModal from './common/ConfirmActionModal';
import { JUDGE_LEVEL_OPTIONS, DEFAULT_JUDGE_NATION } from '../constants/enums/JudgeEnums';
import './common/DrawerModal.css';

const EMPTY_JUDGE = {
  nome: '',
  cognome: '',
  livello: '',
  nazione: DEFAULT_JUDGE_NATION,
  regione: '',
  clubId: null,
};

const JudgeModal = ({ open, onClose, onSubmit, onDelete, judge, isEditMode }) => {
  const [formData, setFormData] = React.useState(EMPTY_JUDGE);
  const [clubs, setClubs] = React.useState([]);
  const [isDeleteJudgeConfirmModalOpen, setIsDeleteJudgeConfirmModalOpen] = React.useState(false);
  const [error, setError] = React.useState(null);

  React.useEffect(() => {
    setError(null);
    if (isEditMode && judge) {
      setFormData({
        id: judge.id,
        nome: judge.nome || '',
        cognome: judge.cognome || '',
        livello: judge.livello || '',
        nazione: judge.nazione || DEFAULT_JUDGE_NATION,
        regione: judge.regione || '',
        clubId: judge.clubId ?? null,
      });
    } else {
      setFormData(EMPTY_JUDGE);
    }
  }, [open, isEditMode, judge]);

  React.useEffect(() => {
    const fetchClubs = async () => {
      try {
        const clubsData = await loadAllClubs();
        setClubs((clubsData || []).slice().sort((a, b) => (a.denominazione || '').localeCompare(b.denominazione || '')));
      } catch (err) {
        console.error('Errore nel caricamento dei club:', err);
      }
    };
    fetchClubs();
  }, []);

  const selectedClub = clubs.find((c) => c.id === formData.clubId) || null;

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.nome?.trim() || !formData.cognome?.trim() || !formData.livello || !formData.clubId) {
      setError('Compila tutti i campi obbligatori: Nome, Cognome, Livello e Club');
      return;
    }
    try {
      await onSubmit({
        ...formData,
        nome: formData.nome.trim(),
        cognome: formData.cognome.trim(),
        nazione: formData.nazione?.trim() || DEFAULT_JUDGE_NATION,
        regione: formData.regione?.trim() || null,
      });
    } catch (err) {
      setError(err?.response?.data?.error || err.message || 'Errore nel salvataggio del giudice');
    }
  };

  const handleDelete = async () => {
    try {
      if (onDelete) {
        await onDelete(judge.id);
        onClose();
      }
    } catch (err) {
      setError(err.message || "Errore nell'eliminazione del giudice");
    }
  };

  return (
    <DrawerModal
      open={open}
      onClose={onClose}
      title={isEditMode ? 'Modifica Giudice' : 'Aggiungi Giudice'}
      footer={
        <Box sx={{ display: 'flex', justifyContent: 'space-between', width: '100%' }}>
          <Box>
            {isEditMode && onDelete && (
              <Button onClick={() => setIsDeleteJudgeConfirmModalOpen(true)} variant="outlined" color="error" startIcon={<DeleteIcon />}>
                Elimina profilo
              </Button>
            )}
          </Box>
          <Box sx={{ display: 'flex', gap: 2 }}>
            <Button onClick={onClose} variant="outlined">
              Annulla
            </Button>
            <Button onClick={handleSubmit} variant="contained">
              {isEditMode ? 'Salva Modifiche' : 'Aggiungi'}
            </Button>
          </Box>
        </Box>
      }>
      {/* Informazioni generali */}
      <div className="drawer-section">
        <h3 className="drawer-section-title">Informazioni generali</h3>
        <div className="drawer-section-content">
          <div className="drawer-fields-row-2">
            <TextField name="nome" label="Nome" value={formData.nome} onChange={handleChange} fullWidth required size="small" />
            <TextField name="cognome" label="Cognome" value={formData.cognome} onChange={handleChange} fullWidth required size="small" />
          </div>

          <div className="drawer-fields-row-2">
            <TextField name="nazione" label="Nazione" value={formData.nazione} onChange={handleChange} fullWidth size="small" />
            <TextField name="regione" label="Regione" value={formData.regione} onChange={handleChange} fullWidth size="small" />
          </div>
        </div>
      </div>

      {/* Livello e club */}
      <div className="drawer-section">
        <h3 className="drawer-section-title">Livello e Club</h3>
        <div className="drawer-section-content">
          <div className="drawer-fields-row-2">
            <TextField select name="livello" label="Livello" value={formData.livello} onChange={handleChange} fullWidth required size="small">
              {JUDGE_LEVEL_OPTIONS.map((level) => (
                <MenuItem key={level} value={level}>
                  {level}
                </MenuItem>
              ))}
            </TextField>
            <Autocomplete
              id="judge-club-select"
              value={selectedClub}
              options={clubs}
              getOptionLabel={(option) => option.denominazione || ''}
              isOptionEqualToValue={(option, value) => option.id === value.id}
              onChange={(event, newValue) => setFormData({ ...formData, clubId: newValue?.id ?? null })}
              renderInput={(params) => <TextField {...params} label="Club" required size="small" />}
              fullWidth
            />
          </div>
        </div>
      </div>

      {error && (
        <Alert severity="error" sx={{ mt: 2 }}>
          {error}
        </Alert>
      )}

      {isDeleteJudgeConfirmModalOpen && (
        <ConfirmActionModal
          open={isDeleteJudgeConfirmModalOpen}
          onClose={() => setIsDeleteJudgeConfirmModalOpen(false)}
          title="Conferma Eliminazione"
          message="Sei sicuro di voler eliminare il giudice selezionato?"
          primaryButton={{
            text: 'Elimina',
            onClick: async () => {
              await handleDelete();
              setIsDeleteJudgeConfirmModalOpen(false);
            },
          }}
          secondaryButton={{
            text: 'Annulla',
            onClick: () => setIsDeleteJudgeConfirmModalOpen(false),
          }}
        />
      )}
    </DrawerModal>
  );
};

export default JudgeModal;
