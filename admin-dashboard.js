import { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } from "./supabase-config.js";
const role=document.body.dataset.role;
const login=document.querySelector("#loginForm"),dashboard=document.querySelector("#dashboard");
const message=document.querySelector("#message"),requests=document.querySelector("#requests");
const keyInput=document.querySelector("#adminKey");
let adminKey="",adminBots=[];
function showMessage(text,bad=false){message.textContent=text;message.style.color=bad?"#ff9d9d":"#b7ff7c";}
async function adminCall(payload){
 const res=await fetch(SUPABASE_URL+"/functions/v1/royal-admin-key",{method:"POST",headers:{"Content-Type":"application/json","apikey":SUPABASE_PUBLISHABLE_KEY,"Authorization":"Bearer "+SUPABASE_PUBLISHABLE_KEY},body:JSON.stringify({...payload,key:adminKey})});
 const data=await res.json().catch(()=>({error:"Unexpected server response."}));
 if(!res.ok)throw new Error(data.error||"Admin request failed.");
 return data;
}
function renderRequest(row){
 const card=document.createElement("article");card.className="request";
 const heading=document.createElement("h3");heading.textContent=row.bot.toUpperCase()+" • "+row.status.toUpperCase();
 const details=document.createElement("p");details.textContent="Payer: "+(row.payer_name||"—")+" | Ref: "+(row.payment_reference||"—")+" | Amount: ₦"+row.amount_ngn+" | WhatsApp: "+(row.whatsapp_number||"—");
 card.append(heading,details);
 if(row.status==="pending")for(const decision of ["approved","rejected"]){
  const button=document.createElement("button");button.textContent=decision==="approved"?"Approve payment":"Reject payment";button.className=decision==="approved"?"approve":"reject";
  button.onclick=async()=>{button.disabled=true;try{await adminCall({action:"review",requestId:row.id,decision});showMessage("Request "+decision+" successfully.");await loadRequests();}catch(e){showMessage(e.message||"Review failed.",true);button.disabled=false;}};
  card.append(button);
 }
 return card;
}
async function loadRequests(){
 try{const data=await adminCall({action:"list"});requests.replaceChildren();if(!data.requests?.length){requests.textContent="No payment requests yet.";return;}data.requests.forEach(row=>requests.append(renderRequest(row)));}
 catch(e){showMessage(e.message,true);}
}
login.addEventListener("submit",async e=>{e.preventDefault();adminKey=keyInput.value.trim();try{const data=await adminCall({action:"login"});if(data.role!==role){adminKey="";throw new Error("This key does not belong to this admin page.");}adminBots=data.bots;login.hidden=true;dashboard.hidden=false;document.querySelector("#adminScope").textContent=adminBots.join(" + ").toUpperCase();if(botSelect){botSelect.replaceChildren(...adminBots.map(bot=>{const option=document.createElement("option");option.value=bot;option.textContent=bot.charAt(0).toUpperCase()+bot.slice(1)+" Bot background";return option;}));}showMessage("Admin key accepted.");await loadRequests();}catch(err){adminKey="";showMessage(err.message||"Login failed.",true);}});
document.querySelector("#logout").addEventListener("click",()=>{adminKey="";keyInput.value="";dashboard.hidden=true;login.hidden=false;showMessage("Signed out.");});
const imageInput=document.querySelector("#adminImage"),uploadButton=document.querySelector("#uploadImage"),imageResult=document.querySelector("#imageResult"),botSelect=document.querySelector("#backgroundBot");
if(imageInput&&uploadButton&&imageResult&&botSelect){
 uploadButton.addEventListener("click",async()=>{
  const file=imageInput.files?.[0],bot=botSelect.value;
  if(!file){showMessage("Choose an image first.",true);return;}
  if(!adminBots.includes(bot)){showMessage("This admin cannot manage that bot's background.",true);return;}
  if(!["image/jpeg","image/png","image/webp","image/gif"].includes(file.type)){showMessage("Use JPG, PNG, WEBP or GIF.",true);return;}
  if(file.size>8*1024*1024){showMessage("Image must be 8 MB or smaller.",true);return;}
  uploadButton.disabled=true;showMessage("Uploading "+bot.toUpperCase()+" background...");
  try{
   const base64=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result).split(",")[1]);reader.onerror=reject;reader.readAsDataURL(file);});
   const data=await adminCall({action:"upload-image",bot,filename:file.name,mimeType:file.type,fileBase64:base64});
   imageResult.textContent="Open uploaded "+bot.toUpperCase()+" background image";
   imageResult.href=data.url;imageResult.hidden=false;
   showMessage(bot.toUpperCase()+" background image uploaded and saved. Refresh the homepage to see it.");
   imageInput.value="";
  }catch(e){showMessage(e.message||"Upload failed.",true);}
  finally{uploadButton.disabled=false;}
 });
}