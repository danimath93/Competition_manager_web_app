import React from 'react';
import {
  Alert,
  Box,
  FormControlLabel,
  Paper,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material';
import { CompetitionTipologyLabels } from '../../constants/enums/CompetitionEnums';
import { JudgeRole, JudgeRoleLabels, JUDGE_ROLE_ORDER } from '../../constants/enums/JudgeEnums';
import { getMinPanels, JUDGED_TYPE_IDS, resizeCounts } from './judgingPanelUtils';

const MAX_PANELS = 20;
const MAX_ROLE_COUNT = 20;

const toInt = (value, max) => Math.min(max, Math.max(0, parseInt(value, 10) || 0));

// Tabella dei posti per ruolo. rows: [{ label, counts }]
const RoleCountsTable = ({ rows, onChange }) => (
  <TableContainer component={Paper} variant="outlined">
    <Table size="small">
      <TableHead>
        <TableRow>
          <TableCell>Commissione</TableCell>
          {JUDGE_ROLE_ORDER.map((role) => (
            <TableCell key={role} align="center">
              {JudgeRoleLabels[role]}
            </TableCell>
          ))}
        </TableRow>
      </TableHead>
      <TableBody>
        {rows.map(({ label, counts }, index) => (
          <TableRow key={label}>
            <TableCell>{label}</TableCell>
            {JUDGE_ROLE_ORDER.map((role) => (
              <TableCell key={role} align="center">
                <TextField
                  type="number"
                  size="small"
                  // Il capo commissione è sempre uno
                  disabled={role === JudgeRole.CHIEF}
                  value={(role === JudgeRole.CHIEF ? 1 : counts[role]).toString()}
                  onChange={(e) => onChange(index, { ...counts, [role]: toInt(e.target.value, MAX_ROLE_COUNT) })}
                  slotProps={{ htmlInput: { min: 0, max: MAX_ROLE_COUNT, 'aria-label': `${JudgeRoleLabels[role]}, ${label}` } }}
                  sx={{ width: 80 }}
                />
              </TableCell>
            ))}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  </TableContainer>
);

// Step 2: numero di commissioni per specialità ed eventuale generazione automatica
const PanelSetupStep = ({ pool, onCountsChange, onOptionsChange }) => {
  const { counts, sharedCounts, applyToAll, autoGenerate, saved } = pool;

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
      <FormControlLabel
        control={<Switch checked={autoGenerate} onChange={(e) => onOptionsChange({ autoGenerate: e.target.checked })} />}
        label="Abilita generazione automatica"
        sx={{ alignSelf: 'flex-start' }}
      />

      {JUDGED_TYPE_IDS.map((typeId) => {
        const typeCounts = counts[typeId];
        const minPanels = getMinPanels(saved[typeId]);
        const setTypeCounts = (newCounts) => onCountsChange({ ...counts, [typeId]: newCounts });

        return (
          <Box key={typeId} sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <Typography variant="h6">{CompetitionTipologyLabels[typeId]}</Typography>
            <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', columnGap: 3, rowGap: 1 }}>
              <TextField
                type="number"
                size="small"
                label="Numero di commissioni"
                value={typeCounts.length.toString()}
                onChange={(e) => setTypeCounts(resizeCounts(typeCounts, toInt(e.target.value, MAX_PANELS)))}
                slotProps={{ htmlInput: { min: 0, max: MAX_PANELS } }}
                sx={{ width: 200 }}
              />
              <FormControlLabel
                control={
                  <Switch
                    checked={applyToAll[typeId]}
                    onChange={(e) => onOptionsChange({ applyToAll: { ...applyToAll, [typeId]: e.target.checked } })}
                  />
                }
                label="Applica struttura a tutte le commissioni"
                disabled={!autoGenerate}
              />
            </Box>
            {typeCounts.length < minPanels && (
              <Alert severity="error">
                La commissione {minPanels} ha categorie assegnate e non può essere eliminata. Numero minimo di commissioni: {minPanels}.
              </Alert>
            )}
            {autoGenerate && applyToAll[typeId] && typeCounts.length > 0 && (
              <RoleCountsTable
                rows={[{ label: 'Tutte le commissioni', counts: sharedCounts[typeId] }]}
                onChange={(_, newCounts) => onOptionsChange({ sharedCounts: { ...sharedCounts, [typeId]: newCounts } })}
              />
            )}
            {autoGenerate && !applyToAll[typeId] && typeCounts.length > 0 && (
              <RoleCountsTable
                rows={typeCounts.map((panelCounts, index) => ({ label: `Commissione ${index + 1}`, counts: panelCounts }))}
                onChange={(index, newCounts) => setTypeCounts(typeCounts.map((c, i) => (i === index ? newCounts : c)))}
              />
            )}
          </Box>
        );
      })}
    </Box>
  );
};

export default PanelSetupStep;
