import React, { useMemo, useState } from 'react';
import { Box, Checkbox, Paper, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Typography } from '@mui/material';
import SearchTextField from '../SearchTextField';
import { CompetitionTipologyLabels } from '../../constants/enums/CompetitionEnums';
import { byType, JUDGED_TYPE_IDS, sortJudgesByLevel } from './judgingPanelUtils';

// Step 1: selezione dei giudici, con le specialità in cui ognuno è disponibile. selection: { [typeId]: [judgeId] }
const JudgeSelectionStep = ({ judges, selection, onChange }) => {
  const [search, setSearch] = useState('');

  const visibleJudges = useMemo(() => {
    const text = search.trim().toLowerCase();
    // Il cognome è ripetuto per trovare sia "cognome nome" sia "nome cognome"
    return sortJudgesByLevel(judges).filter((j) => `${j.cognome} ${j.nome} ${j.cognome} ${j.club?.denominazione || ''}`.toLowerCase().includes(text));
  }, [judges, search]);

  const visibleIds = visibleJudges.map((j) => j.id);
  const selectedCount = new Set(JUDGED_TYPE_IDS.flatMap((typeId) => selection[typeId])).size;

  // Stato di una checkbox che riassume più giudici e/o più specialità
  const getCheckState = (ids, typeIds) => {
    const total = ids.length * typeIds.length;
    const selected = typeIds.reduce((sum, typeId) => sum + ids.filter((id) => selection[typeId].includes(id)).length, 0);
    return { checked: total > 0 && selected === total, indeterminate: selected > 0 && selected < total };
  };

  // Seleziona i giudici nelle specialità indicate, oppure li deseleziona se lo sono già tutti
  const toggle = (ids, typeIds) => {
    const { checked } = getCheckState(ids, typeIds);
    onChange(
      byType((typeId) => {
        if (!typeIds.includes(typeId)) return selection[typeId];
        const others = selection[typeId].filter((id) => !ids.includes(id));
        return checked ? others : [...others, ...ids];
      })
    );
  };

  const renderCheckbox = (ids, typeIds, label) => (
    <Checkbox
      size="small"
      {...getCheckState(ids, typeIds)}
      disabled={ids.length === 0}
      onChange={() => toggle(ids, typeIds)}
      slotProps={{ input: { 'aria-label': label } }}
    />
  );

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
      <SearchTextField value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Cerca per nome, cognome o club..." />

      <Box sx={{ display: 'flex', alignItems: 'center', height: 40, my: 1, flexShrink: 0 }}>
        <Typography variant="body2" sx={{ fontWeight: 500 }}>
          {selectedCount === 0 ? `Totale giudici: ${judges.length}` : `Selezionati: ${selectedCount}`}
        </Typography>
      </Box>

      <TableContainer component={Paper} variant="outlined" sx={{ flex: 1, minHeight: 240 }}>
        <Table size="small" stickyHeader>
          <TableHead>
            <TableRow>
              <TableCell padding="checkbox">{renderCheckbox(visibleIds, JUDGED_TYPE_IDS, 'Seleziona tutti i giudici')}</TableCell>
              <TableCell>Cognome</TableCell>
              <TableCell>Nome</TableCell>
              <TableCell align="center">Livello</TableCell>
              <TableCell>Club</TableCell>
              <TableCell>Regione</TableCell>
              {JUDGED_TYPE_IDS.map((typeId) => (
                <TableCell key={typeId} align="center" sx={{ whiteSpace: 'nowrap' }}>
                  {renderCheckbox(visibleIds, [typeId], `Seleziona tutti per ${CompetitionTipologyLabels[typeId]}`)}
                  {CompetitionTipologyLabels[typeId]}
                </TableCell>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {visibleJudges.length === 0 && (
              <TableRow>
                <TableCell colSpan={6 + JUDGED_TYPE_IDS.length} align="center" sx={{ py: 3, color: 'text.secondary' }}>
                  Nessun giudice trovato
                </TableCell>
              </TableRow>
            )}
            {visibleJudges.map((judge) => {
              const name = `${judge.cognome} ${judge.nome}`;
              const isSelected = JUDGED_TYPE_IDS.some((typeId) => selection[typeId].includes(judge.id));
              return (
                <TableRow key={judge.id} hover selected={isSelected} onClick={() => toggle([judge.id], JUDGED_TYPE_IDS)} sx={{ cursor: 'pointer' }}>
                  {/* Le celle con checkbox gestiscono da sole il click, senza propagarlo alla riga */}
                  <TableCell padding="checkbox" onClick={(e) => e.stopPropagation()}>
                    {renderCheckbox([judge.id], JUDGED_TYPE_IDS, `Seleziona ${name}`)}
                  </TableCell>
                  <TableCell>{judge.cognome}</TableCell>
                  <TableCell>{judge.nome}</TableCell>
                  <TableCell align="center">{judge.livello}</TableCell>
                  <TableCell>{judge.club?.denominazione || '-'}</TableCell>
                  <TableCell>{judge.regione || '-'}</TableCell>
                  {JUDGED_TYPE_IDS.map((typeId) => (
                    <TableCell key={typeId} align="center" onClick={(e) => e.stopPropagation()}>
                      {renderCheckbox([judge.id], [typeId], `${name}: ${CompetitionTipologyLabels[typeId]}`)}
                    </TableCell>
                  ))}
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </TableContainer>
    </Box>
  );
};

export default JudgeSelectionStep;
