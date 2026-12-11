const express = require('express');
const router = express.Router();
const controller = require('../controllers/movieController');
const verifyToken = require('../middleware/verifyToken');
const { prepareOwnedBody, requireOwnedRecord } = require('../middleware/recordAccess');

// Every movie endpoint requires a valid Firebase login.
router.use(verifyToken);

// Any signed-in account can view only its own movie records.
router.get('/', controller.getAllMovies);
router.get('/:id', controller.getMovieById);

// Every authenticated account owns the movies it creates.
// Writes are allowed only for records belonging to the signed-in Firebase UID.
router.post('/bulk', prepareOwnedBody, controller.createBulkMovies);
router.post('/', prepareOwnedBody, controller.createMovie);
router.put('/:id', requireOwnedRecord('movies'), prepareOwnedBody, controller.updateMovie);
router.patch('/:id', requireOwnedRecord('movies'), prepareOwnedBody, controller.patchMovie);
router.delete('/:id', requireOwnedRecord('movies'), controller.deleteMovie);

module.exports = router;
