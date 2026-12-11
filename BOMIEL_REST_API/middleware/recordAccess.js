const { db } = require("../configuration/firebaseConfig");

function prepareOwnedBody(req, res, next) {
    const uid = req.user.uid;
    if (req.body && typeof req.body === "object" && !Array.isArray(req.body)) {
        if (req.body.userId && req.body.userId !== uid)
            return res.status(403).json({ message: "userId must match the signed-in user" });
        req.body.userId = uid;
        if (Array.isArray(req.body.records)) {
            req.body.records = req.body.records.map((record) => ({ ...record, userId: uid }));
        }

        if (Array.isArray(req.body.movies)) {
            req.body.movies = req.body.movies.map((record) => ({ ...record, userId: uid }));
        }

        if (Array.isArray(req.body.actors)) {
            req.body.actors = req.body.actors.map((record) => ({ ...record, userId: uid }));
        }
    }
    return next();
}

function requireOwnedRecord(collection) {
    return async (req, res, next) => {
        try {
            const ref = db.collection(collection).doc(req.params.id);
            const snap = await ref.get();
            if (!snap.exists) return res.status(404).json({ message: "Record not found" });
            const data = snap.data();
            // Records made on the website store ownerId; records made through the API store userId.
            const owner = data.userId || data.ownerId;
            if (owner !== req.user.uid)
                return res
                    .status(403)
                    .json({ message: "You can only modify or delete your own records." });
            return next();
        } catch (error) {
            return next(error);
        }
    };
}

module.exports = { prepareOwnedBody, requireOwnedRecord };
