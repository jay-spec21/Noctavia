const express = require('express');
const router = express.Router();
const controller = require('../controllers/directorController');
const verifyToken = require('../middleware/verifyToken');
const { prepareOwnedBody, requireOwnedRecord } = require('../middleware/recordAccess');

router.get('/', controller.getAllDirectors);
router.get('/:id', controller.getDirectorById);
router.post('/bulk', verifyToken, prepareOwnedBody, controller.createBulkDirectors);
router.post('/', verifyToken, prepareOwnedBody, controller.createDirector);
router.put(
    '/:id',
    verifyToken,
    requireOwnedRecord('directors'),
    prepareOwnedBody,
    controller.updateDirector
);
router.patch(
    '/:id',
    verifyToken,
    requireOwnedRecord('directors'),
    prepareOwnedBody,
    controller.patchDirector
);
router.delete('/:id', verifyToken, requireOwnedRecord('directors'), controller.deleteDirector);

module.exports = router;
