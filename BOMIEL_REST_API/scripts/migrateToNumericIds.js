// One-time migration to zero-padded IDs: 1 -> 001, 10 -> 010, M001 -> lowest free number (e.g. 011).
// Updates the ID field and every reference (genreId, directorId, movieId, actorId).
// Run a preview first:   node scripts/migrateToNumericIds.js
// Apply the changes:     node scripts/migrateToNumericIds.js --apply
const { db } = require("../configuration/firebaseConfig");
const APPLY = process.argv.includes("--apply");

const COLLECTIONS = {
    genres: "genreId",
    directors: "directorId",
    actors: "actorId",
    movies: "movieId",
    movieActors: "movieActorId",
    reviews: "reviewId",
};
// collection -> { field: target collection }
const REFS = {
    movies: { genreId: "genres", directorId: "directors" },
    movieActors: { movieId: "movies", actorId: "actors" },
    reviews: { movieId: "movies" },
};
const isPadded = (id) => /^\d{3,}$/.test(id);
const isDigits = (id) => /^\d+$/.test(id);
const pad = (n) => String(n).padStart(3, "0");

(async () => {
    const data = {},
        map = {};
    for (const name of Object.keys(COLLECTIONS)) {
        const snap = await db.collection(name).get();
        data[name] = snap.docs.map((d) => ({ id: d.id, data: d.data() }));
        const used = new Set(snap.docs.map((d) => d.id).filter(isPadded));
        map[name] = {};
        let n = 1;
        data[name]
            .filter((d) => !isPadded(d.id))
            // Number-only IDs first, so 1 -> 001, 10 -> 010 keep their number.
            .sort(
                (a, b) =>
                    isDigits(b.id) - isDigits(a.id) ||
                    a.id.localeCompare(b.id, undefined, { numeric: true })
            )
            .forEach((d) => {
                let id = isDigits(d.id) ? pad(Number(d.id)) : null;
                if (!id || used.has(id)) {
                    while (used.has(pad(n))) n++;
                    id = pad(n);
                }
                map[name][d.id] = id;
                used.add(id);
            });
    }
    const remap = (target, value) =>
        Array.isArray(value)
            ? value.map((v) => map[target][v] ?? v)
            : (map[target][value] ?? value);

    let writes = [];
    for (const [name, idField] of Object.entries(COLLECTIONS)) {
        for (const d of data[name]) {
            const newId = map[name][d.id] ?? d.id;
            const out = { ...d.data, [idField]: newId };
            for (const [field, target] of Object.entries(REFS[name] || {})) {
                if (out[field] !== undefined) out[field] = remap(target, out[field]);
            }
            const changed = newId !== d.id || JSON.stringify(out) !== JSON.stringify(d.data);
            if (changed) writes.push({ name, oldId: d.id, newId, out });
        }
    }
    writes.forEach((w) => console.log(`${w.name}: ${w.oldId} -> ${w.newId}`));
    console.log(
        `${writes.length} document(s) ${APPLY ? "will be written" : "would change (preview only)"}.`
    );
    if (!APPLY) return;

    for (let i = 0; i < writes.length; i += 200) {
        const batch = db.batch();
        writes.slice(i, i + 200).forEach((w) => {
            batch.set(db.collection(w.name).doc(w.newId), w.out);
            if (w.newId !== w.oldId) batch.delete(db.collection(w.name).doc(w.oldId));
        });
        await batch.commit();
    }
    console.log("Done.");
})().catch((e) => {
    console.error(e);
    process.exit(1);
});
