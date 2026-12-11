import React from 'react';
import { Box, Typography, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Paper, Divider } from '@mui/material';
import { CompetitionTipology } from '../../../constants/enums/CompetitionEnums';
import CategoryNotebookPrintBracketView from './CategoryNotebookPrintBracketView';
import CategoryNotebookPrintTableView from './CategoryNotebookPrintTableView';

const orderAthletesByKeyLetter = (atleti, keyLetter) => {
  if (!keyLetter) return atleti;

  // Ordina gli atleti alfabeticamente per cognome
  const orderedAthletes = [...(atleti || [])].sort((a, b) => {
    const nameA = (a.cognome || '').toUpperCase();
    const nameB = (b.cognome || '').toUpperCase();
    return nameA.localeCompare(nameB);
  });

  // Ruota l'array in modo che i primi atleti siano quelli con la lettera estratta
  let orderedByLetter = [];
  let orderIdx = orderedAthletes.findIndex((a) => (a.cognome || '').toUpperCase().startsWith(keyLetter.toUpperCase()));
  if (orderIdx !== -1) {
    orderedByLetter = [...orderedAthletes.slice(orderIdx), ...orderedAthletes.slice(0, orderIdx)];
  } else {
    // Se la lettera non corrisponde a nessun atleta, prende il primo cognome successivo con la lettera più vicina
    orderIdx = orderedAthletes.findIndex((a) => (a.cognome || '').toUpperCase() > keyLetter.toUpperCase());
    orderedByLetter = orderIdx !== -1 ? [...orderedAthletes.slice(orderIdx), ...orderedAthletes.slice(0, orderIdx)] : orderedAthletes;
  }
  return orderedByLetter;
};

const getUppercase = (str) => {
  return (str || '').toUpperCase();
};

const getUpperLowerCase = (str) => {
  if (!str) return '';
  return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
};

/**
 * Pagine del quaderno di gara di una categoria. Dalla seconda categoria in poi iniziano su una nuova pagina.
 */
