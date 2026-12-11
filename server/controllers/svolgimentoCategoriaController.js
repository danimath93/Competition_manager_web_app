const { SvolgimentoCategoria, Categoria, Atleta, Club, ConfigTipoCategoria, Competizione, IscrizioneAtleta, JudgingPanel, JudgeAssignment, Giudice } = require('../models');

// Commissione assegnata alla categoria, con i suoi giudici (null se non assegnata)
const findJudgingPanel = async (categoriaId) => {
  const categoria = await Categoria.findByPk(categoriaId, {
    attributes: ['id'],
    include: [
      {
        model: JudgingPanel,
        as: 'judgingPanel',
        attributes: ['id', 'number'],
        include: [
          {
            model: JudgeAssignment,
            as: 'assignments',
            attributes: ['id', 'judgeId', 'role'],
            include: [{ model: Giudice, as: 'judge', attributes: ['id', 'nome', 'cognome'] }],
          },
        ],
      },
    ],
    order: [[{ model: JudgingPanel, as: 'judgingPanel' }, { model: JudgeAssignment, as: 'assignments' }, 'id', 'ASC']],
  });
  return categoria?.judgingPanel || null;
};

exports.startSvolgimentoCategoria = async (req, res) => {
  try {
    const { categoriaId, competizioneId } = req.body;

    if (!categoriaId) {
      return res.status(400).json({ error: 'categoriaId è richiesto' });
    }
    if (!competizioneId) {
      return res.status(400).json({ error: 'competizioneId è richiesto' });
    }

    const competizione = await Competizione.findByPk(competizioneId);

    if (!competizione) {
      return res.status(404).json({ error: 'Competizione non trovata' });
    }

    // 2. Sceglie casualmente una lettera da A a Z
    const categoryLetter = String.fromCharCode(65 + Math.floor(Math.random() * 26));

    // Cerca se già esiste
    let svolg = await SvolgimentoCategoria.findOne({ where: { categoriaId, competizioneId } });
    if (!svolg) {
      svolg = await SvolgimentoCategoria.create({
        categoriaId,
        competizioneId,
        letteraEstratta: categoryLetter,
        stato: 'In definizione',
      });

      // Prendi atleti dalla categoria
      const categoria = await Categoria.findByPk(categoriaId, {
        attributes: ['id', 'nome', 'tipoCategoriaId'],
      });
      if (!categoria) return res.status(404).json({ error: 'Categoria non trovata' });

      // Per le categorie di combattimento, genera un tabellone base
      // TODO: gestire correttamente con gli ID specifici per combattimenti
      const tipoCat = await ConfigTipoCategoria.findByPk(categoria.tipoCategoriaId);
      if (tipoCat && /light\s*contact/i.test(tipoCat.nome)) {
        svolg.tabellone = { rounds: [] };
        await svolg.save();
      }
    }
    res.json({ svolgimentoId: svolg.id, stato: svolg.stato });
  } catch (err) {
    res.status(500).json({ error: 'Errore avvio svolgimento categoria', details: err.message });
  }
};

// GET svolgimento categoria
exports.getSvolgimentoCategoria = async (req, res) => {
  try {
    const { id } = req.params;
    const svolg = await SvolgimentoCategoria.findByPk(id);
    if (!svolg) return res.status(404).json({ error: 'Svolgimento non trovato' });
    if (svolg.categoriaId) {
      // Se la categoria è definita, aggiungo le caratteristiche degli atleti che mi servono
      const iscrizioni = await IscrizioneAtleta.findAll({
        where: { categoriaId: svolg.categoriaId, competizioneId: svolg.competizioneId },
        include: [
          {
            model: Atleta,
            as: 'atleta',
            attributes: ['id', 'nome', 'cognome', 'dataNascita', 'sesso'],
            include: [
              {
                model: Club,
                as: 'club',
                attributes: ['id', 'denominazione'],
              },
            ],
          },
        ],
      });
      // Creo l'array di atleti e aggiungo il peso preso dall'iscrizione
      const atleti = iscrizioni.map((ia) => {
        const atletaData = ia.atleta ? ia.atleta.get({ plain: true }) : null;
        if (atletaData) {
          atletaData.peso = ia.peso || null;
        }
        return atletaData;
      });
      svolg.dataValues.atleti = atleti;
      svolg.dataValues.judgingPanel = await findJudgingPanel(svolg.categoriaId);
    }
    res.json(svolg);
  } catch (err) {
    res.status(500).json({ error: 'Errore get svolgimento categoria', details: err.message });
  }
};

