import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth, signInWithEmailAndPassword, signOut, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { getFirestore, collection, query, where, orderBy, onSnapshot } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { getFunctions, httpsCallable } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-functions.js";
import { firebaseConfig } from "./firebase-config.js";

const app = initializeApp(firebaseConfig);
const auth = getAuth(app), db = getFirestore(app), functions = getFunctions(app);
const claimRole = httpsCallable(functions, "claimAdminRole");
const reviewPayment = httpsCallable(functions, "reviewPayment");
const role = document.body.dataset.role;
const product = role === "one" ? "king" : "queen";
const login = document.querySelector("#loginForm");
const dashboard = document.querySelector("#dashboard");
const message = document.querySelector("#message");
const requests = document.querySelector("#requests");
let unsubscribe = null;

function showMessage(text, bad=false) {
  message.textContent = text;
  message.style.color = bad ? "#ff9d9d" : "#b7ff7c";
}
function renderRequest(id, data) {
  const card = document.createElement("article");
  card.className = "request";
  const heading = document.createElement("h3");
  heading.textContent = (data.product || product).toUpperCase() + " • " + (data.status || "pending").toUpperCase();
  const details = document.createElement("p");
  details.textContent = "Email: " + (data.email || "—") + " | Name: " + (data.payerName || "—") +
    " | Ref: " + (data.transactionReference || "—") + " | WhatsApp: " + (data.whatsapp || "—") +
    " | Amount: ₦" + (data.amount ?? 3000);
  card.append(heading, details);
  if (data.status === "pending") {
    for (const decision of ["approved", "rejected"]) {
      const button = document.createElement("button");
      button.textContent = decision === "approved" ? "Approve payment" : "Reject payment";
      button.className = decision === "approved" ? "approve" : "reject";
      button.onclick = async () => {
        button.disabled = true;
        try {
          await reviewPayment({ requestId: id, decision });
          showMessage("Request " + decision + " successfully.");
        } catch (e) { showMessage(e.message || "Review failed.", true); button.disabled = false; }
      };
      card.append(button);
    }
  }
  return card;
}
function startDashboard(user) {
  login.hidden = true; dashboard.hidden = false;
  document.querySelector("#adminEmail").textContent = user.email || "Admin account";
  if (unsubscribe) unsubscribe();
  const q = query(collection(db, "paymentRequests"), where("product", "==", product), orderBy("submittedAt", "desc"));
  unsubscribe = onSnapshot(q, snap => {
    requests.replaceChildren();
    if (snap.empty) requests.textContent = "No payment requests yet.";
    snap.forEach(doc => requests.append(renderRequest(doc.id, doc.data())));
  }, err => showMessage(err.message, true));
}
login.addEventListener("submit", async e => {
  e.preventDefault();
  const email = document.querySelector("#email").value.trim();
  const password = document.querySelector("#password").value;
  const key = document.querySelector("#adminKey").value;
  try {
    const credential = await signInWithEmailAndPassword(auth, email, password);
    const result = await claimRole({ adminKey: key });
    showMessage("Secure admin role enabled: " + result.data.role + ". Refreshing sign-in token…");
    await credential.user.getIdToken(true);
    startDashboard(credential.user);
  } catch (err) {
    showMessage(err.message || "Login failed.", true);
  }
});
document.querySelector("#logout").addEventListener("click", async () => {
  if (unsubscribe) unsubscribe();
  await signOut(auth); dashboard.hidden = true; login.hidden = false; showMessage("Signed out.");
});
onAuthStateChanged(auth, async user => {
  if (!user) return;
  try {
    const token = await user.getIdTokenResult(true);
    if (token.claims.adminRole === role) startDashboard(user);
    else { login.hidden = false; dashboard.hidden = true; }
  } catch { login.hidden = false; }
});