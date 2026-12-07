import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Typography,
  Box,
  Divider,
  CircularProgress,
  Alert,
  Chip,
} from '@mui/material';
import { EmojiEvents as TrophyIcon, Close as CloseIcon, Print as PrintIcon, GetApp as ExportIcon } from '@mui/icons-material';
import { CompetitionTipology, CategoryTypeId } from '../constants/enums/CompetitionEnums';

const { getCategoriesByCompetizione, printCategories, exportCategories } = await import('../api/categories');

const CategorySummaryModal = ({ open, onClose, competitionId }) => {
  const [loading, setLoading] = useState(false);
  const [printing, setPrinting] = useState(false);
  const [error, setError] = useState(null);
  const [categories, setCategories] = useState([]);
  const [summary, setSummary] = useState({
    totalCategories: 0,
    totalAthletes: 0,
    medals: {
      gold: 0,
      silver: 0,
      bronze: 0,
      total: 0,
    },
    demoMedals: {
      gold: 0,
      silver: 0,
      bronze: 0,
      total: 0,
    },
  });

  const isDemoCategory = (category) => category.tipoCategoria?.id === CategoryTypeId.DEMO;

  useEffect(() => {
    if (open && competitionId) {
      loadCategorySummary();
    }
  }, [open, competitionId]);

  const loadCategorySummary = async () => {
    try {
      setLoading(true);
      setError(null);

      const categoriesData = await getCategoriesByCompetizione(competitionId);

      // Calculate summary: medaglie standard e medaglie demo conteggiate separatamente
      const totalCategories = categoriesData.length;
      let totalAthletes = 0;
      const standard = { gold: 0, silver: 0, bronze: 0 };
      const demo = { gold: 0, silver: 0, bronze: 0 };

      categoriesData.forEach((category) => {
        const athleteCount = category.maxPartecipanti || 0;
        totalAthletes += athleteCount;

        const medals = getMedalInfo(athleteCount, category.tipoCategoria?.tipoCompetizione?.id);
        const target = isDemoCategory(category) ? demo : standard;
        target.gold += medals.gold;
        target.silver += medals.silver;
        target.bronze += medals.bronze;
      });

      setCategories(categoriesData);
      setSummary({
        totalCategories,
        totalAthletes,
        medals: { ...standard, total: standard.gold + standard.silver + standard.bronze },
        demoMedals: { ...demo, total: demo.gold + demo.silver + demo.bronze },
      });
    } catch (err) {
      console.error('Errore nel caricamento del riepilogo categorie:', err);
      setError('Impossibile caricare il riepilogo delle categorie');
    } finally {
      setLoading(false);
    }
  };

  const getMedalInfo = (athleteCount, competitionTypeId) => {
    if (competitionTypeId !== CompetitionTipology.COMPLEMENTARI) {
      if (athleteCount > 3) {
        if (competitionTypeId === CompetitionTipology.COMBATTIMENTO) {
          return { gold: 1, silver: 1, bronze: 2 };
        } else {
          return { gold: 1, silver: 1, bronze: 1 };
        }
      } else if (athleteCount === 3) {
        return { gold: 1, silver: 1, bronze: 1 };
      } else if (athleteCount === 2) {
        return { gold: 1, silver: 1, bronze: 0 };
      } else if (athleteCount === 1) {
        return { gold: 1, silver: 0, bronze: 0 };
      }
    }
    return { gold: 0, silver: 0, bronze: 0 };
  };

  const handlePrint = async () => {
    try {
      setPrinting(true);
      await printCategories(competitionId);
    } catch (err) {
      console.error('Errore nella stampa:', err);
      setError('Impossibile stampare le categorie: ' + err.message);
    } finally {
      setPrinting(false);
    }
  };

  const handleExport = async () => {
    try {
      setPrinting(true);
      await exportCategories(competitionId);
    } catch (err) {
      console.error("Errore nell'export:", err);
      setError('Impossibile esportare le categorie: ' + err.message);
    } finally {
      setPrinting(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="lg" fullWidth>
      <DialogTitle>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <Box sx={{ display: 'flex', alignItems: 'center' }}>
            <TrophyIcon sx={{ mr: 1, color: 'primary.main' }} />
            <Typography variant="h6">Riepilogo Generale Categorie</Typography>
          </Box>
          <Button onClick={onClose} size="small">
            <CloseIcon />
          </Button>
        </Box>
      </DialogTitle>

      <DialogContent dividers>
        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', p: 4 }}>
            <CircularProgress />
          </Box>
        ) : error ? (
          <Alert severity="error">{error}</Alert>
        ) : (
          <>
            {/* Summary Cards */}
            <Box sx={{ display: 'flex', gap: 2, mb: 3, flexWrap: 'wrap' }}>
              <Paper sx={{ p: 2, flex: 1, minWidth: 150 }}>
                <Typography variant="subtitle2" color="textSecondary">
                  Totale Categorie
                </Typography>
                <Typography variant="h4" color="primary">
                  {summary.totalCategories}
                </Typography>
              </Paper>

              <Paper sx={{ p: 2, flex: 1, minWidth: 150 }}>
                <Typography variant="subtitle2" color="textSecondary">
                  Totale Iscrizioni Atleti
                </Typography>
                <Typography variant="h4" color="primary">
                  {summary.totalAthletes}
                </Typography>
              </Paper>

              <Paper sx={{ p: 2, flex: 3, minWidth: 300 }}>
                <Box sx={{ display: 'flex', gap: 3, flexWrap: 'wrap' }}>
                  {[
                    { label: 'Medaglie Necessarie', medals: summary.medals },
                    ...(categories.some(isDemoCategory) ? [{ label: 'Medaglie Demo', medals: summary.demoMedals }] : []),
                  ].map(({ label, medals }, idx) => (
                    <React.Fragment key={label}>
                      {idx > 0 && <Divider orientation="vertical" flexItem />}
                      <Box sx={{ flex: 1, minWidth: 220 }}>
                        <Typography variant="subtitle2" color="textSecondary" gutterBottom>
                          {label}: <strong>{medals.total}</strong>
                        </Typography>
                        <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', flexWrap: 'wrap' }}>
                          <Chip label={`🥇 ${medals.gold}`} sx={{ bgcolor: '#FFD700', fontWeight: 'bold' }} />
                          <Chip label={`🥈 ${medals.silver}`} sx={{ bgcolor: '#C0C0C0', fontWeight: 'bold' }} />
                          <Chip label={`🥉 ${medals.bronze}`} sx={{ bgcolor: '#CD7F32', color: 'white', fontWeight: 'bold' }} />
                        </Box>
                      </Box>
                    </React.Fragment>
                  ))}
                </Box>
              </Paper>
            </Box>

            <Divider sx={{ my: 2 }} />

            {/* Categories Table */}
            <TableContainer component={Paper} variant="outlined">
              <Table size="small">
                <TableHead>
                  <TableRow sx={{ bgcolor: 'grey.100' }}>
                    <TableCell sx={{ fontWeight: 'bold' }}>#</TableCell>
                    <TableCell sx={{ fontWeight: 'bold' }}>Nome Categoria</TableCell>
                    <TableCell align="center" sx={{ fontWeight: 'bold' }}>
                      N° Iscritti
                    </TableCell>
                    <TableCell sx={{ fontWeight: 'bold' }}>Tipo Competizione</TableCell>
                    <TableCell align="center" sx={{ fontWeight: 'bold' }}>
                      Medaglie (🥇/🥈/🥉)
                    </TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {categories.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} align="center">
                        <Typography variant="body2" color="textSecondary" sx={{ py: 2 }}>
                          Nessuna categoria disponibile
                        </Typography>
                      </TableCell>
                    </TableRow>
                  ) : (
                    categories.map((category, index) => {
                      const athleteCount = category.maxPartecipanti || 0;
                      const medals = getMedalInfo(athleteCount, category.tipoCategoria?.tipoCompetizione?.id);

                      return (
                        <TableRow
                          key={category.id}
                          sx={{
                            '&:hover': { bgcolor: 'action.hover' },
                            bgcolor: athleteCount === 0 ? 'error.50' : 'inherit',
                          }}>
                          <TableCell>{index + 1}</TableCell>
                          <TableCell>
                            <Typography variant="body2" sx={{ fontWeight: 500 }}>
                              {category.nome}
                            </Typography>
                          </TableCell>
                          <TableCell align="center">
                            <Chip label={athleteCount} size="small" color={athleteCount === 0 ? 'error' : 'primary'} />
                          </TableCell>
                          <TableCell>
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                              {isDemoCategory(category) && <Chip label="Demo" size="small" variant="outlined" />}
                              <Typography variant="body2">{category.tipoCategoria?.tipoCompetizione?.nome || 'N/D'}</Typography>
                            </Box>
                          </TableCell>
                          <TableCell align="center">
                            <Typography variant="body2">
                              {medals.gold} / {medals.silver} / {medals.bronze}
                            </Typography>
                          </TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </TableContainer>
          </>
        )}
      </DialogContent>

      <DialogActions>
        <Button onClick={handleExport} variant="outlined" startIcon={<ExportIcon />} disabled={printing || loading}>
          {printing ? 'Esportazione in corso...' : 'Esporta'}
        </Button>
        <Button onClick={handlePrint} variant="outlined" startIcon={<PrintIcon />} disabled={printing || loading}>
          {printing ? 'Stampa in corso...' : 'Stampa'}
        </Button>
        <Button onClick={onClose} variant="contained">
          Chiudi
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default CategorySummaryModal;
