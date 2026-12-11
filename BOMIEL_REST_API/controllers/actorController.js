// Firestore database connection (initialized once in firebaseConfig.js)
const {
    db,
    createRecordWithGeneratedId,
    createManyRecordsWithGeneratedIds,
    deleteRecordAndReleaseId
} = require('../configuration/firebaseConfig');

const COLLECTION = 'actors';
const ALLOWED_FIELDS = ["firstName", "lastName", "nationality", "birthyear", "userId"];

// Validate request bodies and prevent document IDs or unknown properties
// from being written as collection data.
const validateBody = (body, requireAllFields = false) => {
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
        return 'Request body must be a JSON object';
    }

    const keys = Object.keys(body);
    if (keys.length === 0) {
        return 'Request body cannot be empty';
    }

    const unknownFields = keys.filter((key) => !ALLOWED_FIELDS.includes(key));
    if (unknownFields.length > 0) {
        return `Unknown field(s): ${unknownFields.join(', ')}`;
    }

    if (requireAllFields) {
    const requiredFields = [
        "firstName",
        "lastName",
        "nationality",
        "birthyear"
    ];

    const missingFields = requiredFields.filter(
        (field) => body[field] === undefined
    );
        if (missingFields.length > 0) {
            return `Please provide all required actor information. Missing: ${missingFields.join(', ')}`;
        }
    }

    return null;
};

// POST - CREATE MULTIPLE ACTORS IN ONE ATOMIC REQUEST


// POST - CREATE MULTIPLE ACTORS IN ONE ATOMIC REQUEST
const createBulkActors = async (req, res) => {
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
                message: 'One or more records have invalid data. No actors were created.',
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
            prefix: 'A',
            idField: 'actorId',
            records
        });

        const responseRecords = created.map((item) => ({
            ...item.record,
            id: item.id,
            actorId: item.id
        }));

        return res.status(201).json({
            message: `${responseRecords.length} actors created successfully`,
            count: responseRecords.length,
            records: responseRecords
        });

    } catch (error) {
        return res.status(500).json({
            message: 'Bulk actor upload failed',
            error: error.message
        });
    }
};



// GET ALL ACTORS
const getAllActors = async (req, res) => {
    try {
        const snapshot = await db.collection(COLLECTION).get();
        const records = snapshot.docs.map((doc) => ({
            ...doc.data(),
            id: doc.id,
            actorId: doc.id
        }));

        return res.status(200).json(records);
    } catch (error) {
        return res.status(500).json({
            message: 'Error retrieving actors',
            error: error.message
        });
    }
};

// GET A SPECIFIC ACTOR
const getActorById = async (req, res) => {
    try {
        const record = await db.collection(COLLECTION).doc(req.params.id).get();

        if (!record.exists) {
            return res.status(404).json({ message: 'Actor not found' });
        }

        return res.status(200).json({
            ...record.data(),
            id: record.id,
            actorId: record.id
        });
    } catch (error) {
        return res.status(500).json({
            message: 'Error retrieving actor',
            error: error.message
        });
    }
};

// POST - CREATE A NEW ACTOR

// POST - CREATE A NEW ACTOR
const createActor = async (req, res) => {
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
            prefix: 'A',
            idField: 'actorId',
            record: newRecord
        });

        return res.status(201).json({
            message: 'Actor created successfully',
            actor: {
                ...created.record,
                id: created.id,
                actorId: created.id
            }
        });

    } catch (error) {
        return res.status(500).json({
            message: 'Error creating actor',
            error: error.message
        });
    }
};


// PUT - REPLACE THE COMPLETE ACTOR RECORD
const updateActor = async (req, res) => {
    try {
        const validationError = validateBody(req.body, true);
        if (validationError) {
            return res.status(400).json({ message: validationError });
        }

        const docRef = db.collection(COLLECTION).doc(req.params.id);
        const existingRecord = await docRef.get();

        if (!existingRecord.exists) {
            return res.status(404).json({ message: 'Actor not found' });
        }

        const replacement = Object.fromEntries(
            ALLOWED_FIELDS.map((field) => [field, req.body[field]])
        );
        replacement.actorId = docRef.id;
        await docRef.set(replacement);

        return res.status(200).json({
            message: 'Actor replaced successfully',
            actor: { ...replacement, id: docRef.id }
        });
    } catch (error) {
        return res.status(500).json({
            message: 'Error replacing actor',
            error: error.message
        });
    }
};

// PATCH - UPDATE ONLY THE FIELDS PROVIDED
const patchActor = async (req, res) => {
    try {
        const validationError = validateBody(req.body, false);
        if (validationError) {
            return res.status(400).json({ message: validationError });
        }

        const updates = Object.fromEntries(
            Object.entries(req.body).filter(([field]) => ALLOWED_FIELDS.includes(field))
        );
        const docRef = db.collection(COLLECTION).doc(req.params.id);
        const existingRecord = await docRef.get();

        if (!existingRecord.exists) {
            return res.status(404).json({ message: 'Actor not found' });
        }

        await docRef.update({ ...updates, actorId: docRef.id });
        const updatedRecord = await docRef.get();

        return res.status(200).json({
            message: 'Actor updated successfully',
            actor: { ...updatedRecord.data(), id: updatedRecord.id, actorId: updatedRecord.id }
        });
    } catch (error) {
        return res.status(500).json({
            message: 'Error updating actor',
            error: error.message
        });
    }
};

// DELETE - REMOVE A ACTOR
const deleteActor = async (req, res) => {
    try {
        const deletedRecord = await deleteRecordAndReleaseId({
            collection: COLLECTION,
            prefix: 'A',
            idField: 'actorId',
            id: req.params.id
        });

        if (!deletedRecord) {
            return res.status(404).json({ message: 'Actor not found' });
        }

        return res.status(200).json({
            message: 'Actor deleted successfully',
            actor: deletedRecord
        });
    } catch (error) {
        return res.status(500).json({
            message: 'Error deleting actor',
            error: error.message
        });
    }
};

module.exports = {
    createBulkActors,
    getAllActors,
    getActorById,
    createActor,
    updateActor,
    patchActor,
    deleteActor
};
