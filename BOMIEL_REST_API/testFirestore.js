const { db } = require("./configuration/firebaseConfig");

async function testConnection() {
    try {
        const collections = await db.listCollections();

        console.log("Successfully connected to Firestore!");
        console.log("Collections found:");

        collections.forEach((collection) => {
            console.log(`- ${collection.id}`);
        });
    } catch (error) {
        console.error("Firestore connection failed:");
        console.error(error);
    }
}

testConnection();
