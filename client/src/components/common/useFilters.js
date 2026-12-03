import { useCallback, useMemo, useState } from 'react';
import { applyFilters, countActiveFilters, getEmptyFilterValues } from './filterUtils';

/**
 * Hook che gestisce lo stato dei filtri e restituisce gli elementi filtrati.
 *
 * const { values, setValues, filteredItems, reset, activeCount } = useFilters(config, items, initialValues);
 * <FilterBar config={config} values={values} onChange={setValues} />
 */
const useFilters = (config, items = [], initialValues = {}) => {
  const [values, setValues] = useState(() => ({ ...getEmptyFilterValues(config), ...initialValues }));

  const filteredItems = useMemo(() => applyFilters(items, values, config), [items, values, config]);

  const activeCount = useMemo(() => countActiveFilters(config, values), [config, values]);

  const reset = useCallback(() => setValues(getEmptyFilterValues(config)), [config]);

  return { values, setValues, filteredItems, reset, activeCount };
};

export default useFilters;
