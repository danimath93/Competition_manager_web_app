import React from 'react';
import { Box, Paper, Typography } from '@mui/material';
import { CompetitionTipologyLabels } from '../../constants/enums/CompetitionEnums';
import { JudgeRoleLabels, JUDGE_ROLE_ORDER } from '../../constants/enums/JudgeEnums';

// Step 4: riepilogo in sola lettura delle commissioni di una specialità
const PanelSummaryStep = ({ typeId, panels, judges }) => (
  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
    <Typography variant="h6">{CompetitionTipologyLabels[typeId]}</Typography>

    {panels.length === 0 && (
      <Typography variant="body2" color="text.secondary">
        Nessuna commissione
      </Typography>
    )}

    <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(340px, 100%), 1fr))', gap: 2, alignItems: 'start' }}>
      {panels.map((panel, panelIndex) => {
        const assigned = panel.slots.filter((slot) => slot.judgeId !== null);
        return (
          <Paper key={panelIndex} variant="outlined" sx={{ p: 2, display: 'flex', flexDirection: 'column', gap: 1 }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
              Commissione {panelIndex + 1}
            </Typography>

            {JUDGE_ROLE_ORDER.map((role) => {
              const slots = assigned.filter((slot) => slot.role === role);
              if (slots.length === 0) return null;
              return (
                <Box key={role}>
                  <Typography variant="caption" color="text.secondary">
                    {JudgeRoleLabels[role]}
                  </Typography>
                  {slots.map((slot) => {
                    const judge = judges.find((j) => j.id === slot.judgeId);
                    return (
                      <Typography key={slot.key} variant="body2">
                        {judge ? `${judge.cognome} ${judge.nome} (${judge.livello})` : '-'}
                      </Typography>
                    );
                  })}
                </Box>
              );
            })}
          </Paper>
        );
      })}
    </Box>
  </Box>
);

export default PanelSummaryStep;
