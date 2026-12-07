import React, { useMemo, useState } from 'react';
import {
  Badge,
  Box,
  Button,
  Checkbox,
  Chip,
  Divider,
  FormControl,
  IconButton,
  InputAdornment,
  InputLabel,
  ListItemText,
  MenuItem,
  OutlinedInput,
  Popover,
  Select,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Tooltip,
  Typography,
} from '@mui/material';
import { FilterList as FilterListIcon, Close as CloseIcon, DeleteOutline as DeleteOutlineIcon } from '@mui/icons-material';
import SearchTextField from '../SearchTextField';
import { countActiveFilters, getChipLabel, getEmptyValue, getSearchKey, isFilterActive } from './filterUtils';

/**
 * Barra filtri generica: ricerca testuale + popover con filtri aggiuntivi + chip dei filtri attivi.
 *
 * Props:
 *  - config:   configurazione (vedi filterUtils.js); config.chipMaxLength limita il testo delle chip (default 48)
 *  - values:   oggetto con i valori correnti { [key]: value } (componente controllato)
 *  - onChange: (newValues) => void
 *  - actions:  nodi aggiuntivi da mostrare a destra (es. pulsanti)
 *  - mode:     'button' (default) → pulsante "Filtri" con popover + chip dei filtri attivi
 *              'inline'           → tutti i filtri mostrati in riga, applicati subito
 *  - sx:       stile del contenitore
 */
const DEFAULT_CHIP_MAX_LENGTH = 48;

const truncate = (text, max) => (text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text);