const CategoryNotebookPages = ({ category, competition, svolgimento, tabellone, isFirst }) => {
  const competitionTipology = category.tipoCategoria?.tipoCompetizione?.id || CompetitionTipology.QUYEN;
  const startLetter = svolgimento.letteraEstratta || 'N/A';
  const athletes = [...(svolgimento.atleti || [])].sort((a, b) => getUppercase(a.cognome).localeCompare(getUppercase(b.cognome)));
  const orderedAthletes = orderAthletesByKeyLetter(athletes, svolgimento.letteraEstratta);

  // TODO: inserire la gestione della commisione caricando i dati necessari

  return (
    <>
      {/* PRIMA PAGINA */}
      <Box className={isFirst ? undefined : 'page-break'}>
        {/* Intestazione */}
        <Box sx={{ textAlign: 'center', mb: 2 }}>
          <Typography variant="h4" sx={{ fontWeight: 'bold', mb: 2, fontSize: '1.2rem' }}>
            {competition?.nome}
          </Typography>
          <Typography variant="h5" sx={{ fontWeight: 'bold', mb: 0.5, fontSize: '1.0rem', textDecoration: 'underline' }}>
            QUADERNO DI GARA
          </Typography>
          <Typography variant="h5" sx={{ mb: 1, fontSize: '1.0rem' }}>
            Categoria: {category.nome}
          </Typography>
          <Divider sx={{ my: 1 }} />
        </Box>

        {/* DUE COLONNE */}
        <Box sx={{ display: 'flex', gap: 3 }}>
          {/* COLONNA SINISTRA - Atleti */}
          <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
            <Typography variant="h6" sx={{ fontWeight: 'bold', mb: 1, fontSize: '0.95rem', textAlign: 'center' }}>
              Iscrizioni ({athletes.length})
            </Typography>
            <TableContainer component={Paper} variant="outlined">
              <Table size="small">
                <TableHead>
                  <TableRow sx={{ bgcolor: 'grey.200' }}>
                    <TableCell sx={{ fontWeight: 'bold', border: '1px solid black', fontSize: '0.7rem', p: 0.5 }}>N°</TableCell>
                    <TableCell sx={{ fontWeight: 'bold', border: '1px solid black', fontSize: '0.7rem', p: 0.5 }}>Cognome Nome</TableCell>
                    <TableCell sx={{ fontWeight: 'bold', border: '1px solid black', fontSize: '0.7rem', p: 0.5 }}>Associazione</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {athletes.map((athlete, index) => (
                    <TableRow key={athlete.id}>
                      <TableCell sx={{ border: '1px solid black', fontSize: '0.65rem', p: 0.3 }}>{index + 1}</TableCell>
                      <TableCell sx={{ border: '1px solid black', fontSize: '0.65rem', p: 0.3 }}>
                        {getUppercase(athlete.cognome)} {getUpperLowerCase(athlete.nome)}
                      </TableCell>
                      <TableCell sx={{ border: '1px solid black', fontSize: '0.65rem', p: 0.3 }}>
                        {athlete.club?.abbreviazione || athlete.club?.denominazione || 'N/D'}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>

            {/* Lettera Estratta - Solo per competizioni non di combattimento */}
            {competitionTipology !== CompetitionTipology.COMBATTIMENTO && (
              <Box sx={{ mt: 'auto', pt: 2, textAlign: 'center' }}>
                <Typography sx={{ fontWeight: 'bold', fontSize: '0.85rem' }}>
                  Lettera di esecuzione estratta: <span style={{ fontSize: '1rem' }}>{startLetter}</span>
                </Typography>
              </Box>
            )}
          </Box>

          {/* COLONNA DESTRA - Podio e Commissione */}
          <Box sx={{ flex: 1 }}>
            {/* Sezione Podio */}
            <Box sx={{ mb: 3 }}>
              <Typography variant="h6" sx={{ fontWeight: 'bold', mb: 1, fontSize: '0.95rem', textAlign: 'center' }}>
                Classifica
              </Typography>
              <TableContainer component={Paper} variant="outlined">
                <Table size="small">
                  <TableHead>
                    <TableRow sx={{ bgcolor: 'grey.200' }}>
                      <TableCell
                        sx={{
                          fontWeight: 'bold',
                          border: '1px solid black',
                          width: '15%',
                          fontSize: '0.7rem',
                          p: 0.5,
                        }}>
                        Posizione
                      </TableCell>
                      <TableCell
                        sx={{
                          fontWeight: 'bold',
                          border: '1px solid black',
                          width: '45%',
                          fontSize: '0.7rem',
                          p: 0.5,
                        }}>
                        Cognome Nome
                      </TableCell>
                      <TableCell
                        sx={{
                          fontWeight: 'bold',
                          border: '1px solid black',
                          width: '40%',
                          fontSize: '0.7rem',
                          p: 0.5,
                        }}>
                        Associazione
                      </TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    <TableRow>
                      <TableCell
                        sx={{
                          border: '1px solid black',
                          fontWeight: 'bold',
                          bgcolor: '#FFD700',
                          fontSize: '0.7rem',
                          p: 0.5,
                        }}>
                        🥇 1°
                      </TableCell>
                      <TableCell sx={{ border: '1px solid black', height: 35, fontSize: '0.65rem', p: 0.5 }}>&nbsp;</TableCell>
                      <TableCell sx={{ border: '1px solid black', height: 35, fontSize: '0.65rem', p: 0.5 }}>&nbsp;</TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell
                        sx={{
                          border: '1px solid black',
                          fontWeight: 'bold',
                          bgcolor: '#C0C0C0',
                          fontSize: '0.7rem',
                          p: 0.5,
                        }}>
                        🥈 2°
                      </TableCell>
                      <TableCell sx={{ border: '1px solid black', height: 35, fontSize: '0.65rem', p: 0.5 }}>&nbsp;</TableCell>
                      <TableCell sx={{ border: '1px solid black', height: 35, fontSize: '0.65rem', p: 0.5 }}>&nbsp;</TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell
                        sx={{
                          border: '1px solid black',
                          fontWeight: 'bold',
                          bgcolor: '#CD7F32',
                          color: 'white',
                          fontSize: '0.7rem',
                          p: 0.5,
                        }}>
                        🥉 3°
                      </TableCell>
                      <TableCell sx={{ border: '1px solid black', height: 35, fontSize: '0.65rem', p: 0.5 }}>&nbsp;</TableCell>
                      <TableCell sx={{ border: '1px solid black', height: 35, fontSize: '0.65rem', p: 0.5 }}>&nbsp;</TableCell>
                    </TableRow>
                  </TableBody>
                </Table>
              </TableContainer>
            </Box>

            {/* Commissione Giudicante */}
            <Box>
              <Typography variant="h6" sx={{ fontWeight: 'bold', mb: 1, fontSize: '0.95rem', textAlign: 'center' }}>
                Commissione
              </Typography>
              <TableContainer component={Paper} variant="outlined">
                <Table size="small">
                  <TableHead>
                    <TableRow sx={{ bgcolor: 'grey.200' }}>
                      <TableCell
                        sx={{
                          fontWeight: 'bold',
                          border: '1px solid black',
                          width: '15%',
                          fontSize: '0.7rem',
                          p: 0.5,
                        }}>
                        Qualifica
                      </TableCell>
                      <TableCell
                        sx={{
                          fontWeight: 'bold',
                          border: '1px solid black',
                          width: '45%',
                          fontSize: '0.7rem',
                          p: 0.5,
                        }}>
                        Cognome Nome
                      </TableCell>
                      <TableCell
                        sx={{
                          fontWeight: 'bold',
                          border: '1px solid black',
                          width: '40%',
                          fontSize: '0.7rem',
                          p: 0.5,
                        }}>
                        Firma
                      </TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {/* Capo commissione */}
                    <TableRow>
                      <TableCell
                        sx={{
                          border: '1px solid black',
                          fontWeight: 'bold',
                          width: '10%',
                          fontSize: '0.65rem',
                          p: 0.3,
                        }}>
                        Capo Commissione
                      </TableCell>
                      <TableCell sx={{ border: '1px solid black', fontSize: '0.65rem', p: 0.3 }}></TableCell>
                      <TableCell sx={{ border: '1px solid black', height: 25, p: 0.3 }}>&nbsp;</TableCell>
                    </TableRow>

                    {/* Giudici principali */}
                    {[1, 2, 3, 4, 5].map((num) => {
                      const judge = null;
                      return (
                        <TableRow key={`main-${num}`}>
                          <TableCell sx={{ border: '1px solid black', fontWeight: 'bold', fontSize: '0.65rem', p: 0.3 }}>Giudice {num}</TableCell>
                          <TableCell sx={{ border: '1px solid black', fontSize: '0.65rem', p: 0.3 }}>
                            {judge ? `${judge.cognome} ${judge.nome}` : ''}
                          </TableCell>
                          <TableCell sx={{ border: '1px solid black', height: 25, p: 0.3 }}>&nbsp;</TableCell>
                        </TableRow>
                      );
                    })}

                    {/* Giudici riserva */}
                    {[1].map((num) => {
                      const judge = null;
                      return (
                        <TableRow key={`reserve-${num}`}>
                          <TableCell
                            sx={{
                              border: '1px solid black',
                              fontWeight: 'bold',
                              fontStyle: 'italic',
                              fontSize: '0.65rem',
                              p: 0.3,
                            }}>
                            Giudice R. {num}
                          </TableCell>
                          <TableCell sx={{ border: '1px solid black', fontSize: '0.65rem', p: 0.3 }}>
                            {judge ? `${judge.cognome} ${judge.nome}` : ''}
                          </TableCell>
                          <TableCell sx={{ border: '1px solid black', height: 25, p: 0.3 }}>&nbsp;</TableCell>
                        </TableRow>
                      );
                    })}

                    {/* Tavolo */}
                    {[1, 2].map((num) => {
                      const judge = null;
                      return (
                        <TableRow key={`table-${num}`}>
                          <TableCell
                            sx={{
                              border: '1px solid black',
                              fontWeight: 'bold',
                              fontStyle: 'italic',
                              fontSize: '0.65rem',
                              p: 0.3,
                            }}>
                            Addetto T. {num}
                          </TableCell>
                          <TableCell sx={{ border: '1px solid black', fontSize: '0.65rem', p: 0.3 }}>
                            {judge ? `${judge.cognome} ${judge.nome}` : ''}
                          </TableCell>
                          <TableCell sx={{ border: '1px solid black', height: 25, p: 0.3 }}>&nbsp;</TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </TableContainer>
            </Box>
          </Box>
        </Box>
      </Box>

      {/* SECONDA PAGINA - Tabelle Punteggi o Tabellone Combattimenti */}
      <Box className="page-break" sx={{ pt: 3 }}>
        <Box className="second-page-content">
          {/* Intestazione seconda pagina */}
          {competitionTipology === CompetitionTipology.COMBATTIMENTO ? null : (
            <Box sx={{ textAlign: 'center', mb: 1.5 }}>
              <Typography variant="h5" sx={{ fontWeight: 'bold', fontSize: '1.2rem' }}>
                {category.nome} - {competitionTipology === CompetitionTipology.COMBATTIMENTO ? 'Tabellone Combattimenti' : 'Tabella Punteggi'}
              </Typography>
              <Divider sx={{ my: 1 }} />
            </Box>
          )}

          {/* Visualizzazione condizionale: Tabellone o Griglia */}
          {competitionTipology === CompetitionTipology.COMBATTIMENTO ? (
            <CategoryNotebookPrintBracketView tabellone={tabellone || svolgimento.tabellone} athletes={athletes} />
          ) : (
            <CategoryNotebookPrintTableView orderedAthletes={orderedAthletes} getUppercase={getUppercase} getUpperLowerCase={getUpperLowerCase} />
          )}
        </Box>
      </Box>
    </>
  );
};

export default CategoryNotebookPages;
