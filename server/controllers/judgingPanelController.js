const { sequelize, JudgingPanel, JudgeAssignment, Giudice, Competizione, Categoria, ConfigTipoCategoria, UtentiLogin } = require('../models');
const logger = require('../helpers/logger/logger');

const { JUDGE_ROLES } = JudgeAssignment;
const ADMIN_PERMISSIONS = ['admin', 'superAdmin'];

// Specialità che richiedono la pool arbitrale: Quyen e Combattimento (le attività complementari no)
const JUDGED_COMPETITION_TYPE_IDS = [1, 3];

// Middleware: accesso consentito solo ad admin, superAdmin e club organizzatore della competizione
const requireCompetitionManager = async (req, res, next) => {
  const { competitionId } = req.params;
  try {
    // Il token contiene solo username e permessi: il club si legge dal database
    const user = await UtentiLogin.findOne({ where: { username: req.user.username }, attributes: ['permissions', 'clubId'] });
    const competition = await Competizione.findByPk(competitionId, { attributes: ['id', 'organizzatoreClubId'] });
    if (!competition) return res.status(404).json({ error: 'Competizione non trovata' });

    const isAdmin = ADMIN_PERMISSIONS.includes(user?.permissions);
    const isOrganizer = user?.permissions === 'club' && user.clubId !== null && user.clubId === competition.organizzatoreClubId;
    if (!isAdmin && !isOrganizer) {
      logger.warn(`Accesso negato alle commissioni - Competizione: ${competitionId}, Utente: ${req.user.username}`);
      return res.status(403).json({ error: 'Non hai i permessi per gestire la pool arbitrale di questa competizione' });
    }
  } catch (error) {
    logger.error(`Errore nella verifica dei permessi (competizione ${competitionId}): ${error.message}`, { stack: error.stack });
    return res.status(500).json({ error: 'Errore nella verifica dei permessi', details: error.message });
  }
  return next();
};

const findPanels = (competitionId) =>
  JudgingPanel.findAll({
    where: { competitionId, competitionTypeId: JUDGED_COMPETITION_TYPE_IDS },
    include: [
      {
        model: JudgeAssignment,
        as: 'assignments',
        attributes: ['id', 'judgeId', 'role'],
        include: [{ model: Giudice, as: 'judge', attributes: ['id', 'nome', 'cognome'] }],
      },
      { model: Categoria, as: 'categories', attributes: ['id'] },
    ],
    order: [
      ['competitionTypeId', 'ASC'],
      ['number', 'ASC'],
      [{ model: JudgeAssignment, as: 'assignments' }, 'id', 'ASC'],
    ],
  });

// Ritorna il messaggio di errore, oppure null se le commissioni sono valide
const validatePanels = (panels) => {
  if (!Array.isArray(panels)) return 'Elenco delle commissioni mancante';

  const usedPanelIds = new Set();
  for (const panel of panels) {
    if (!panel || !Array.isArray(panel.assignments)) return 'Formato delle commissioni non valido';
    if (!JUDGED_COMPETITION_TYPE_IDS.includes(panel.competitionTypeId)) return 'Specialità della commissione non valida';
    if (panel.id) {
      if (usedPanelIds.has(panel.id)) return 'La stessa commissione è presente più volte';
      usedPanelIds.add(panel.id);
    }

    let chiefs = 0;
    for (const assignment of panel.assignments) {
      if (!Number.isInteger(assignment?.judgeId) || !JUDGE_ROLES.includes(assignment.role)) return 'Assegnazione di un giudice non valida';
      if (assignment.role === 'C') chiefs += 1;
    }
    if (chiefs > 1) return 'Una commissione può avere un solo capo commissione';
  }
  return null;
};

const getPanelsByCompetition = async (req, res) => {
  try {
    res.json(await findPanels(req.params.competitionId));
  } catch (error) {
    logger.error(`Errore nel recupero delle commissioni (competizione ${req.params.competitionId}): ${error.message}`, { stack: error.stack });
    res.status(500).json({ error: 'Errore nel recupero delle commissioni', details: error.message });
  }
};

