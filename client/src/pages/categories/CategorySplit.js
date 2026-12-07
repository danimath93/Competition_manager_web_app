import React, { useState, useMemo, useEffect } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Box,
  Typography,
  Paper,
  List,
  ListItem,
  ListItemButton,
  IconButton,
  Divider,
  TextField,
  Checkbox,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
} from '@mui/material';
import { ArrowForward, ArrowBack, Close } from '@mui/icons-material';
import FilterBar from '../../components/common/FilterBar';
import { applyFilters, countActiveFilters, getEmptyFilterValues, getSearchKey } from '../../components/common/filterUtils';
import { CompetitionTipology } from '../../constants/enums/CompetitionEnums';

const CategorySplit = ({ open, onClose, categoria, onSplit }) => {
  const [leftAthletes, setLeftAthletes] = useState([]);
  const [rightAthletes, setRightAthletes] = useState([]);
  const [sortCriteria, setSortCriteria] = useState('alphabetical');
  const [selectedLeftAthletes, setSelectedLeftAthletes] = useState([]);
  const [selectedRightAthletes, setSelectedRightAthletes] = useState([]);
  const [nome1, setNome1] = useState('');
  const [nome2, setNome2] = useState('');

  // Valori dei filtri: selezionano gli atleti corrispondenti in entrambe le colonne (senza nasconderli)
  const [filterValues, setFilterValues] = useState({});

  // Colonna specifica per tipologia: Peso per Combattimento, Dettagli per Quyen
  const isFightCategory = categoria?.tipoCompetizioneId === CompetitionTipology.COMBATTIMENTO;
  const isQuyenCategory = categoria?.tipoCompetizioneId === CompetitionTipology.QUYEN;

  // Effetto per inizializzare/resettare lo stato quando la categoria cambia o il dialog si apre
  useEffect(() => {
    if (open && categoria) {
      setLeftAthletes(categoria.atleti || []);
      setRightAthletes([]);
      setSelectedLeftAthletes([]);
      setSelectedRightAthletes([]);
      setNome1(`${categoria.nome}_A`);
      setNome2(`${categoria.nome}_B`);
      setSortCriteria('alphabetical');
      setFilterValues({});
    }
  }, [open, categoria]);

  // Calcola età atleta
  const calculateBornYear = (dataNascita) => {
    if (!dataNascita) return null;
    const date = new Date(dataNascita);
    return isNaN(date.getFullYear()) ? null : date.getFullYear();
  };

  // Configurazione filtri: opzioni calcolate sugli atleti di entrambe le colonne
  const filterConfig = useMemo(() => {
    const allAthletes = categoria?.atleti || [];
    const uniqueOptions = (getValue, sortFn) =>
      [...new Set(allAthletes.map(getValue).filter((v) => v !== null && v !== undefined && v !== ''))].sort(sortFn).map((v) => ({ value: v, label: String(v) }));

    const clubs = new Map();
    allAthletes.forEach((a) => {
      if (a.club?.id && !clubs.has(a.club.id)) clubs.set(a.club.id, a.club.abbreviazione || a.club.denominazione);
    });

    const filters = [
      {
        key: 'bornYear',
        label: 'Anno nascita',
        type: 'multiselect',
        options: uniqueOptions((a) => calculateBornYear(a.dataNascita), (a, b) => b - a),
        getValue: (a) => calculateBornYear(a.dataNascita),
      },
    ];
    if (isFightCategory) {
      filters.push({ key: 'peso', label: 'Peso (kg)', type: 'range' });
    }
    if (isQuyenCategory) {
      filters.push({ key: 'dettagli', label: 'Dettagli', type: 'multiselect', options: uniqueOptions((a) => a.dettagli, (a, b) => a.localeCompare(b)) });
    }
    filters.push(
      { key: 'esperienza', label: 'Esperienza', type: 'multiselect', options: uniqueOptions((a) => a.esperienza, (a, b) => a.localeCompare(b)) },
      {
        key: 'club',
        label: 'Club',
        type: 'multiselect',
        field: 'club.id',
        options: [...clubs.entries()].map(([value, label]) => ({ value, label })).sort((a, b) => a.label.localeCompare(b.label)),
      }
    );

    return {
      search: { label: 'Ricerca atleta', placeholder: 'Nome, cognome o club...', fields: ['cognome', 'nome', 'club.denominazione', 'club.abbreviazione'] },
      filters,
    };
  }, [categoria, isFightCategory, isQuyenCategory]);

  // Valori completi (vuoti + quelli impostati) per evitare input non controllati
  const effectiveFilterValues = useMemo(() => ({ ...getEmptyFilterValues(filterConfig), ...filterValues }), [filterConfig, filterValues]);

  // Ordina atleti in base al criterio selezionato
  const sortAthletes = (athletes) => {
    const sorted = [...athletes];

    switch (sortCriteria) {
      case 'alphabetical':
        return sorted.sort((a, b) => `${a.cognome} ${a.nome}`.localeCompare(`${b.cognome} ${b.nome}`));
      case 'bornYear':
        return sorted.sort((a, b) => calculateBornYear(b.dataNascita) - calculateBornYear(a.dataNascita)); // Decrescente (più recenti prima)
      case 'weight':
        return sorted.sort((a, b) => (a.peso || 0) - (b.peso || 0));
      case 'experience':
        return sorted.sort((a, b) => (a.esperienza || '').localeCompare(b.esperienza || ''));
      case 'details':
        return sorted.sort((a, b) => (a.dettagli || '').localeCompare(b.dettagli || ''));
      default:
        return sorted;
    }
  };

  const sortedLeftAthletes = useMemo(() => sortAthletes(leftAthletes), [leftAthletes, sortCriteria]); // eslint-disable-line react-hooks/exhaustive-deps
  const sortedRightAthletes = useMemo(() => sortAthletes(rightAthletes), [rightAthletes, sortCriteria]); // eslint-disable-line react-hooks/exhaustive-deps

  // Al cambio di ricerca/filtri seleziona gli atleti corrispondenti; senza filtri attivi azzera la selezione
  const handleFilterChange = (values) => {
    setFilterValues(values);
    const hasSearch = Boolean(values[getSearchKey(filterConfig)]?.trim());
    if (!hasSearch && countActiveFilters(filterConfig, values) === 0) {
      setSelectedLeftAthletes([]);
      setSelectedRightAthletes([]);
      return;
    }
    setSelectedLeftAthletes(applyFilters(leftAthletes, values, filterConfig).map((a) => a.id));
    setSelectedRightAthletes(applyFilters(rightAthletes, values, filterConfig).map((a) => a.id));
  };

  // Seleziona/deseleziona tutti gli atleti di una colonna
  const toggleSelectAll = (athletes, selected, setSelected) => {
    const allSelected = athletes.length > 0 && athletes.every((a) => selected.includes(a.id));
    setSelected(allSelected ? [] : athletes.map((a) => a.id));
  };

  // Sposta atleta da sinistra a destra
  const moveToRight = (atleta) => {
    setLeftAthletes((prev) => prev.filter((a) => a.id !== atleta.id));
    setRightAthletes((prev) => [...prev, atleta]);
    setSelectedLeftAthletes((prev) => prev.filter((id) => id !== atleta.id));
  };

  // Sposta atleta da destra a sinistra
  const moveToLeft = (atleta) => {
    setRightAthletes((prev) => prev.filter((a) => a.id !== atleta.id));
    setLeftAthletes((prev) => [...prev, atleta]);
    setSelectedRightAthletes((prev) => prev.filter((id) => id !== atleta.id));
  };

  // Sposta atleti selezionati
  const moveSelectedToRight = () => {
    const toMove = leftAthletes.filter((a) => selectedLeftAthletes.includes(a.id));
    setLeftAthletes((prev) => prev.filter((a) => !selectedLeftAthletes.includes(a.id)));
    setRightAthletes((prev) => [...prev, ...toMove]);
    setSelectedLeftAthletes([]);
  };

  const moveSelectedToLeft = () => {
    const toMove = rightAthletes.filter((a) => selectedRightAthletes.includes(a.id));
    setRightAthletes((prev) => prev.filter((a) => !selectedRightAthletes.includes(a.id)));
    setLeftAthletes((prev) => [...prev, ...toMove]);
    setSelectedRightAthletes([]);
  };

  // Toggle selezione atleta
  const toggleLeftSelection = (atletaId) => {
    setSelectedLeftAthletes((prev) => (prev.includes(atletaId) ? prev.filter((id) => id !== atletaId) : [...prev, atletaId]));
  };

  const toggleRightSelection = (atletaId) => {
    setSelectedRightAthletes((prev) => (prev.includes(atletaId) ? prev.filter((id) => id !== atletaId) : [...prev, atletaId]));
  };

  // Conferma divisione
  const handleConfirmSplit = () => {
    if (leftAthletes.length === 0 || rightAthletes.length === 0) {
      alert('Entrambe le categorie devono avere almeno un atleta');
      return;
    }

    if (!nome1.trim() || !nome2.trim()) {
      alert('Inserisci i nomi per entrambe le categorie');
      return;
    }

    onSplit({
      categoria1: {
        ...categoria,
        nome: nome1.trim(),
        atleti: leftAthletes,
      },
      categoria2: {
        ...categoria,
        nome: nome2.trim(),
        atleti: rightAthletes,
      },
    });

    handleClose();
  };

  const handleClose = () => {
    onClose();
  };

  const renderAthleteItem = (atleta, side) => {
    const bornYear = calculateBornYear(atleta.dataNascita);
    const isSelected = side === 'left' ? selectedLeftAthletes.includes(atleta.id) : selectedRightAthletes.includes(atleta.id);

    return (
      <ListItem
        key={atleta.id}
        disablePadding
        sx={{
          borderBottom: '1px solid',
          borderColor: 'divider',
          '&:hover': { bgcolor: 'action.hover' },
        }}>
        <ListItemButton
          onClick={() => {
            if (side === 'left') {
              toggleLeftSelection(atleta.id);
            } else {
              toggleRightSelection(atleta.id);
            }
          }}
          onDoubleClick={() => {
            if (side === 'left') {
              moveToRight(atleta);
            } else {
              moveToLeft(atleta);
            }
          }}
          sx={{ py: 1, px: 2 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', width: '100%' }}>
            {/* Checkbox (stesso componente e dimensione dell'header; il click è gestito dalla riga) */}
            <Box sx={{ width: 20, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', mr: 2 }}>
              <Checkbox
                size="small"
                checked={isSelected}
                tabIndex={-1}
                disableRipple
                slotProps={{ input: { readOnly: true } }}
                sx={{ p: 0, pointerEvents: 'none' }}
              />
            </Box>

            {/* Dati atleta in colonne */}
            <Box sx={{ display: 'flex', width: '100%', gap: 2 }}>
              <Typography variant="body2" sx={{ flex: '1 1 40%', fontWeight: isSelected ? 600 : 400 }}>
                {atleta.cognome} {atleta.nome}
              </Typography>
              <Typography variant="body2" sx={{ flex: '0 0 80px', textAlign: 'center', color: 'text.secondary' }}>
                {bornYear || '-'}
              </Typography>
              {isFightCategory && (
                <Typography variant="body2" sx={{ flex: '0 0 60px', textAlign: 'center', color: 'text.secondary' }}>
                  {atleta.peso || '-'}
                </Typography>
              )}
              {isQuyenCategory && (
                <Typography variant="body2" sx={{ flex: '1 1 30%', color: 'text.secondary' }}>
                  {atleta.dettagli || '-'}
                </Typography>
              )}
              <Typography variant="body2" sx={{ flex: '1 1 30%', color: 'text.secondary' }}>
                {atleta.esperienza || '-'}
              </Typography>
              <Typography variant="body2" sx={{ flex: '1 1 30%', color: 'text.secondary' }}>
                {atleta.club?.abbreviazione || atleta.club?.denominazione || '-'}
              </Typography>
            </Box>
          </Box>
        </ListItemButton>
      </ListItem>
    );
  };

  return (
    <Dialog
      open={open}
      onClose={handleClose}
      maxWidth="xl"
      fullWidth
      PaperProps={{
        sx: { height: '90vh' },
      }}>
      <DialogTitle>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Typography variant="h6">Dividi Categoria: {categoria?.nome}</Typography>
          <IconButton onClick={handleClose}>
            <Close />
          </IconButton>
        </Box>
      </DialogTitle>

      <DialogContent>
        {/* Ricerca, filtri e ordinamento */}
        <Paper sx={{ p: 2, mb: 2 }}>
          <FilterBar
            config={filterConfig}
            values={effectiveFilterValues}
            onChange={handleFilterChange}
            actions={
              <FormControl size="small" sx={{ minWidth: 200 }}>
                <InputLabel>Ordina per</InputLabel>
                <Select value={sortCriteria} onChange={(e) => setSortCriteria(e.target.value)} label="Ordina per">
                  <MenuItem value="alphabetical">Alfabetico</MenuItem>
                  <MenuItem value="bornYear">Anno</MenuItem>
                  {isFightCategory && <MenuItem value="weight">Peso</MenuItem>}
                  {isQuyenCategory && <MenuItem value="details">Dettagli</MenuItem>}
                  <MenuItem value="experience">Esperienza</MenuItem>
                </Select>
              </FormControl>
            }
          />
        </Paper>

        {/* Nomi categorie */}
        <Box sx={{ display: 'flex', gap: 2, mb: 2 }}>
          <TextField fullWidth label="Nome Prima Categoria" value={nome1} onChange={(e) => setNome1(e.target.value)} size="small" />
          <TextField fullWidth label="Nome Seconda Categoria" value={nome2} onChange={(e) => setNome2(e.target.value)} size="small" />
        </Box>

        {/* Layout principale a 3 colonne */}
        <Box sx={{ display: 'flex', gap: 2, height: 'calc(90vh - 350px)' }}>
          {/* Colonna sinistra - Atleti originali */}
          <Paper sx={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
            <Box sx={{ p: 2, bgcolor: 'primary.main', color: 'white' }}>
              <Typography variant="subtitle1" fontWeight={600} sx={{ background: 'primary.main', color: 'white' }}>
                {nome1}
              </Typography>
              <Typography variant="caption">
                {leftAthletes.length} atleti
                {selectedLeftAthletes.length > 0 && ` (${selectedLeftAthletes.length} selezionati)`}
              </Typography>
            </Box>

            {/* Header colonne */}
            <Box
              sx={{
                display: 'flex',
                gap: 2,
                px: 2,
                py: 1,
                bgcolor: 'grey.100',
                borderBottom: '2px solid',
                borderColor: 'divider',
              }}>
              {/* Seleziona tutti gli atleti della colonna */}
              <Box sx={{ width: 20, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Checkbox
                  size="small"
                  sx={{ p: 0 }}
                  checked={sortedLeftAthletes.length > 0 && sortedLeftAthletes.every((a) => selectedLeftAthletes.includes(a.id))}
                  indeterminate={selectedLeftAthletes.length > 0 && !sortedLeftAthletes.every((a) => selectedLeftAthletes.includes(a.id))}
                  disabled={sortedLeftAthletes.length === 0}
                  onChange={() => toggleSelectAll(sortedLeftAthletes, selectedLeftAthletes, setSelectedLeftAthletes)}
                />
              </Box>
              <Typography variant="caption" fontWeight={600} sx={{ flex: '1 1 40%' }}>
                ATLETA
              </Typography>
              <Typography variant="caption" fontWeight={600} sx={{ flex: '0 0 80px', textAlign: 'center' }}>
                ANNO
              </Typography>
              {isFightCategory && (
                <Typography variant="caption" fontWeight={600} sx={{ flex: '0 0 60px', textAlign: 'center' }}>
                  PESO
                </Typography>
              )}
              {isQuyenCategory && (
                <Typography variant="caption" fontWeight={600} sx={{ flex: '1 1 30%' }}>
                  DETTAGLI
                </Typography>
              )}
              <Typography variant="caption" fontWeight={600} sx={{ flex: '1 1 30%' }}>
                ESPERIENZA
              </Typography>
              <Typography variant="caption" fontWeight={600} sx={{ flex: '1 1 30%' }}>
                CLUB
              </Typography>
            </Box>

            <List sx={{ flex: 1, overflow: 'auto', p: 0 }}>{sortedLeftAthletes.map((atleta) => renderAthleteItem(atleta, 'left'))}</List>
          </Paper>

          {/* Colonna centrale - Controlli di spostamento */}
          <Box sx={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 2, minWidth: 80 }}>
            <Button variant="contained" onClick={moveSelectedToRight} disabled={selectedLeftAthletes.length === 0} sx={{ minWidth: 'auto', px: 1 }}>
              <ArrowForward />
            </Button>
            <Button variant="outlined" onClick={moveSelectedToLeft} disabled={selectedRightAthletes.length === 0} sx={{ minWidth: 'auto', px: 1 }}>
              <ArrowBack />
            </Button>
            <Divider />
            <Typography variant="caption" align="center" color="text.secondary">
              Doppio clic per spostare
            </Typography>
          </Box>

          {/* Colonna destra - Nuova categoria */}
          <Paper sx={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
            <Box sx={{ p: 2, bgcolor: 'secondary.main', color: 'white' }}>
              <Typography variant="subtitle1" fontWeight={600} sx={{ background: 'secondary.main', color: 'white' }}>
                {nome2}
              </Typography>
              <Typography variant="caption">
                {rightAthletes.length} atleti
                {selectedRightAthletes.length > 0 && ` (${selectedRightAthletes.length} selezionati)`}
              </Typography>
            </Box>

            {/* Header colonne */}
            <Box
              sx={{
                display: 'flex',
                gap: 2,
                px: 2,
                py: 1,
                bgcolor: 'grey.100',
                borderBottom: '2px solid',
                borderColor: 'divider',
              }}>
              {/* Seleziona tutti gli atleti della colonna */}
              <Box sx={{ width: 20, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Checkbox
                  size="small"
                  sx={{ p: 0 }}
                  checked={sortedRightAthletes.length > 0 && sortedRightAthletes.every((a) => selectedRightAthletes.includes(a.id))}
                  indeterminate={selectedRightAthletes.length > 0 && !sortedRightAthletes.every((a) => selectedRightAthletes.includes(a.id))}
                  disabled={sortedRightAthletes.length === 0}
                  onChange={() => toggleSelectAll(sortedRightAthletes, selectedRightAthletes, setSelectedRightAthletes)}
                />
              </Box>
              <Typography variant="caption" fontWeight={600} sx={{ flex: '1 1 40%' }}>
                ATLETA
              </Typography>
              <Typography variant="caption" fontWeight={600} sx={{ flex: '0 0 80px', textAlign: 'center' }}>
                ANNO NASC.
              </Typography>
              {isFightCategory && (
                <Typography variant="caption" fontWeight={600} sx={{ flex: '0 0 60px', textAlign: 'center' }}>
                  PESO
                </Typography>
              )}
              {isQuyenCategory && (
                <Typography variant="caption" fontWeight={600} sx={{ flex: '1 1 30%' }}>
                  DETTAGLI
                </Typography>
              )}
              <Typography variant="caption" fontWeight={600} sx={{ flex: '1 1 30%' }}>
                ESPERIENZA
              </Typography>
              <Typography variant="caption" fontWeight={600} sx={{ flex: '1 1 30%' }}>
                CLUB
              </Typography>
            </Box>

            <List sx={{ flex: 1, overflow: 'auto', p: 0 }}>{sortedRightAthletes.map((atleta) => renderAthleteItem(atleta, 'right'))}</List>
          </Paper>
        </Box>
      </DialogContent>

      <DialogActions sx={{ px: 3, py: 2 }}>
        <Button onClick={handleClose} variant="outlined">
          Annulla
        </Button>
        <Button onClick={handleConfirmSplit} variant="contained" disabled={leftAthletes.length === 0 || rightAthletes.length === 0}>
          Conferma Divisione
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default CategorySplit;
