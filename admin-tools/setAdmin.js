// admin-tools/setAdmin.js
const admin = require("firebase-admin");
const serviceAccount = require("./serviceAccountKey.json"); // same folder

admin.initializeApp({ credential: admin.credential.cert(serviceAccount) });

(async () => {
  const email = "junior@manager.com"; // your MANAGER login (must exist in Firebase Auth)
  try {
    const user = await admin.auth().getUserByEmail(email);
    await admin.auth().setCustomUserClaims(user.uid, { admin: true });
    console.log("✅ admin=true set for", email);
  } catch (err) {
    console.error("❌ Failed:", err.message);
  }
})();