// GET svolgimento categoria tramite categoriaId
exports.getSvolgimentoByCategoriaId = async (req, res) => {
  try {
    const { categoriaId } = req.params;
    const svolg = await SvolgimentoCategoria.findOne({ where: { categoriaId } });
    if (!svolg) return res.status(404).json({ error: 'Svolgimento non trovato' });
    // Aggiungo le caratteristiche degli atleti che mi servono
    const iscrizioni = await IscrizioneAtleta.findAll({
      where: { categoriaId: svolg.categoriaId, competizioneId: svolg.competizioneId },
      include: [
        {
          model: Atleta,
          as: 'atleta',
          attributes: ['id', 'nome', 'cognome', 'dataNascita', 'sesso'],
          include: [
            {
              model: Club,
              as: 'club',
              attributes: ['id', 'denominazione', 'abbreviazione'],
            },
          ],
        },
      ],
    });
    const atleti = iscrizioni.map((ia) => ia.atleta);
    svolg.dataValues.atleti = atleti;
    svolg.dataValues.judgingPanel = await findJudgingPanel(svolg.categoriaId);
    res.json(svolg);
  } catch (err) {
    res.status(500).json({ error: 'Errore get svolgimento per categoriaId', details: err.message });
  }
};

// PATCH svolgimento categoria (autosave)
exports.patchSvolgimentoCategoria = async (req, res) => {
  try {
    const { id } = req.params;
    const { punteggi, commissione, classifica, tabellone, stato, letteraEstratta } = req.body;
    const svolg = await SvolgimentoCategoria.findByPk(id);
    if (!svolg) return res.status(404).json({ error: 'Svolgimento non trovato' });
    if (punteggi !== undefined) svolg.punteggi = punteggi;
    if (commissione !== undefined) svolg.commissione = commissione;
    if (classifica !== undefined) svolg.classifica = classifica;
    if (tabellone !== undefined) svolg.tabellone = tabellone;
    if (stato !== undefined) svolg.stato = stato;
    if (letteraEstratta !== undefined) svolg.letteraEstratta = letteraEstratta;
    await svolg.save();
    res.json(svolg);
  } catch (err) {
    res.status(500).json({ error: 'Errore patch svolgimento categoria', details: err.message });
  }
};

exports.getSvolgimentiByCompetizione = async (req, res) => {
  try {
    const svolg = await SvolgimentoCategoria.findAll({
      where: { competizioneId: req.params.id },
    });

    return res.json(svolg);
  } catch (err) {
    res.status(500).json({ error: 'Errore nel recupero svolgimenti' });
  }
};

// genera tabellone server-side (semplice seeding)
exports.generateTabellone = async (req, res) => {
  try {
    const { id } = req.params; // svolgimentoId
    const svolg = await SvolgimentoCategoria.findByPk(id);
    if (!svolg) return res.status(404).json({ error: 'Svolgimento non trovato' });

    // prendi atleti snapshot
    const atletiSnap = {};
    const participants = atletiSnap.map((a) => ({ id: a.atletaId, nome: a.nome, cognome: a.cognome }));

    // genera tabellone (stessa logica frontend)
    const nextPow2 = Math.pow(2, Math.ceil(Math.log2(Math.max(1, participants.length))));
    const matchesRound0 = [];
    let idx = 0;
    while (idx < participants.length) {
      const p1 = participants[idx] || null;
      const p2 = participants[idx + 1] || null;
      matchesRound0.push({
        id: `r0m${matchesRound0.length}`,
        players: [p1, p2],
        winner: null,
        from: [],
      });
      idx += 2;
    }
    const rounds = [{ matches: matchesRound0 }];
    let prev = matchesRound0;
    let roundIdx = 1;
    while (prev.length > 1) {
      const cur = [];
      for (let i = 0; i < prev.length; i += 2) {
        const left = prev[i];
        const right = prev[i + 1] || null;
        cur.push({
          id: `r${roundIdx}m${cur.length}`,
          players: [null, null],
          winner: null,
          from: [left.id, right ? right.id : null],
        });
      }
      rounds.push({ matches: cur });
      prev = cur;
      roundIdx++;
    }

    const tabellone = { rounds };
    svolg.tabellone = tabellone;
    svolg.stato = 'In corso';
    await svolg.save();
    return res.json(tabellone);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Errore generazione tabellone', details: err.message });
  }
};

