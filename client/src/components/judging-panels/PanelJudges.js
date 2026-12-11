import React from 'react';
import { Box, Divider, Paper, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Typography } from '@mui/material';
import { JudgeRole, JudgeRoleLabels, JUDGE_ROLE_ORDER } from '../../constants/enums/JudgeEnums';

const PRINT_ROLE_LABELS = {
  [JudgeRole.CHIEF]: 'Capo comm.',
  [JudgeRole.JUDGE]: 'Giudice',
  [JudgeRole.MIXED]: 'Misto',
  [JudgeRole.RESERVE]: 'Riserva',
  [JudgeRole.TABLE]: 'Tavolo',
};

// Righe sempre presenti in stampa: quelle senza giudice restano vuote, da compilare a mano
const PRINT_MIN_ROWS = {
  [JudgeRole.CHIEF]: 1,
  [JudgeRole.JUDGE]: 5,
  [JudgeRole.TABLE]: 2,
};

const getJudgesByRole = (panel, role) => (panel?.assignments || []).filter((a) => a.role === role).map((a) => a.judge);

// Versione a schermo: un giudice per riga, numerato se ce n'è più di uno con la stessa funzione
const ScreenView = ({ panel }) => (
  <Paper sx={{ p: 2, overflow: 'hidden', flex: 1, minHeight: 100, display: 'flex', flexDirection: 'column' }}>
    <Typography variant="h6" gutterBottom>
      Commissione{panel ? ` ${panel.number}` : ''}
    </Typography>
    <Divider sx={{ mb: 2 }} />

    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5, overflowY: 'auto', flex: 1, minHeight: 0, pr: 1 }}>
      {!panel && (
        <Typography variant="body2" color="text.secondary">
          Nessuna commissione assegnata
        </Typography>
      )}
      {JUDGE_ROLE_ORDER.flatMap((role) =>
        getJudgesByRole(panel, role).map((judge, index, roleJudges) => (
          <Box key={`${role}-${index}`}>
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
              {JudgeRoleLabels[role]}
              {roleJudges.length > 1 ? ` ${index + 1}` : ''}
            </Typography>
            <Typography variant="body2">
              <b>{judge?.cognome}</b> {judge?.nome}
            </Typography>
          </Box>
        ))
      )}
    </Box>
  </Paper>
);

const CELL_SX = { border: '1px solid black', fontSize: '0.65rem', p: 0.3 };
const HEADER_SX = { ...CELL_SX, fontWeight: 'bold', fontSize: '0.7rem', p: 0.5 };

// Versione per il quaderno di gara, con lo spazio per la firma
const PrintView = ({ panel }) => (
  <Box>
    <Typography variant="h6" sx={{ fontWeight: 'bold', mb: 1, fontSize: '0.95rem', textAlign: 'center' }}>
      Commissione
    </Typography>
    <TableContainer component={Paper} variant="outlined">
      <Table size="small">
        <TableHead>
          <TableRow sx={{ bgcolor: 'grey.200' }}>
            <TableCell sx={{ ...HEADER_SX, width: '15%' }}>Qualifica</TableCell>
            <TableCell sx={{ ...HEADER_SX, width: '45%' }}>Cognome Nome</TableCell>
            <TableCell sx={{ ...HEADER_SX, width: '40%' }}>Firma</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {JUDGE_ROLE_ORDER.flatMap((role) => {
            const roleJudges = getJudgesByRole(panel, role);
            const isItalic = role === JudgeRole.RESERVE || role === JudgeRole.TABLE;
            return Array.from({ length: Math.max(roleJudges.length, PRINT_MIN_ROWS[role] || 0) }, (_, index) => (
              <TableRow key={`${role}-${index}`}>
                <TableCell sx={{ ...CELL_SX, fontWeight: 'bold', fontStyle: isItalic ? 'italic' : 'normal', whiteSpace: 'nowrap' }}>
                  {PRINT_ROLE_LABELS[role]}
                  {role === JudgeRole.CHIEF ? '' : ` ${index + 1}`}
                </TableCell>
                <TableCell sx={CELL_SX}>{roleJudges[index] ? `${roleJudges[index].cognome} ${roleJudges[index].nome}` : ''}</TableCell>
                <TableCell sx={{ ...CELL_SX, height: 25 }}>&nbsp;</TableCell>
              </TableRow>
            ));
          })}
        </TableBody>
      </Table>
    </TableContainer>
  </Box>
);

/**
 * Giudici della commissione di una categoria, in sola lettura.
 *
 * @param {Object|null} panel - Commissione { number, assignments: [{ role, judge }] }, null se non assegnata
 * @param {'screen'|'print'} variant - 'screen' per le pagine, 'print' per il quaderno di gara
 */
const PanelJudges = ({ panel, variant = 'screen' }) => (variant === 'print' ? <PrintView panel={panel} /> : <ScreenView panel={panel} />);

export default PanelJudges;
