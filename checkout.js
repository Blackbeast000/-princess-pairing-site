import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } from "./supabase-config.js";

const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
const product = document.body.dataset.product;
const form = document.querySelector("#paymentForm");
const status = document.querySelector("#result");
const authMode = document.querySelector("#authMode");
const authBtn = document.querySelector("#authBtn");
const submitBtn = document.querySelector("#submitPayment");
const timer = document.querySelector("#timer");
const accountState = document.querySelector("#accountState");
let remaining = 180, expired = false;
const start = Date.now();

const details = {account:"", holder:"", provider:"OPay", amount:3000};
async function loadSettings() {
  const { data, error } = await supabase.from("bot_settings")
    .select("payment_provider,payment_account_name,payment_account_number,premium_price_ngn")
    .eq("bot", product).single();
  if (error) {
    status.textContent = "Could not load payment account settings: " + error.message;
    submitBtn.disabled = true;
    return;
  }
  details.account = data.payment_account_number || "";
  details.holder = data.payment_account_name || "";
  details.provider = data.payment_provider || "OPay";
  details.amount = Number(data.premium_price_ngn || 3000);
  document.querySelector(".bankname").textContent = details.provider + " · ACCOUNT NUMBER";
  document.querySelector(".num").textContent = details.account || "Payment details not set yet";
  document.querySelector(".holder").textContent = details.holder;
  document.querySelector(".tag").textContent = "PREMIUM SUBSCRIPTION · ₦" + details.amount.toLocaleString("en-NG");
  document.querySelector(".desc").textContent = "Transfer ₦" + details.amount.toLocaleString("en-NG") + " to the account below. You have 3 minutes to submit your payment details for review.";
}
const tick = () => {
  remaining = Math.max(0, 180 - Math.floor((Date.now()-start)/1000));
  timer.textContent = remaining ? String(Math.floor(remaining/60)).padStart(2,"0")+":"+String(remaining%60).padStart(2,"0") : "SESSION EXPIRED";
  if (!remaining) { expired=true; submitBtn.disabled=true; status.textContent="Payment submission window expired. Start a new payment session."; }
};
tick(); setInterval(tick,1000);
supabase.auth.onAuthStateChange((_event,session)=>{
  if(session?.user){accountState.textContent="Signed in: "+session.user.email;authMode.value="signin";authBtn.textContent="SIGN IN / CREATE ACCOUNT";}
  else accountState.textContent="Not signed in";
});
authBtn.addEventListener("click",async()=>{
  const email=document.querySelector("#email").value.trim();
  const password=document.querySelector("#password").value;
  if(!email||password.length<6){status.textContent="Enter your email and a password with at least 6 characters.";return;}
  authBtn.disabled=true;
  try {
    let result;
    if(authMode.value==="signup") result=await supabase.auth.signUp({email,password});
    else result=await supabase.auth.signInWithPassword({email,password});
    if(result.error) throw result.error;
    if(!result.data.session) status.textContent="Account created. Check your email to confirm it, then sign in before submitting payment.";
    else status.textContent="Account verified. Fill in the transfer details and submit for admin review.";
    accountState.textContent=result.data.user?.email ? "Signed in: "+result.data.user.email : "Email confirmation required";
  } catch(e) { status.textContent=e.message || "Authentication failed."; }
  finally {authBtn.disabled=false;}
});
form.addEventListener("submit",async e=>{
  e.preventDefault();
  const {data:{user}}=await supabase.auth.getUser();
  if(!user){status.textContent="Create an account or sign in first.";return;}
  if(expired){status.textContent="The 3-minute submission window expired. Reload to start a new session.";return;}
  const payment_reference=document.querySelector("#reference").value.trim();
  const payer_name=document.querySelector("#payer").value.trim();
  const whatsapp=document.querySelector("#whatsapp").value.trim();
  if(!payment_reference||!payer_name||!whatsapp){status.textContent="Complete all payment fields.";return;}
  if(!details.account){status.textContent="Payment account settings are not ready yet.";return;}
  submitBtn.disabled=true;
  try{
    const {error}=await supabase.from("payment_requests").insert({
      user_id:user.id,bot:product,amount_ngn:details.amount,payer_name,
      payment_reference,proof_url:null,status:"pending"
    });
    if(error) throw error;
    status.textContent="Payment request submitted successfully. It is pending admin verification. Premium access unlocks after approval.";
    form.reset();
  }catch(err){status.textContent="Could not submit your request: "+err.message;submitBtn.disabled=false;}
});
document.querySelector("#copyAccount").addEventListener("click",async()=>{
  try{await navigator.clipboard.writeText(details.account);status.textContent="Account number copied.";}
  catch{status.textContent="Please copy the account number manually.";}
});
loadSettings();
