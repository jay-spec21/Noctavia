const express = require('express');
const router = express.Router();
const controller = require('../controllers/reviewController');
const verifyToken = require('../middleware/verifyToken');
const { prepareOwnedBody, requireOwnedRecord } = require('../middleware/recordAccess');

router.get('/', controller.getAllReviews);
router.get('/:id', controller.getReviewById);
router.post('/bulk', verifyToken, prepareOwnedBody, controller.createBulkReviews);
router.post('/', verifyToken, prepareOwnedBody, controller.createReview);
router.put(
    '/:id',
    verifyToken,
    requireOwnedRecord('reviews'),
    prepareOwnedBody,
    controller.updateReview
);
router.patch(
    '/:id',
    verifyToken,
    requireOwnedRecord('reviews'),
    prepareOwnedBody,
    controller.patchReview
);
router.delete('/:id', verifyToken, requireOwnedRecord('reviews'), controller.deleteReview);

module.exports = router;
