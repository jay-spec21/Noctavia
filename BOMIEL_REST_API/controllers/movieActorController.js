
const {
    db,
    createRecordWithGeneratedId,
    createManyRecordsWithGeneratedIds,
    deleteRecordAndReleaseId
} = require('../configuration/firebaseConfig');

const COLLECTION = 'movieActors';

const ALLOWED_FIELDS = [
    "movieId",
    "actorId",
    "characterName",
    "userId"
];

// VALIDATE REQUEST BODY
const validateBody = (body, requireAllFields = false) => {
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
        return 'Request body must be a JSON object';
    }

    const keys = Object.keys(body);

    if (keys.length === 0) {
        return 'Request body cannot be empty';
    }

    const unknownFields = keys.filter(
        (key) => !ALLOWED_FIELDS.includes(key)
    );

    if (unknownFields.length > 0) {
        return `Unknown field(s): ${unknownFields.join(', ')}`;
    }

    if (requireAllFields) {
        const requiredFields = [
            "movieId",
            "actorId",
            "characterName"
        ];

        const missingFields = requiredFields.filter(
            (field) => body[field] === undefined
        );

        if (missingFields.length > 0) {
            return `Please provide all required movieActor information. Missing: ${missingFields.join(', ')}`;
        }
    }

    return null;
};

// POST - CREATE MULTIPLE MOVIEACTORS IN ONE ATOMIC REQUEST
const createBulkMovieActors = async (req, res) => {
    try {
        if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
            return res.status(400).json({
                message: 'Request body must be a JSON object containing a records array'
            });
        }

        if (!Array.isArray(req.body.records) || req.body.records.length === 0) {
            return res.status(400).json({
                message: 'Please provide a non-empty records array'
            });
        }

        if (req.body.records.length > 450) {
            return res.status(400).json({
                message: 'A maximum of 450 records can be uploaded per request'
            });
        }

        const errors = [];

        req.body.records.forEach((record, index) => {
            const error = validateBody(record, true);

            if (error) {
                errors.push({ index, message: error });
            }
        });

        if (errors.length > 0) {
            return res.status(400).json({
                message: 'One or more records have invalid data. No movieActors were created.',
                errors
            });
        }

        const records = req.body.records.map((record) =>
            Object.fromEntries(
                ALLOWED_FIELDS
                    .filter((field) => record[field] !== undefined)
                    .map((field) => [field, record[field]])
            )
        );

        const created = await createManyRecordsWithGeneratedIds({
            collection: COLLECTION,
            prefix: 'MA',
            idField: 'movieActorId',
            records
        });

        const responseRecords = created.map((item) => ({
            ...item.record,
            id: item.id,
            movieActorId: item.id
        }));

        return res.status(201).json({
            message: `${responseRecords.length} movieActors created successfully`,
            count: responseRecords.length,
            records: responseRecords
        });

    } catch (error) {
        return res.status(500).json({
            message: 'Bulk movieActor upload failed',
            error: error.message
        });
    }
};

// GET ALL MOVIEACTORS
const getAllMovieActors = async (req, res) => {
    try {
        const snapshot = await db.collection(COLLECTION).get();

        const records = snapshot.docs.map((doc) => ({
            ...doc.data(),
            id: doc.id,
            movieActorId: doc.id
        }));

        return res.status(200).json(records);

    } catch (error) {
        return res.status(500).json({
            message: 'Error retrieving movieActors',
            error: error.message
        });
    }
};

// GET A SPECIFIC MOVIEACTOR
const getMovieActorById = async (req, res) => {
    try {
        const record = await db.collection(COLLECTION).doc(req.params.id).get();

        if (!record.exists) {
            return res.status(404).json({
                message: 'MovieActor not found'
            });
        }

        return res.status(200).json({
            ...record.data(),
            id: record.id,
            movieActorId: record.id
        });

    } catch (error) {
        return res.status(500).json({
            message: 'Error retrieving movieActor',
            error: error.message
        });
    }
};

