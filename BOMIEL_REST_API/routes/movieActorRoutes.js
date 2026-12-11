const express = require('express');
const router = express.Router();
const controller = require('../controllers/movieActorController');
const verifyToken = require('../middleware/verifyToken');
const { prepareOwnedBody, requireOwnedRecord } = require('../middleware/recordAccess');

router.get('/', controller.getAllMovieActors);
router.get('/:id', controller.getMovieActorById);
router.post('/bulk', verifyToken, prepareOwnedBody, controller.createBulkMovieActors);
router.post('/', verifyToken, prepareOwnedBody, controller.createMovieActor);
router.put(
    '/:id',
    verifyToken,
    requireOwnedRecord('movieActors'),
    prepareOwnedBody,
    controller.updateMovieActor
);
router.patch(
    '/:id',
    verifyToken,
    requireOwnedRecord('movieActors'),
    prepareOwnedBody,
    controller.patchMovieActor
);
router.delete('/:id', verifyToken, requireOwnedRecord('movieActors'), controller.deleteMovieActor);

module.exports = router;
