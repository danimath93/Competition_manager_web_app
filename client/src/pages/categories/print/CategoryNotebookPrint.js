import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Dialog, DialogTitle, DialogContent, DialogActions, Button, Box, CircularProgress, Typography } from '@mui/material';
import { Print as PrintIcon, Close as CloseIcon } from '@mui/icons-material';
import { useReactToPrint } from 'react-to-print';
import { getCompetitionDetails } from '../../../api/competitions';
import { getSvolgimentoByCategoriaId } from '../../../api/svolgimentoCategorie';
import CategoryNotebookPages from './CategoryNotebookPages';

/**
 * Anteprima e stampa del quaderno di gara di una categoria (category) o di più categorie in un unico documento (categories).
 * tabellone, se presente, sostituisce quello salvato: va usato solo con una singola categoria.
 */
const CategoryNotebookPrint = ({ open, onClose, category, categories, tabellone }) => {
  const printRef = useRef(null);
  const [data, setData] = useState(null); // { printList, competition, svolgimenti }, null finché non caricato
  const [error, setError] = useState(null);

  const printList = useMemo(() => categories || (category ? [category] : []), [categories, category]);
  const isSingle = printList.length === 1;

  const handlePrint = useReactToPrint({
    contentRef: printRef,
    documentTitle: isSingle ? `Quaderno_Gara_${printList[0].nome}` : `Quaderni_Gara_${data?.competition?.nome || 'Competizione'}`,
  });

  useEffect(() => {
    if (!open || printList.length === 0) return undefined;
    let cancelled = false;

    setData(null);
    setError(null);
    Promise.all([getCompetitionDetails(printList[0].competizioneId), Promise.all(printList.map((cat) => getSvolgimentoByCategoriaId(cat.id)))])
      .then(([competition, svolgimenti]) => {
        if (!cancelled) setData({ printList, competition, svolgimenti });
      })
      .catch((err) => {
        console.error('Errore caricamento dati quaderno di gara:', err);
        if (!cancelled) setError('Errore nel caricamento dei dati del quaderno di gara');
      });

    return () => {
      cancelled = true;
    };
  }, [printList, open]);

  if (printList.length === 0) return null;

  // I dati possono riferirsi per un attimo all'elenco precedente
  const isReady = data?.printList === printList;

  return (
    <Dialog open={open} onClose={onClose} maxWidth="lg" fullWidth>
      <DialogTitle>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <Typography variant="h6">{isSingle ? `Quaderno di Gara - ${printList[0].nome}` : `Quaderni di Gara - ${printList.length} categorie`}</Typography>
          <Button onClick={onClose} size="small">
            <CloseIcon />
          </Button>
        </Box>
      </DialogTitle>

      <DialogContent dividers>
        <style>
          {`
            @media print {
              body {
                -webkit-print-color-adjust: exact;
                print-color-adjust: exact;
              }
              .page-break {
                page-break-before: always;
                break-before: page;
              }
              .second-page-content {
                page-break-inside: avoid;
                break-inside: avoid;
              }
              .MuiTableContainer-root {
                break-inside: avoid;
                page-break-inside: avoid;
                overflow: visible !important;
                max-height: none !important;
              }
              /* Gestione specifica per tabelloni combattimenti */
              .bracket-wrapper {
                break-inside: avoid;
                page-break-inside: avoid;
              }
              .bracket-container {
                break-inside: avoid;
                page-break-inside: avoid;
              }
              .bracket-round {
                break-inside: avoid;
                page-break-inside: avoid;
                page-break-after: auto;
              }
              /* Nascondi barre di scroll durante la stampa */
              * {
                overflow: visible !important;
              }
              /* Assicura che le tabelle si adattino alla pagina */
              table {
                page-break-inside: auto;
              }
              tr {
                page-break-inside: avoid;
                page-break-after: auto;
              }
              @page {
                size: A4 landscape;
                margin: 10mm;
                /* Rimuovi header e footer predefiniti del browser (URL, data, ecc.) */
                margin-top: 10mm;
                margin-bottom: 10mm;
              }
              /* Nascondi header e footer in alcuni browser */
              @page {
                margin-header: 0mm;
                margin-footer: 0mm;
              }
            }
          `}
        </style>
        {error && <Alert severity="error">{error}</Alert>}
        {!isReady && !error && (
          <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
            <CircularProgress />
          </Box>
        )}
        {isReady && (
          <Box
            ref={printRef}
            sx={{
              bgcolor: 'white',
              p: 3,
              '& *': { fontFamily: 'Arial, sans-serif' },
            }}>
            {printList.map((cat, index) => (
              <CategoryNotebookPages
                key={cat.id}
                category={cat}
                competition={data.competition}
                svolgimento={data.svolgimenti[index]}
                tabellone={tabellone}
                isFirst={index === 0}
              />
            ))}
          </Box>
        )}
      </DialogContent>

      <DialogActions>
        <Button onClick={onClose}>Chiudi</Button>
        <Button onClick={handlePrint} variant="contained" startIcon={<PrintIcon />} color="primary" disabled={!isReady}>
          {isSingle ? 'Stampa Quaderno' : 'Stampa Quaderni'}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default CategoryNotebookPrint;
