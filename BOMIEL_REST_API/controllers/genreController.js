// Firestore database connection (initialized once in firebaseConfig.js)
const {
    db,
    createRecordWithGeneratedId,
    createManyRecordsWithGeneratedIds,
    deleteRecordAndReleaseId
} = require('../configuration/firebaseConfig');

const COLLECTION = 'genres';
const ALLOWED_FIELDS = ["genreName", "description", "userId"];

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
        const missingFields = ALLOWED_FIELDS.filter((field) => body[field] === undefined);
        if (missingFields.length > 0) {
            return `Please provide all required genre information. Missing: ${missingFields.join(', ')}`;
        }
    }

    return null;
};

// POST - CREATE MULTIPLE GENRES IN ONE ATOMIC REQUEST
const createBulkGenres = async (req, res) => {
    try {
        if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
            return res
                .status(400)
                .json({ message: 'Request body must be a JSON object containing a genres array' });
        }
        if (!Array.isArray(req.body.records) || req.body.records.length === 0) {
            return res.status(400).json({ message: 'Please provide a non-empty records array' });
        }
        if (req.body.records.length > 450) {
            return res
                .status(400)
                .json({ message: 'A maximum of 450 records can be uploaded per request' });
        }
        const errors = [];
        req.body.records.forEach((record, index) => {
            const error = validateBody(record, true);
            if (error) errors.push({ index, message: error });
        });
        if (errors.length) {
            return res
                .status(400)
                .json({
                    message: 'One or more records have invalid data. No records were created.',
                    errors
                });
        }
        const records = req.body.records.map((record) =>
            Object.fromEntries(ALLOWED_FIELDS.map((field) => [field, record[field]]))
        );
        const created = await createManyRecordsWithGeneratedIds({
            collection: COLLECTION,
            prefix: 'G',
            idField: 'genreId',
            records
        });
        const responseRecords = created.map((item) => ({
            ...item.record,
            id: item.id,
            genreId: item.id
        }));
        return res
            .status(201)
            .json({
                message: `${responseRecords.length} genres created successfully`,
                count: responseRecords.length,
                genres: responseRecords
            });
    } catch (error) {
        return res
            .status(500)
            .json({
                message:
                    'Bulk genre upload failed. No records were committed if the transaction failed.',
                error: error.message
            });
    }
};

// GET ALL GENRES
const getAllGenres = async (req, res) => {
    try {
        const snapshot = await db.collection(COLLECTION).get();
        const records = snapshot.docs.map((doc) => ({
            ...doc.data(),
            id: doc.id,
            genreId: doc.id
        }));

        return res.status(200).json(records);
    } catch (error) {
        return res.status(500).json({
            message: 'Error retrieving genres',
            error: error.message
        });
    }
};

// GET A SPECIFIC GENRE
const getGenreById = async (req, res) => {
    try {
        const record = await db.collection(COLLECTION).doc(req.params.id).get();

        if (!record.exists) {
            return res.status(404).json({ message: 'Genre not found' });
        }

        return res.status(200).json({
            ...record.data(),
            id: record.id,
            genreId: record.id
        });
    } catch (error) {
        return res.status(500).json({
            message: 'Error retrieving genre',
            error: error.message
        });
    }
};

// POST - CREATE A NEW GENRE
const createGenre = async (req, res) => {
    try {
        const validationError = validateBody(req.body, true);
        if (validationError) {
            return res.status(400).json({ message: validationError });
        }

        const newRecord = Object.fromEntries(
            ALLOWED_FIELDS.map((field) => [field, req.body[field]])
        );
        const created = await createRecordWithGeneratedId({
            collection: COLLECTION,
            prefix: 'G',
            idField: 'genreId',
            record: newRecord
        });

        return res.status(201).json({
            message: 'Genre created successfully',
            genre: { ...created.record, id: created.id, genreId: created.id }
        });
    } catch (error) {
        return res.status(500).json({
            message: 'Error creating genre',
            error: error.message
        });
    }
};

// PUT - REPLACE THE COMPLETE GENRE RECORD
const updateGenre = async (req, res) => {
    try {
        const validationError = validateBody(req.body, true);
        if (validationError) {
            return res.status(400).json({ message: validationError });
        }

        const docRef = db.collection(COLLECTION).doc(req.params.id);
        const existingRecord = await docRef.get();

        if (!existingRecord.exists) {
            return res.status(404).json({ message: 'Genre not found' });
        }

        const replacement = Object.fromEntries(
            ALLOWED_FIELDS.map((field) => [field, req.body[field]])
        );
        replacement.genreId = docRef.id;
        await docRef.set(replacement);

        return res.status(200).json({
            message: 'Genre replaced successfully',
            genre: { ...replacement, id: docRef.id }
        });
    } catch (error) {
        return res.status(500).json({
            message: 'Error replacing genre',
            error: error.message
        });
    }
};

// PATCH - UPDATE ONLY THE FIELDS PROVIDED
const patchGenre = async (req, res) => {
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
            return res.status(404).json({ message: 'Genre not found' });
        }

        await docRef.update({ ...updates, genreId: docRef.id });
        const updatedRecord = await docRef.get();

        return res.status(200).json({
            message: 'Genre updated successfully',
            genre: { ...updatedRecord.data(), id: updatedRecord.id, genreId: updatedRecord.id }
        });
    } catch (error) {
        return res.status(500).json({
            message: 'Error updating genre',
            error: error.message
        });
    }
};

// DELETE - REMOVE A GENRE
const deleteGenre = async (req, res) => {
    try {
        const deletedRecord = await deleteRecordAndReleaseId({
            collection: COLLECTION,
            prefix: 'G',
            idField: 'genreId',
            id: req.params.id
        });

        if (!deletedRecord) {
            return res.status(404).json({ message: 'Genre not found' });
        }

        return res.status(200).json({
            message: 'Genre deleted successfully',
            genre: deletedRecord
        });
    } catch (error) {
        return res.status(500).json({
            message: 'Error deleting genre',
            error: error.message
        });
    }
};

module.exports = {
    createBulkGenres,
    getAllGenres,
    getGenreById,
    createGenre,
    updateGenre,
    patchGenre,
    deleteGenre
};
