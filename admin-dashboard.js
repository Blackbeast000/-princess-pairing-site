import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } from "./supabase-config.js";

const supabase=createClient(SUPABASE_URL,SUPABASE_PUBLISHABLE_KEY);
const role=document.body.dataset.role;
const allowedBots=role==="one"?["king","prince"]:["queen","princess"];
const login=document.querySelector("#loginForm");
const dashboard=document.querySelector("#dashboard");
const message=document.querySelector("#message");
const requests=document.querySelector("#requests");
let channel=null;

function showMessage(text,bad=false){message.textContent=text;message.style.color=bad?"#ff9d9d":"#b7ff7c";}
function renderRequest(row){
  const card=document.createElement("article");card.className="request";
  const heading=document.createElement("h3");heading.textContent=row.bot.toUpperCase()+" • "+row.status.toUpperCase();
  const details=document.createElement("p");
  details.textContent="Payer: "+(row.payer_name||"—")+" | Ref: "+(row.payment_reference||"—")+" | Amount: ₦"+row.amount_ngn+" | User: "+row.user_id;
  card.append(heading,details);
  if(row.status==="pending"){
    for(const decision of ["approved","rejected"]){
      const button=document.createElement("button");button.textContent=decision==="approved"?"Approve payment":"Reject payment";
      button.className=decision==="approved"?"approve":"reject";
      button.onclick=async()=>{
        button.disabled=true;
        try{
          const {error}=await supabase.rpc("review_payment_request",{p_request_id:row.id,p_decision:decision});
          if(error)throw error;
          showMessage("Request "+decision+" successfully.");
          await loadRequests();
        }catch(e){showMessage(e.message||"Review failed.",true);button.disabled=false;}
      };
      card.append(button);
    }
  }
  return card;
}
async function loadRequests(){
  const {data,error}=await supabase.from("payment_requests").select("*").in("bot",allowedBots).order("created_at",{ascending:false});
  if(error){showMessage(error.message,true);return;}
  requests.replaceChildren();
  if(!data?.length){requests.textContent="No payment requests yet.";return;}
  data.forEach(row=>requests.append(renderRequest(row)));
}
async function startDashboard(user){
  const {data:admin,error}=await supabase.from("admin_users").select("admin_role").eq("user_id",user.id).maybeSingle();
  if(error||!admin||admin.admin_role!==role){showMessage("This account is not authorized for this admin dashboard.",true);await supabase.auth.signOut();return;}
  login.hidden=true;dashboard.hidden=false;
  document.querySelector("#adminEmail").textContent=user.email||"Admin account";
  await loadRequests();
  if(channel) await supabase.removeChannel(channel);
  channel=supabase.channel("admin-payment-requests-"+role)
    .on("postgres_changes",{event:"*",schema:"public",table:"payment_requests"},()=>loadRequests())
    .subscribe();
}
login.addEventListener("submit",async e=>{
  e.preventDefault();
  const email=document.querySelector("#email").value.trim();
  const password=document.querySelector("#password").value;
  try{
    const {data,error}=await supabase.auth.signInWithPassword({email,password});
    if(error)throw error;
    await startDashboard(data.user);
  }catch(err){showMessage(err.message||"Login failed.",true);}
});
document.querySelector("#logout").addEventListener("click",async()=>{
  if(channel)await supabase.removeChannel(channel);
  await supabase.auth.signOut();dashboard.hidden=true;login.hidden=false;showMessage("Signed out.");
});
supabase.auth.onAuthStateChange((_event,session)=>{
  if(session?.user && login && dashboard && dashboard.hidden) setTimeout(()=>startDashboard(session.user),0);
});
