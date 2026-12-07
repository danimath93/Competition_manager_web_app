import React, { useMemo } from 'react';
import { DataGrid, GridActionsCellItem } from '@mui/x-data-grid';
import { itIT } from '@mui/x-data-grid/locales';
import { Paper } from '@mui/material';
import { Edit, Delete } from '@mui/icons-material';
import { useAuth } from '../context/AuthContext';
import muiTheme from '../styles/muiTheme';

const JudgesTable = ({ judges, onEdit, onDelete }) => {
  const { user } = useAuth();
  const isAdminOrSuperAdmin = user?.permissions === 'admin' || user?.permissions === 'superAdmin';

  // Definizione delle colonne
  const columns = useMemo(() => {
    const baseColumns = [
      {
        field: 'cognome',
        headerName: 'Cognome',
        flex: 1,
        minWidth: 120,
        filterable: false,
        sortable: true,
      },
      {
        field: 'nome',
        headerName: 'Nome',
        flex: 1,
        minWidth: 120,
        filterable: false,
        sortable: true,
      },
      {
        field: 'livello',
        headerName: 'Livello',
        width: 100,
        filterable: true,
        sortable: true,
      },
      {
        field: 'club',
        headerName: 'Club',
        flex: 1.5,
        minWidth: 160,
        filterable: true,
        sortable: true,
        valueGetter: (value, row) => row.club?.denominazione || '',
      },
      {
        field: 'nazione',
        headerName: 'Nazione',
        flex: 1,
        filterable: true,
        sortable: true,
      },
      {
        field: 'regione',
        headerName: 'Regione',
        flex: 1,
        filterable: true,
        sortable: true,
        valueGetter: (value, row) => row.regione || '',
      },
    ];

    if (isAdminOrSuperAdmin) {
      // TODO: Aggiungi colonna specifiche solo per admin e superAdmin
    }

    // Colonna Azioni
    baseColumns.push({
      field: 'actions',
      type: 'actions',
      headerName: 'Azioni',
      width: 80,
      getActions: (params) => [
        <GridActionsCellItem icon={<Edit />} label="Modifica" onClick={() => onEdit(params.row)} showInMenu={true} />,
        <GridActionsCellItem icon={<Delete />} label="Elimina" onClick={() => onDelete(params.row.id)} showInMenu={true} />,
      ],
    });

    return baseColumns;
  }, [isAdminOrSuperAdmin, onEdit, onDelete]);

  // Prepara i dati per la griglia
  const rows = useMemo(() => {
    return judges.map((judge) => ({
      ...judge,
      id: judge.id || judge.judgeId, // Assicurati che ci sia un id univoco
    }));
  }, [judges]);

  return (
    <Paper sx={{ width: '100%', height: '100%' }}>
      <DataGrid
        rows={rows}
        columns={columns}
        initialState={{
          ...muiTheme.components.MuiDataGrid.defaultProps.initialState,
          sorting: {
            sortModel: [{ field: 'cognome', sort: 'asc' }],
          },
        }}
        disableColumnMenu={false}
        localeText={itIT.components.MuiDataGrid.defaultProps.localeText}
      />
    </Paper>
  );
};

export default JudgesTable;
