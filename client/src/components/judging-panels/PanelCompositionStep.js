import React, { useMemo } from 'react';
import { Autocomplete, Box, Button, IconButton, MenuItem, Paper, TextField, Tooltip, Typography } from '@mui/material';
import { Add, DeleteOutline } from '@mui/icons-material';
import { CompetitionTipologyLabels } from '../../constants/enums/CompetitionEnums';
import { JudgeRole, JudgeRoleLabels, JUDGE_ROLE_ORDER } from '../../constants/enums/JudgeEnums';
import { createSlot, sortJudgesByLevel } from './judgingPanelUtils';

const getJudgeLabel = (judge) => `${judge.cognome} ${judge.nome} (${judge.livello})`;

// Step 3: commissioni di una specialità, modificabili riga per riga
const PanelCompositionStep = ({ typeId, panels, judges, onChange }) => {
  const options = useMemo(() => sortJudgesByLevel(judges), [judges]);

  const updateSlots = (panelIndex, update) => onChange(panels.map((panel, i) => (i === panelIndex ? { ...panel, slots: update(panel.slots) } : panel)));

  const updateSlot = (panelIndex, slotKey, changes) =>
    updateSlots(panelIndex, (slots) => slots.map((slot) => (slot.key === slotKey ? { ...slot, ...changes } : slot)));

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
      <Typography variant="h6">{CompetitionTipologyLabels[typeId]}</Typography>

      {panels.length === 0 && (
        <Typography variant="body2" color="text.secondary">
          Nessuna commissione
        </Typography>
      )}

      {/* Con molte commissioni la fila scorre in orizzontale */}
      <Box sx={{ display: 'flex', gap: 2, alignItems: 'flex-start', overflowX: 'auto', pb: 1 }}>
        {panels.map((panel, panelIndex) => (
          <Paper key={panelIndex} variant="outlined" sx={{ p: 2, flexShrink: 0, width: 'min(360px, 100%)' }}>
            <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1.5 }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                Commissione {panelIndex + 1}
              </Typography>
              <Button
                size="small"
                variant="outlined"
                startIcon={<Add />}
                onClick={() => updateSlots(panelIndex, (slots) => [...slots, createSlot(JudgeRole.JUDGE)])}>
                Aggiungi
              </Button>
            </Box>

            {panel.slots.map((slot) => {
              // La riga del capo commissione è fissa: non si elimina e non cambia funzione
              const isChief = slot.role === JudgeRole.CHIEF;
              const judge = judges.find((j) => j.id === slot.judgeId) || null;
              return (
                <Box key={slot.key} sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                  <Autocomplete
                    size="xsmall"
                    options={options}
                    value={judge}
                    title={judge ? getJudgeLabel(judge) : undefined}
                    getOptionKey={(j) => j.id}
                    getOptionLabel={getJudgeLabel}
                    isOptionEqualToValue={(option, value) => option.id === value.id}
                    onChange={(_, value) => updateSlot(panelIndex, slot.key, { judgeId: value?.id ?? null })}
                    noOptionsText="Nessun giudice"
                    sx={{ flex: 1, minWidth: 0 }}
                    renderInput={(params) => (
                      <TextField {...params} size="xsmall" placeholder="Posto vuoto" inputProps={{ ...params.inputProps, 'aria-label': 'Giudice' }} />
                    )}
                  />
                  <TextField
                    select
                    size="xsmall"
                    title={JudgeRoleLabels[slot.role]}
                    value={slot.role}
                    disabled={isChief}
                    onChange={(e) => updateSlot(panelIndex, slot.key, { role: e.target.value })}
                    slotProps={{ htmlInput: { 'aria-label': 'Funzione' } }}
                    sx={{ width: 110, flexShrink: 0 }}>
                    {JUDGE_ROLE_ORDER.filter((role) => isChief || role !== JudgeRole.CHIEF).map((role) => (
                      <MenuItem key={role} value={role}>
                        {JudgeRoleLabels[role]}
                      </MenuItem>
                    ))}
                  </TextField>
                  <Tooltip title={isChief ? '' : 'Elimina riga'}>
                    {/* Per il capo l'icona è nascosta ma occupa spazio, così le righe restano allineate */}
                    <IconButton
                      size="small"
                      aria-label="Elimina riga"
                      onClick={() => updateSlots(panelIndex, (slots) => slots.filter((s) => s.key !== slot.key))}
                      sx={{ flexShrink: 0, visibility: isChief ? 'hidden' : 'visible' }}>
                      <DeleteOutline fontSize="small" />
                    </IconButton>
                  </Tooltip>
                </Box>
              );
            })}
          </Paper>
        ))}
      </Box>
    </Box>
  );
};

export default PanelCompositionStep;
