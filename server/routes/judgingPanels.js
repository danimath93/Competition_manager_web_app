const express = require('express');
const router = express.Router();
const judgingPanelController = require('../controllers/judgingPanelController');

// GET /api/judging-panels/competition/:competitionId - Commissioni di una competizione (tutte le specialità)
router.get('/competition/:competitionId', judgingPanelController.requireCompetitionManager, judgingPanelController.getPanelsByCompetition);

// PUT /api/judging-panels/competition/:competitionId - Sovrascrive le commissioni di una competizione
router.put('/competition/:competitionId', judgingPanelController.requireCompetitionManager, judgingPanelController.savePanels);

// PUT /api/judging-panels/competition/:competitionId/categories - Imposta la commissione delle categorie indicate
router.put('/competition/:competitionId/categories', judgingPanelController.requireCompetitionManager, judgingPanelController.assignCategories);

module.exports = router;
