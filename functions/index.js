const { onCall, HttpsError } = require("firebase-functions/v2/https");
const { defineSecret } = require("firebase-functions/params");
const { initializeApp } = require("firebase-admin/app");
const { getAuth } = require("firebase-admin/auth");
const { getFirestore, FieldValue } = require("firebase-admin/firestore");

initializeApp();
const db = getFirestore();
const ADMIN_ONE_KEY = defineSecret("ADMIN_ONE_KEY");
const ADMIN_TWO_KEY = defineSecret("ADMIN_TWO_KEY");

exports.claimAdminRole = onCall({ secrets: [ADMIN_ONE_KEY, ADMIN_TWO_KEY] }, async (req) => {
  if (!req.auth) throw new HttpsError("unauthenticated", "Sign in with your Firebase email and password first.");
  const supplied = String(req.data?.adminKey || "");
  let role;
  if (supplied && supplied === ADMIN_ONE_KEY.value()) role = "one";
  else if (supplied && supplied === ADMIN_TWO_KEY.value()) role = "two";
  else throw new HttpsError("permission-denied", "Invalid admin key.");

  const user = await getAuth().getUser(req.auth.uid);
  if (!user.email) throw new HttpsError("failed-precondition", "This admin account must have a verified email.");
  await getAuth().setCustomUserClaims(req.auth.uid, { ...(user.customClaims || {}), adminRole: role });
  return { role };
});

exports.reviewPayment = onCall(async (req) => {
  if (!req.auth) throw new HttpsError("unauthenticated", "Admin sign-in required.");
  const role = req.auth.token.adminRole;
  if (!["one", "two"].includes(role)) throw new HttpsError("permission-denied", "Admin role required.");
  const requestId = String(req.data?.requestId || "");
  const decision = String(req.data?.decision || "");
  if (!requestId || !["approved", "rejected"].includes(decision))
    throw new HttpsError("invalid-argument", "Provide a request ID and approved/rejected decision.");

  const ref = db.collection("paymentRequests").doc(requestId);
  await db.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists) throw new HttpsError("not-found", "Payment request not found.");
    const payment = snap.data();
    const allowedProduct = role === "one" ? "king" : "queen";
    if (payment.product !== allowedProduct)
      throw new HttpsError("permission-denied", "This admin cannot review this bot's payments.");
    if (payment.status !== "pending")
      throw new HttpsError("failed-precondition", "This request has already been reviewed.");

    tx.update(ref, { status: decision, reviewedAt: FieldValue.serverTimestamp(), reviewedBy: req.auth.uid });
    if (decision === "approved") {
      const accessRef = db.collection("premiumAccess").doc(payment.uid);
      tx.set(accessRef, {
        uid: payment.uid,
        email: payment.email || null,
        [payment.product]: true,
        [payment.product + "ApprovedAt"]: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp()
      }, { merge: true });
    }
  });
  return { success: true, decision };
});