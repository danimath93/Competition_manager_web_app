/**
 * Utility per il componente FilterBar.
 *
 * Struttura della configurazione:
 * {
 *   search: {
 *     key: 'search',                       // chiave nei valori (default 'search')
 *     label: 'Cerca',                      // label del campo
 *     placeholder: 'Cerca atleta...',
 *     fields: ['nome', 'cognome'],         // campi (anche annidati: 'club.denominazione') su cui cercare
 *     getText: (item) => '...',            // in alternativa a fields
 *     showChip: true,                      // mostra la chip della ricerca (default true)
 *   },
 *   filters: [
 *     {
 *       key: 'club',
 *       label: 'Club',
 *       type: 'select' | 'multiselect' | 'text' | 'boolean' | 'range',
 *       options: [{ value, label }],       // per select / multiselect
 *       field: 'club.id',                  // campo dell'item da confrontare
 *       getValue: (item) => ...,           // in alternativa a field
 *       match: (item, value) => boolean,   // confronto personalizzato (ha la precedenza)
 *       chipLabel: (value) => string,      // testo personalizzato della chip
 *       defaultValue: ...,                 // valore "vuoto" personalizzato
 *     },
 *   ],
 * }
 */

export const DEFAULT_SEARCH_KEY = 'search';

export const getSearchKey = (config) => config?.search?.key || DEFAULT_SEARCH_KEY;

const getByPath = (obj, path) => {
  if (!obj || !path) return undefined;
  return path.split('.').reduce((acc, part) => (acc == null ? undefined : acc[part]), obj);
};

const normalize = (val) =>
  String(val ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim();

/** Valore "vuoto" per un singolo filtro in base al tipo */
export const getEmptyValue = (filter) => {
  if (filter.defaultValue !== undefined) return filter.defaultValue;
  switch (filter.type) {
    case 'multiselect':
      return [];
    case 'boolean':
      return null;
    case 'range':
      return { min: '', max: '' };
    default:
      return '';
  }
};

/** Oggetto con tutti i valori vuoti (ricerca + filtri) */
export const getEmptyFilterValues = (config) => {
  const values = {};
  if (config?.search) values[getSearchKey(config)] = '';
  (config?.filters || []).forEach((f) => {
    values[f.key] = getEmptyValue(f);
  });
  return values;
};

/** true se il valore del filtro è valorizzato */
export const isFilterActive = (filter, value) => {
  if (value === undefined || value === null) return false;
  switch (filter.type) {
    case 'multiselect':
      return Array.isArray(value) && value.length > 0;
    case 'boolean':
      return value === true || value === false;
    case 'range':
      return (value.min !== '' && value.min != null) || (value.max !== '' && value.max != null);
    default:
      return String(value).trim() !== '';
  }
};

/** Numero di filtri aggiuntivi attivi (esclusa la ricerca testuale) */
export const countActiveFilters = (config, values) =>
  (config?.filters || []).filter((f) => isFilterActive(f, values?.[f.key])).length;

const getOptionLabel = (filter, value) => {
  const opt = (filter.options || []).find((o) => o.value === value);
  return opt ? opt.label : String(value);
};

/** Testo mostrato nella chip di un filtro attivo */
export const getChipLabel = (filter, value) => {
  if (filter.chipLabel) return filter.chipLabel(value);
  let text;
  switch (filter.type) {
    case 'select':
      text = getOptionLabel(filter, value);
      break;
    case 'multiselect':
      text = value.map((v) => getOptionLabel(filter, v)).join(', ');
      break;
    case 'boolean':
      text = value ? filter.trueLabel || 'Sì' : filter.falseLabel || 'No';
      break;
    case 'range': {
      const hasMin = value.min !== '' && value.min != null;
      const hasMax = value.max !== '' && value.max != null;
      if (hasMin && hasMax) text = `${value.min} - ${value.max}`;
      else if (hasMin) text = `≥ ${value.min}`;
      else text = `≤ ${value.max}`;
      break;
    }
    default:
      text = String(value);
  }
  return `${filter.label}: ${text}`;
};

const getItemValue = (filter, item) => (filter.getValue ? filter.getValue(item) : getByPath(item, filter.field || filter.key));

const matchFilter = (filter, item, value) => {
  if (filter.match) return filter.match(item, value);
  const itemValue = getItemValue(filter, item);
  switch (filter.type) {
    case 'select':
      // eslint-disable-next-line eqeqeq
      return Array.isArray(itemValue) ? itemValue.some((v) => v == value) : itemValue == value;
    case 'multiselect':
      // eslint-disable-next-line eqeqeq
      return Array.isArray(itemValue) ? itemValue.some((v) => value.some((s) => s == v)) : value.some((s) => s == itemValue);
    case 'boolean':
      return Boolean(itemValue) === value;
    case 'range': {
      const num = parseFloat(itemValue);
      if (isNaN(num)) return false;
      if (value.min !== '' && value.min != null && num < parseFloat(value.min)) return false;
      if (value.max !== '' && value.max != null && num > parseFloat(value.max)) return false;
      return true;
    }
    default:
      return normalize(itemValue).includes(normalize(value));
  }
};

const matchSearch = (search, item, text) => {
  const terms = normalize(text).split(/\s+/).filter(Boolean);
  if (terms.length === 0) return true;
  const haystack = search.getText
    ? normalize(search.getText(item))
    : (search.fields || []).map((f) => normalize(getByPath(item, f))).join(' ');
  // Ogni parola cercata deve essere presente (es. "rossi mario")
  return terms.every((t) => haystack.includes(t));
};

/** Applica ricerca e filtri attivi a una lista di elementi */
export const applyFilters = (items, values, config) => {
  if (!Array.isArray(items)) return [];
  const searchKey = getSearchKey(config);
  const searchText = values?.[searchKey];
  const activeFilters = (config?.filters || []).filter((f) => isFilterActive(f, values?.[f.key]));

  return items.filter((item) => {
    if (config?.search && searchText && !matchSearch(config.search, item, searchText)) return false;
    return activeFilters.every((f) => matchFilter(f, item, values[f.key]));
  });
};
