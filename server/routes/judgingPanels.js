const express = require('express');
const router = express.Router();
const judgingPanelController = require('../controllers/judgingPanelController');

// GET /api/judging-panels/competition/:competitionId - Commissioni di una competizione (tutte le specialità)
router.get('/competition/:competitionId', judgingPanelController.requireCompetitionManager, judgingPanelController.getPanelsByCompetition);

// PUT /api/judging-panels/competition/:competitionId - Sovrascrive le commissioni di una competizione
router.put('/competition/:competitionId', judgingPanelController.requireCompetitionManager, judgingPanelController.savePanels);

module.exports = router;
