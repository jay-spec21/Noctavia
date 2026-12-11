require("dotenv").config();
const express = require("express");
const cors = require("cors");
const { db } = require("./configuration/firebaseConfig");

const app = express();
const PORT = Number(process.env.PORT || 3000);
app.use(cors({ origin: process.env.CLIENT_ORIGIN ? process.env.CLIENT_ORIGIN.split(",") : true }));
app.use(express.json({ limit: "1mb" }));

app.get("/", (_req, res) => res.json({ message: "BOMIEL REST API is running", status: "Online" }));
app.get("/health", async (_req, res) => {
    try {
        await db.listCollections();
        return res.json({ status: "ok", database: "connected" });
    } catch (error) {
        return res
            .status(503)
            .json({ status: "error", database: "unavailable", message: error.message });
    }
});

app.use("/api/auth", require("./routes/authroutes"));
app.use("/api/movies", require("./routes/movieRoutes"));
app.use("/api/genres", require("./routes/genreRoutes"));
app.use("/api/directors", require("./routes/directorRoutes"));
app.use("/api/actors", require("./routes/actorRoutes"));
app.use("/api/movieActors", require("./routes/movieActorRoutes"));
app.use("/api/reviews", require("./routes/reviewRoutes"));

app.use((err, _req, res, _next) => {
    console.error(err);
    return res.status(500).json({ message: "Internal server error" });
});

app.listen(PORT, () => console.log(`BOMIEL REST API running at http://localhost:${PORT}`));