const FilterBar = ({ config, values, onChange, actions, mode = 'button', sx = {} }) => {
  const [anchorEl, setAnchorEl] = useState(null);
  const [draft, setDraft] = useState({});

  const filters = useMemo(() => config?.filters || [], [config]);
  const search = config?.search;
  const searchKey = getSearchKey(config);
  const activeCount = countActiveFilters(config, values);
  const chipMaxLength = config?.chipMaxLength || DEFAULT_CHIP_MAX_LENGTH;

  const updateValue = (key, value) => onChange({ ...values, [key]: value });

  // --- Popover filtri aggiuntivi (le modifiche si applicano con "Applica") ---
  const openPopover = (e) => {
    const initialDraft = {};
    filters.forEach((f) => {
      initialDraft[f.key] = values?.[f.key] ?? getEmptyValue(f);
    });
    setDraft(initialDraft);
    setAnchorEl(e.currentTarget);
  };

  const closePopover = () => setAnchorEl(null);

  const applyDraft = () => {
    onChange({ ...values, ...draft });
    closePopover();
  };

  const resetDraft = () => {
    const empty = {};
    filters.forEach((f) => {
      empty[f.key] = getEmptyValue(f);
    });
    setDraft(empty);
  };

  // --- Chip ---
  const chips = [];
  if (search && search.showChip !== false && values?.[searchKey]?.trim()) {
    chips.push({ key: searchKey, label: `${search.label || 'Ricerca'}: "${values[searchKey].trim()}"`, onDelete: () => updateValue(searchKey, '') });
  }
  filters.forEach((f) => {
    const val = values?.[f.key];
    if (!isFilterActive(f, val)) return;
    if (f.type === 'multiselect' && f.chipPerValue) {
      // Una chip per ogni valore selezionato
      val.forEach((v) =>
        chips.push({
          key: `${f.key}_${v}`,
          label: getChipLabel(f, [v]),
          onDelete: () =>
            updateValue(
              f.key,
              val.filter((x) => x !== v)
            ),
        })
      );
    } else {
      chips.push({ key: f.key, label: getChipLabel(f, val), onDelete: () => updateValue(f.key, getEmptyValue(f)) });
    }
  });

  const isInline = mode === 'inline';

  const resetAll = () => {
    const empty = {};
    if (search) empty[searchKey] = '';
    filters.forEach((f) => {
      empty[f.key] = getEmptyValue(f);
    });
    onChange({ ...values, ...empty });
  };

  const renderClearAdornment = (visible, onClear) =>
    visible ? (
      <InputAdornment position="end" sx={{ mr: 2 }}>
        <IconButton
          size="small"
          aria-label="Pulisci campo"
          // Evita che il click apra il menu della select
          onMouseDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation();
            onClear();
          }}
          sx={{ p: 0.25 }}>
          <CloseIcon fontSize="small" />
        </IconButton>
      </InputAdornment>
    ) : null;

  const renderFilterInput = (f) => {
    const value = (isInline ? values?.[f.key] : draft[f.key]) ?? getEmptyValue(f);
    const setValue = isInline ? (v) => updateValue(f.key, v) : (v) => setDraft((prev) => ({ ...prev, [f.key]: v }));

    if (f.render) return f.render({ value, onChange: setValue, filter: f });

    switch (f.type) {
      case 'select':
        return (
          <FormControl size="small" fullWidth>
            <InputLabel>{f.label}</InputLabel>
            <Select
              value={value}
              label={f.label}
              onChange={(e) => setValue(e.target.value)}
              endAdornment={renderClearAdornment(value !== '' && value != null, () => setValue(getEmptyValue(f)))}>
              <MenuItem value="">
                <em>Tutti</em>
              </MenuItem>
              {(f.options || []).map((o) => (
                <MenuItem key={o.value} value={o.value}>
                  {o.label}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        );
      case 'multiselect':
        return (
          <FormControl size="small" fullWidth>
            <InputLabel>{f.label}</InputLabel>
            <Select
              multiple
              value={value}
              onChange={(e) => setValue(typeof e.target.value === 'string' ? e.target.value.split(',') : e.target.value)}
              input={<OutlinedInput label={f.label} endAdornment={renderClearAdornment(value.length > 0, () => setValue(getEmptyValue(f)))} />}
              renderValue={(selected) => selected.map((v) => (f.options || []).find((o) => o.value === v)?.label ?? v).join(', ')}>
              {(f.options || []).map((o) => (
                <MenuItem key={o.value} value={o.value} dense>
                  <Checkbox size="small" checked={value.includes(o.value)} />
                  <ListItemText primary={o.label} />
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        );
      case 'boolean':
        return (
          <Box>
            <Typography variant="caption" color="text.secondary">
              {f.label}
            </Typography>
            <ToggleButtonGroup exclusive size="small" fullWidth value={value} onChange={(_, v) => setValue(v)}>
              <ToggleButton value={true}>{f.trueLabel || 'Sì'}</ToggleButton>
              <ToggleButton value={false}>{f.falseLabel || 'No'}</ToggleButton>
            </ToggleButtonGroup>
          </Box>
        );
      case 'range':
        return (
          <Box>
            <Typography variant="caption" color="text.secondary">
              {f.label}
            </Typography>
            <Box sx={{ display: 'flex', gap: 1 }}>
              <TextField size="small" type="number" label="Da" value={value.min} onChange={(e) => setValue({ ...value, min: e.target.value })} />
              <TextField size="small" type="number" label="A" value={value.max} onChange={(e) => setValue({ ...value, max: e.target.value })} />
            </Box>
          </Box>
        );
      default:
        return <TextField size="small" fullWidth label={f.label} placeholder={f.placeholder} value={value} onChange={(e) => setValue(e.target.value)} />;
    }
  };

  const renderSearch = (boxSx) => (
    <Box sx={boxSx}>
      {search.label && (
        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.5 }}>
          {search.label}
        </Typography>
      )}
      <SearchTextField
        value={values?.[searchKey] ?? ''}
        onChange={(e) => updateValue(searchKey, e.target.value)}
        placeholder={search.placeholder || 'Cerca...'}
      />
    </Box>
  );

  if (isInline) {
    const hasActive = activeCount > 0 || Boolean(values?.[searchKey]?.trim());
    return (
      <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-end', gap: 1.5, ...sx }}>
        {search && renderSearch({ flex: '2 1 260px' })}
        {filters.map((f) => (
          <Box key={f.key} sx={{ flex: `1 1 ${f.inlineWidth || 200}px`, minWidth: 160 }}>
            {renderFilterInput(f)}
          </Box>
        ))}
        {(filters.length > 0 || search) && (
          <Tooltip title="Pulisci filtri">
            {/* span: il Tooltip non riceve eventi da un bottone disabilitato */}
            <span>
              <IconButton onClick={resetAll} disabled={!hasActive} sx={{ color: 'grey.600', height: 40, width: 40 }}>
                <DeleteOutlineIcon />
              </IconButton>
            </span>
          </Tooltip>
        )}
        {actions && <Box sx={{ display: 'flex', gap: 1 }}>{actions}</Box>}
      </Box>
    );
  }

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1, ...sx }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
        {search && renderSearch({ flex: 1 })}

        {filters.length > 0 && (
          <Tooltip title="Filtri aggiuntivi">
            <Button
              variant={activeCount > 0 ? 'contained' : 'outlined'}
              onClick={openPopover}
              sx={{ height: 40, minWidth: 'auto', alignSelf: 'flex-end', whiteSpace: 'nowrap' }}
              startIcon={
                <Badge badgeContent={activeCount} color="secondary">
                  <FilterListIcon />
                </Badge>
              }>
              {config?.filtersButtonLabel || 'Filtri'}
            </Button>
          </Tooltip>
        )}

        {actions && <Box sx={{ display: 'flex', gap: 1, alignSelf: 'flex-end' }}>{actions}</Box>}
      </Box>

      {chips.length > 0 && (
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, alignItems: 'center' }}>
          {chips.map((c) => {
            const isTruncated = c.label.length > chipMaxLength;
            const chip = <Chip key={c.key} label={truncate(c.label, chipMaxLength)} size="small" color="primary" variant="outlined" onDelete={c.onDelete} />;
            // Testo completo nel tooltip quando la chip è troncata
            return isTruncated ? (
              <Tooltip key={c.key} title={c.label} arrow>
                {chip}
              </Tooltip>
            ) : (
              chip
            );
          })}
        </Box>
      )}

      <Popover
        open={Boolean(anchorEl)}
        anchorEl={anchorEl}
        onClose={closePopover}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}>
        <Box sx={{ width: config?.popoverWidth || 320, p: 2, display: 'flex', flexDirection: 'column', gap: 2 }}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <Typography variant="subtitle2">Filtri aggiuntivi</Typography>
            <IconButton size="small" onClick={closePopover}>
              <CloseIcon fontSize="small" />
            </IconButton>
          </Box>
          {filters.map((f) => (
            <Box key={f.key}>{renderFilterInput(f)}</Box>
          ))}
          <Divider />
          <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
            <Button size="small" onClick={resetDraft}>
              Reimposta
            </Button>
            <Button size="small" variant="contained" onClick={applyDraft}>
              Applica
            </Button>
          </Box>
        </Box>
      </Popover>
    </Box>
  );
};

export default FilterBar;