// salva intero tabellone
exports.saveTabellone = async (req, res) => {
  try {
    const { id } = req.params;
    const { tabellone } = req.body;
    const svolg = await SvolgimentoCategoria.findByPk(id);
    if (!svolg) return res.status(404).json({ error: 'Svolgimento non trovato' });
    svolg.tabellone = tabellone;
    svolg.stato = 'In corso';
    await svolg.save();
    return res.json(svolg);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Errore salvataggio tabellone', details: err.message });
  }
};

// setta il vincitore di un match (matchId è stringa come 'r0m1')
exports.setMatchWinner = async (req, res) => {
  try {
    const { id, matchId } = req.params;
    const { winnerAtletaId } = req.body;
    const svolg = await SvolgimentoCategoria.findByPk(id);
    if (!svolg) return res.status(404).json({ error: 'Svolgimento non trovato' });
    const tab = svolg.tabellone || { rounds: [] };

    // trova match e imposta winner
    let found = false;
    for (let r = 0; r < tab.rounds.length; r++) {
      for (let mi = 0; mi < tab.rounds[r].matches.length; mi++) {
        const m = tab.rounds[r].matches[mi];
        if (m.id === matchId) {
          // trova l'oggetto atleta tra i players
          const winnerObj = (m.players || []).find((p) => p && p.id === winnerAtletaId);
          if (!winnerObj) return res.status(400).json({ error: 'Atleta non presente nel match' });
          m.winner = winnerObj;
          found = true;

          // advance winner to next round
          if (r + 1 < tab.rounds.length) {
            const nextRound = tab.rounds[r + 1];
            for (const nm of nextRound.matches) {
              const idxFrom = nm.from ? nm.from.indexOf(m.id) : -1;
              if (idxFrom >= 0) {
                nm.players[idxFrom] = winnerObj;
              }
            }
          }
        }
      }
    }
    if (!found) return res.status(404).json({ error: 'Match non trovato' });

    // --- NUOVA VERSIONE SALVATAGGIO CLASSIFICA ---
    const finalRound = tab.rounds[tab.rounds.length - 1];
    const finalMatch = finalRound.matches[0];
    const finalWinner = finalMatch.winner;

    if (finalWinner) {
      const finalLoser = finalMatch.players.find((p) => p && p.id !== finalWinner.id);

      // ---- Preleva semifinali ----
      const semiRound = tab.rounds[tab.rounds.length - 2];
      let semisLosers = [];

      if (semiRound) {
        for (const sm of semiRound.matches) {
          if (sm.winner) {
            const loser = sm.players.find((p) => p && p.id !== sm.winner.id);
            if (loser) semisLosers.push(loser);
          } else {
            const loser = sm.players.find((p) => p);
            if (loser) semisLosers.push(loser);
          }
        }
      }

      // ---- Determina tipo categoria ----
      const categoria = await Categoria.findByPk(svolg.categoriaId);
      const nomeCat = categoria.nome || '';
      const isQuyen = nomeCat.toLowerCase().startsWith('quyen');

      // ---- Costruisci nuova classifica finale ----
      let newClassifica = [];

      // 1° posto
      newClassifica.push({ pos: 1, atletaId: finalWinner.nome });

      // 2° posto
      if (finalLoser) {
        newClassifica.push({ pos: 2, atletaId: finalLoser.atletaId });
      }

      // 3° posto (quyen = 1 solo bronzo)
      if (isQuyen) {
        if (semisLosers.length > 0) {
          newClassifica.push({
            pos: 3,
            atletaId: semisLosers[0].atletaId,
          });
        }
      } else {
        // light/fighting = 2 bronzi ex aequo
        for (const l of semisLosers) {
          newClassifica.push({ pos: 3, atletaId: l.atletaId });
        }
      }

      svolg.classifica = newClassifica;
      svolg.stato = 'Conclusa';
    } else {
      svolg.stato = 'In corso';
    }

    svolg.tabellone = tab;
    console.log('>> CLASSIFICA SALVATA:', JSON.stringify(computedClassifica, null, 2));
    svolg.classifica = computedClassifica;
    await svolg.save();

    return res.json({ tabellone: tab, classifica: computedClassifica, stato: svolg.stato });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Errore impostazione vincitore', details: err.message });
  }
};
