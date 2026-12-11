const express = require('express');
const router = express.Router();
const controller = require('../controllers/genreController');
const verifyToken = require('../middleware/verifyToken');
const { prepareOwnedBody, requireOwnedRecord } = require('../middleware/recordAccess');

router.get('/', controller.getAllGenres);
router.get('/:id', controller.getGenreById);
router.post('/bulk', verifyToken, prepareOwnedBody, controller.createBulkGenres);
router.post('/', verifyToken, prepareOwnedBody, controller.createGenre);
router.put(
    '/:id',
    verifyToken,
    requireOwnedRecord('genres'),
    prepareOwnedBody,
    controller.updateGenre
);
router.patch(
    '/:id',
    verifyToken,
    requireOwnedRecord('genres'),
    prepareOwnedBody,
    controller.patchGenre
);
router.delete('/:id', verifyToken, requireOwnedRecord('genres'), controller.deleteGenre);

module.exports = router;
