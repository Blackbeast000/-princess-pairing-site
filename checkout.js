import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.0/firebase-app.js";
import { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/11.6.0/firebase-auth.js";
import { getFirestore, collection, addDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js";
import { firebaseConfig } from "./firebase-config.js";

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const product = document.body.dataset.product;
const details = product === "king"
  ? {account:"8121146193",holder:"Oluwaseyi",color:"#3698ff"}
  : {account:"9165386625",holder:"Aduke Abdulsalam",color:"#f15bff"};
const form = document.querySelector("#paymentForm");
const status = document.querySelector("#result");
const authMode = document.querySelector("#authMode");
const authBtn = document.querySelector("#authBtn");
const submitBtn = document.querySelector("#submitPayment");
const timer = document.querySelector("#timer");
let remaining = 33 * 60;
let expired = false;
const start = Date.now();
const tick = () => {
  remaining = Math.max(0, 33*60 - Math.floor((Date.now()-start)/1000));
  timer.textContent = remaining ? String(Math.floor(remaining/60)).padStart(2,"0")+":"+String(remaining%60).padStart(2,"0") : "SESSION EXPIRED";
  if (!remaining) { expired=true; submitBtn.disabled=true; status.textContent="Payment submission window expired. Start a new payment session."; }
};
tick(); setInterval(tick,1000);
onAuthStateChanged(auth,user=>{if(user){document.querySelector("#accountState").textContent="Signed in: "+user.email;authMode.value="signin";authBtn.textContent="SIGN IN / CREATE ACCOUNT";}});
authBtn.addEventListener("click",async()=>{
  const email=document.querySelector("#email").value.trim();
  const password=document.querySelector("#password").value;
  if(!email||password.length<6){status.textContent="Enter your email and a password with at least 6 characters.";return;}
  try{
    if(authMode.value==="signup") await createUserWithEmailAndPassword(auth,email,password);
    else await signInWithEmailAndPassword(auth,email,password);
    status.textContent="Account verified. Fill in the transfer details and submit for admin review.";
    document.querySelector("#accountState").textContent="Signed in: "+auth.currentUser.email;
  }catch(e){status.textContent=e.code==="auth/email-already-in-use"?"This email already has an account. Choose Sign In.":e.code==="auth/invalid-credential"?"Email/password not recognized. Choose Create Account if new.":e.message;}
});
form.addEventListener("submit",async e=>{
  e.preventDefault();
  const user=auth.currentUser;
  if(!user){status.textContent="Create an account or sign in first.";return;}
  if(expired){status.textContent="The 33-minute submission window expired. Reload to start a new session.";return;}
  const reference=document.querySelector("#reference").value.trim();
  const payer=document.querySelector("#payer").value.trim();
  const whatsapp=document.querySelector("#whatsapp").value.trim();
  if(!reference||!payer||!whatsapp){status.textContent="Complete all payment fields.";return;}
  submitBtn.disabled=true;
  try{
    await addDoc(collection(db,"paymentRequests"),{
      uid:user.uid,email:user.email,product,amount:3000,currency:"NGN",
      paymentProvider:"OPay",accountNumber:details.account,accountName:details.holder,
      transactionReference:reference,payerName:payer,whatsapp,status:"pending",
      submittedAt:serverTimestamp(),sessionStartedAt:new Date(start).toISOString()
    });
    status.textContent="Payment request submitted successfully. It is pending admin verification. Your premium access will unlock after approval.";
    form.reset();
  }catch(err){status.textContent="Could not submit your request: "+err.message;submitBtn.disabled=false;}
});
document.querySelector("#copyAccount").addEventListener("click",async()=>{try{await navigator.clipboard.writeText(details.account);status.textContent="Account number copied.";}catch{status.textContent="Please copy the account number manually.";}});