const { auth } = require("../configuration/firebaseConfig");

async function verifyToken(req, res, next) {
    try {
        const header = req.headers.authorization || "";
        const token = header.startsWith("Bearer ") ? header.slice(7).trim() : "";
        if (!token)
            return res
                .status(401)
                .json({
                    message:
                        "Authentication required. Use Authorization: Bearer <Firebase ID token>."
                });
        req.user = await auth.verifyIdToken(token);
        return next();
    } catch (_error) {
        return res.status(401).json({ message: "Invalid or expired Firebase ID token." });
    }
}
module.exports = verifyToken;
