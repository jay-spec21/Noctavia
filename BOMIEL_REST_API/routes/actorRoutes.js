const express = require('express');
const router = express.Router();
const controller = require('../controllers/actorController');
const verifyToken = require('../middleware/verifyToken');
const { prepareOwnedBody, requireOwnedRecord } = require('../middleware/recordAccess');

router.get('/', controller.getAllActors);
router.get('/:id', controller.getActorById);
router.post('/bulk', verifyToken, prepareOwnedBody, controller.createBulkActors);
router.post('/', verifyToken, prepareOwnedBody, controller.createActor);
router.put(
    '/:id',
    verifyToken,
    requireOwnedRecord('actors'),
    prepareOwnedBody,
    controller.updateActor
);
router.patch(
    '/:id',
    verifyToken,
    requireOwnedRecord('actors'),
    prepareOwnedBody,
    controller.patchActor
);
router.delete('/:id', verifyToken, requireOwnedRecord('actors'), controller.deleteActor);

module.exports = router;
