const { initializeApp, getApps, applicationDefault, cert } = require("firebase-admin/app");
const { getFirestore } = require("firebase-admin/firestore");
const { getAuth } = require("firebase-admin/auth");
const path = require("node:path");
const fs = require("node:fs");

const configuredPath = process.env.GOOGLE_APPLICATION_CREDENTIALS
    ? path.resolve(process.env.GOOGLE_APPLICATION_CREDENTIALS)
    : path.join(__dirname, "..", "credentials", "serviceAccountKey.json");

let credential;
if (fs.existsSync(configuredPath)) {
    credential = cert(require(configuredPath));
} else {
    // Supports Google-hosted environments or locally configured gcloud ADC.
    credential = applicationDefault();
}

const app = getApps().length ? getApps()[0] : initializeApp({ credential });
const db = getFirestore(app);
const auth = getAuth(app);

// ---- Sequential IDs: zero-padded numbers 001, 002, 003, ... (prefix is ignored) ----
// Padding keeps Firestore's text ordering identical to numeric order (002 before 010).
const formatId = (_prefix, number) => String(number).padStart(3, "0");

// Creates all records in one transaction, using the lowest free numbers,
// so the ID of a deleted record is used again.
const normalizeDuplicateValue = (value) =>
    String(value ?? "").trim().replace(/\s+/g, " ").toLowerCase();

async function createManyRecordsWithGeneratedIds({
    collection,
    prefix,
    idField,
    records,
    uniqueBy = null
}) {
    const ref = db.collection(collection);
    // This lock name is shared with the React website's Firestore transaction.
    const lockRef = db.collection("_idLocks").doc(collection);

    return db.runTransaction(async (tx) => {
        await tx.get(lockRef);
        const snapshot = await tx.get(ref);
        const used = new Set(snapshot.docs.map((doc) => doc.id));

        // Movie title + release year must be unique across BOTH Postman and website writes.
        if (uniqueBy?.length) {
            const keyOf = (record) =>
                uniqueBy.map((field) => normalizeDuplicateValue(record[field])).join("::");
            const existingKeys = new Set(
                snapshot.docs.map((doc) => keyOf(doc.data()))
            );
            const incomingKeys = new Set();

            for (const record of records) {
                const key = keyOf(record);
                if (existingKeys.has(key) || incomingKeys.has(key)) {
                    const error = new Error(
                        "A movie with that title and release year already exists."
                    );
                    error.code = "DUPLICATE_RECORD";
                    throw error;
                }
                incomingKeys.add(key);
            }
        }

        let number = 1;
        const created = records.map((data) => {
            while (used.has(formatId(prefix, number))) number += 1;
            const id = formatId(prefix, number);
            used.add(id);
            return { id, record: { ...data, [idField]: id } };
        });

        created.forEach(({ id, record }) => tx.create(ref.doc(id), record));
        tx.set(lockRef, { updatedAt: new Date() });
        return created;
    });
}

async function createRecordWithGeneratedId({
    collection,
    prefix,
    idField,
    record,
    uniqueBy = null
}) {
    const [created] = await createManyRecordsWithGeneratedIds({
        collection,
        prefix,
        idField,
        records: [record],
        uniqueBy
    });
    return created;
}

// Deleting the document frees its number. Returns null if it does not exist.
async function deleteRecordAndReleaseId({ collection, idField, id }) {
    const docRef = db.collection(collection).doc(id);
    return db.runTransaction(async (tx) => {
        const snap = await tx.get(docRef);
        if (!snap.exists) return null;
        tx.delete(docRef);
        return { ...snap.data(), [idField]: id, id };
    });
}

const createMovieWithGeneratedId = (record) =>
    createRecordWithGeneratedId({
        collection: "movies",
        prefix: "M",
        idField: "movieId",
        record,
        uniqueBy: ["title", "releaseYear"]
    });

const deleteMovieAndReleaseId = (id) =>
    deleteRecordAndReleaseId({ collection: "movies", idField: "movieId", id });

module.exports = {
    db,
    auth,
    createRecordWithGeneratedId,
    createManyRecordsWithGeneratedIds,
    deleteRecordAndReleaseId,
    createMovieWithGeneratedId,
    deleteMovieAndReleaseId,
};
