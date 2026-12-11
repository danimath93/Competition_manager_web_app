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

// Gruppi di righe in stampa, con il numero minimo di righe sempre presenti: quelle senza giudice restano
// vuote, da compilare a mano. Giudici e misti condividono gli stessi posti; le righe vuote sono "Giudice".
// Se i giudici assegnati superano il minimo, compaiono tutti.
const PRINT_ROW_GROUPS = [
  { roles: [JudgeRole.CHIEF], minRows: 1 },
  { roles: [JudgeRole.JUDGE, JudgeRole.MIXED], minRows: 5 },
  { roles: [JudgeRole.RESERVE], minRows: 0 },
  { roles: [JudgeRole.TABLE], minRows: 2 },
];

const getJudgesByRole = (panel, role) => (panel?.assignments || []).filter((a) => a.role === role).map((a) => a.judge);

// Righe { role, number, judge } di un gruppo: prima i giudici assegnati, poi le righe vuote fino al minimo.
// La numerazione è per ruolo; le righe vuote proseguono quella del primo ruolo del gruppo
const getPrintRows = (panel, { roles, minRows }) => {
  const rows = roles.flatMap((role) => getJudgesByRole(panel, role).map((judge, index) => ({ role, number: index + 1, judge })));
  const fillerRole = roles[0];
  let fillerNumber = rows.filter((row) => row.role === fillerRole).length;
  while (rows.length < minRows) {
    fillerNumber += 1;
    rows.push({ role: fillerRole, number: fillerNumber, judge: null });
  }
  return rows;
};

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
          {PRINT_ROW_GROUPS.flatMap((group) =>
            getPrintRows(panel, group).map(({ role, number, judge }) => {
              const isItalic = role === JudgeRole.RESERVE || role === JudgeRole.TABLE;
              return (
                <TableRow key={`${role}-${number}`}>
                  <TableCell sx={{ ...CELL_SX, fontWeight: 'bold', fontStyle: isItalic ? 'italic' : 'normal', whiteSpace: 'nowrap' }}>
                    {PRINT_ROLE_LABELS[role]}
                    {role === JudgeRole.CHIEF ? '' : ` ${number}`}
                  </TableCell>
                  <TableCell sx={CELL_SX}>{judge ? `${judge.cognome} ${judge.nome}` : ''}</TableCell>
                  <TableCell sx={{ ...CELL_SX, height: 25 }}>&nbsp;</TableCell>
                </TableRow>
              );
            })
          )}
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