// POST - CREATE A NEW MOVIEACTOR
const createMovieActor = async (req, res) => {
    try {
        const validationError = validateBody(req.body, true);

        if (validationError) {
            return res.status(400).json({
                message: validationError
            });
        }

        const newRecord = Object.fromEntries(
            ALLOWED_FIELDS
                .filter((field) => req.body[field] !== undefined)
                .map((field) => [field, req.body[field]])
        );

        const created = await createRecordWithGeneratedId({
            collection: COLLECTION,
            prefix: 'MA',
            idField: 'movieActorId',
            record: newRecord
        });

        return res.status(201).json({
            message: 'MovieActor created successfully',
            movieActor: {
                ...created.record,
                id: created.id,
                movieActorId: created.id
            }
        });

    } catch (error) {
        return res.status(500).json({
            message: 'Error creating movieActor',
            error: error.message
        });
    }
};

// PUT - REPLACE THE COMPLETE MOVIEACTOR RECORD
const updateMovieActor = async (req, res) => {
    try {
        const validationError = validateBody(req.body, true);

        if (validationError) {
            return res.status(400).json({
                message: validationError
            });
        }

        const docRef = db.collection(COLLECTION).doc(req.params.id);
        const existingRecord = await docRef.get();

        if (!existingRecord.exists) {
            return res.status(404).json({
                message: 'MovieActor not found'
            });
        }

        const replacement = Object.fromEntries(
            ALLOWED_FIELDS
                .filter((field) => req.body[field] !== undefined)
                .map((field) => [field, req.body[field]])
        );

        replacement.movieActorId = docRef.id;

        await docRef.set(replacement);

        return res.status(200).json({
            message: 'MovieActor replaced successfully',
            movieActor: {
                ...replacement,
                id: docRef.id
            }
        });

    } catch (error) {
        return res.status(500).json({
            message: 'Error replacing movieActor',
            error: error.message
        });
    }
};

// PATCH - UPDATE ONLY THE FIELDS PROVIDED
const patchMovieActor = async (req, res) => {
    try {
        const validationError = validateBody(req.body, false);

        if (validationError) {
            return res.status(400).json({
                message: validationError
            });
        }

        const updates = Object.fromEntries(
            Object.entries(req.body).filter(
                ([field]) => ALLOWED_FIELDS.includes(field)
            )
        );

        const docRef = db.collection(COLLECTION).doc(req.params.id);
        const existingRecord = await docRef.get();

        if (!existingRecord.exists) {
            return res.status(404).json({
                message: 'MovieActor not found'
            });
        }

        await docRef.update({
            ...updates,
            movieActorId: docRef.id
        });

        const updatedRecord = await docRef.get();

        return res.status(200).json({
            message: 'MovieActor updated successfully',
            movieActor: {
                ...updatedRecord.data(),
                id: updatedRecord.id,
                movieActorId: updatedRecord.id
            }
        });

    } catch (error) {
        return res.status(500).json({
            message: 'Error updating movieActor',
            error: error.message
        });
    }
};

// DELETE - REMOVE A MOVIEACTOR
const deleteMovieActor = async (req, res) => {
    try {
        const deletedRecord = await deleteRecordAndReleaseId({
            collection: COLLECTION,
            prefix: 'MA',
            idField: 'movieActorId',
            id: req.params.id
        });

        if (!deletedRecord) {
            return res.status(404).json({
                message: 'MovieActor not found'
            });
        }

        return res.status(200).json({
            message: 'MovieActor deleted successfully',
            movieActor: deletedRecord
        });

    } catch (error) {
        return res.status(500).json({
            message: 'Error deleting movieActor',
            error: error.message
        });
    }
};

module.exports = {
    createBulkMovieActors,
    getAllMovieActors,
    getMovieActorById,
    createMovieActor,
    updateMovieActor,
    patchMovieActor,
    deleteMovieActor
};