// Sovrascrive le commissioni della competizione: quelle con id vengono aggiornate, quelle assenti eliminate (solo se senza categorie)
const savePanels = async (req, res) => {
  const { competitionId } = req.params;
  const { panels } = req.body;

  const validationError = validatePanels(panels);
  if (validationError) {
    return res.status(400).json({ error: validationError });
  }

  const transaction = await sequelize.transaction();
  const fail = async (status, message) => {
    await transaction.rollback();
    logger.warn(`Salvataggio commissioni rifiutato (competizione ${competitionId}): ${message}`);
    return res.status(status).json({ error: message });
  };

  try {
    // Il lock sulla competizione serializza i salvataggi concorrenti
    const competition = await Competizione.findByPk(competitionId, { transaction, lock: transaction.LOCK.UPDATE });
    if (!competition) return await fail(404, 'Competizione non trovata');

    // Lo stesso giudice può comparire in più commissioni
    const judgeIds = [...new Set(panels.flatMap((panel) => panel.assignments.map((a) => a.judgeId)))];
    const foundJudges = await Giudice.count({ where: { id: judgeIds }, transaction });
    if (foundJudges !== judgeIds.length) return await fail(400, 'Uno o più giudici selezionati non esistono più');

    const existing = await JudgingPanel.findAll({ where: { competitionId, competitionTypeId: JUDGED_COMPETITION_TYPE_IDS }, transaction });
    const existingById = new Map(existing.map((panel) => [panel.id, panel]));
    if (panels.some((panel) => panel.id && existingById.get(panel.id)?.competitionTypeId !== panel.competitionTypeId)) {
      return await fail(409, 'Le commissioni sono state modificate da un altro utente: riapri la finestra e riprova');
    }

    const keptIds = new Set(panels.map((panel) => panel.id).filter(Boolean));
    const removed = existing.filter((panel) => !keptIds.has(panel.id));
    for (const panel of removed) {
      const categoriesCount = await Categoria.count({ where: { judgingPanelId: panel.id }, transaction });
      if (categoriesCount > 0) {
        return await fail(409, `La commissione ${panel.number} ha categorie assegnate e non può essere eliminata`);
      }
    }

    await JudgeAssignment.destroy({ where: { judgingPanelId: existing.map((panel) => panel.id) }, transaction });
    await JudgingPanel.destroy({ where: { id: removed.map((panel) => panel.id) }, transaction });

    // La numerazione riparte da 1 per ogni specialità
    const lastNumberByType = new Map();
    for (const panel of panels) {
      const { competitionTypeId } = panel;
      const number = (lastNumberByType.get(competitionTypeId) || 0) + 1;
      lastNumberByType.set(competitionTypeId, number);
      const saved = panel.id
        ? await existingById.get(panel.id).update({ number }, { transaction })
        : await JudgingPanel.create({ competitionId, competitionTypeId, number }, { transaction });
      await JudgeAssignment.bulkCreate(
        panel.assignments.map(({ judgeId, role }) => ({ judgingPanelId: saved.id, judgeId, role })),
        { transaction }
      );
    }

    await transaction.commit();
  } catch (error) {
    await transaction.rollback();
    logger.error(`Errore nel salvataggio delle commissioni (competizione ${competitionId}): ${error.message}`, { stack: error.stack });
    return res.status(500).json({ error: 'Errore nel salvataggio delle commissioni', details: error.message });
  }

  logger.info(`Commissioni salvate - Competizione: ${competitionId}, Totale: ${panels.length}`);
  return getPanelsByCompetition(req, res);
};

// Imposta (o toglie, con judgingPanelId null) la commissione delle categorie indicate
const assignCategories = async (req, res) => {
  const { competitionId } = req.params;
  const { assignments } = req.body;

  const isValid =
    Array.isArray(assignments) &&
    assignments.length > 0 &&
    assignments.every((a) => Number.isInteger(a?.categoryId) && (a.judgingPanelId === null || Number.isInteger(a.judgingPanelId)));
  if (!isValid) {
    return res.status(400).json({ error: 'Elenco delle categorie non valido' });
  }

  const transaction = await sequelize.transaction();
  const fail = async (status, message) => {
    await transaction.rollback();
    logger.warn(`Assegnazione commissioni rifiutata (competizione ${competitionId}): ${message}`);
    return res.status(status).json({ error: message });
  };

  try {
    // Stesso lock del salvataggio: una commissione non può essere eliminata mentre la si assegna
    const competition = await Competizione.findByPk(competitionId, { transaction, lock: transaction.LOCK.UPDATE });
    if (!competition) return await fail(404, 'Competizione non trovata');

    const categories = await Categoria.findAll({
      where: { competizioneId: competitionId, id: assignments.map((a) => a.categoryId) },
      include: [{ model: ConfigTipoCategoria, as: 'tipoCategoria', attributes: ['id', 'tipoCompetizioneId'] }],
      transaction,
    });
    const categoriesById = new Map(categories.map((category) => [category.id, category]));
    const panels = await JudgingPanel.findAll({ where: { competitionId }, transaction });
    const panelsById = new Map(panels.map((panel) => [panel.id, panel]));

    for (const { categoryId, judgingPanelId } of assignments) {
      const category = categoriesById.get(categoryId);
      if (!category) return await fail(409, 'Una o più categorie non esistono più: ricarica la pagina e riprova');
      if (judgingPanelId !== null) {
        const panel = panelsById.get(judgingPanelId);
        if (!panel) return await fail(409, 'La commissione selezionata non esiste più: ricarica la pagina e riprova');
        if (panel.competitionTypeId !== category.tipoCategoria?.tipoCompetizioneId) {
          return await fail(400, `La commissione ${panel.number} non è della stessa specialità della categoria ${category.nome}`);
        }
      }
      await Categoria.update({ judgingPanelId }, { where: { id: categoryId }, transaction });
    }

    await transaction.commit();
  } catch (error) {
    await transaction.rollback();
    logger.error(`Errore nell'assegnazione delle commissioni (competizione ${competitionId}): ${error.message}`, { stack: error.stack });
    return res.status(500).json({ error: "Errore nell'assegnazione delle commissioni", details: error.message });
  }

  logger.info(`Commissioni assegnate - Competizione: ${competitionId}, Categorie: ${assignments.length}`);
  return res.json({ message: 'Commissioni assegnate con successo' });
};

module.exports = {
  requireCompetitionManager,
  getPanelsByCompetition,
  savePanels,
  assignCategories,
};
