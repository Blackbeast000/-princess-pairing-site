// Replace this with the public Railway service URL after deploying the bot backend.
const API_BASE = "https://princess-bot-production.up.railway.app";
const $ = (id) => document.getElementById(id);

let countdownInterval = null;
let remaining = 90;

function setServerState(online, text) {
  $("serverDot").style.background = online ? "#62e99a" : "#ff6b75";
  $("serverDot").style.color = online ? "#62e99a" : "#ff6b75";
  $("bigStatusDot").style.background = online ? "#62e99a" : "#ff6b75";
  $("bigStatusDot").style.color = online ? "#62e99a" : "#ff6b75";
  $("serverLabel").textContent = text;
  $("serverStatus").textContent = online ? "Online" : "Offline";
  $("serverDescription").textContent = online ? "Railway service is responding right now." : "The pairing service could not be reached.";
}

async function refreshStatus() {
  if (API_BASE.includes("YOUR-RAILWAY-APP")) {
    setServerState(false, "Add Railway URL");
    $("serverDescription").textContent = "Paste your Railway public domain into app.js to show real live status.";
    $("sessionStatus").textContent = "Not connected";
    $("connectedCount").textContent = "—";
    return;
  }
  try {
    const response = await fetch(`${API_BASE}/api/status`, { cache: "no-store" });
    if (!response.ok) throw new Error("Status request failed");
    const data = await response.json();
    const online = Boolean(data.online);
    setServerState(online, online ? "Server online" : "Server offline");
    $("sessionStatus").textContent = data.whatsappConnected ? "Linked" : "Not linked";
    $("connectedCount").textContent = Number(data.connectedUsers ?? (data.whatsappConnected ? 1 : 0));
    $("botName").textContent = data.botName || "Princess Bot";
  } catch {
    setServerState(false, "Server unavailable");
    $("sessionStatus").textContent = "Unavailable";
    $("connectedCount").textContent = "—";
  }
}

function showMessage(text, type = "error") {
  const box = $("message");
  box.textContent = text;
  box.classList.remove("hidden");
  box.style.background = type === "success" ? "#43c77a13" : "#ff4fa714";
  box.style.borderColor = type === "success" ? "#43c77a33" : "#ff4fa733";
  box.style.color = type === "success" ? "#a5f0bd" : "#ffc0e0";
}

function startCountdown() {
  clearInterval(countdownInterval);
  remaining = 90;
  const render = () => {
    const mins = String(Math.floor(remaining / 60)).padStart(2, "0");
    const secs = String(remaining % 60).padStart(2, "0");
    $("countdown").textContent = `${mins}:${secs}`;
    $("countdownBar").style.width = `${Math.max(0, remaining / 90 * 100)}%`;
    if (remaining <= 0) {
      clearInterval(countdownInterval);
      $("codeStatus").textContent = "TIME CHECK";
      $("countdownNote").textContent = "Timer ended. If WhatsApp did not accept the code, request a fresh one.";
    }
    remaining--;
  };
  render();
  countdownInterval = setInterval(render, 1000);
}

$("pairForm").addEventListener("submit", async (event) => {
  event.preventDefault();
  $("message").classList.add("hidden");
  $("successPanel").classList.add("hidden");
  $("resultBox").classList.add("hidden");

  if (API_BASE.includes("YOUR-RAILWAY-APP")) {
    showMessage("Website setup is nearly ready. Add your Railway public URL to app.js first, then upload the site again.");
    return;
  }

  const number = $("phone").value.replace(/\D/g, "");
  if (number.length < 8 || number.length > 15) {
    showMessage("Enter a valid phone number with country code (8–15 digits).");
    return;
  }

  const button = $("pairBtn");
  button.disabled = true;
  button.querySelector("span").textContent = "Requesting secure code…";

  try {
    const response = await fetch(`${API_BASE}/api/pair`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ number })
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || !data.code) throw new Error(data.message || "Could not get a pairing code. Check the Railway bot logs and try again.");
    $("pairCode").textContent = String(data.code).replace(/(.{4})/g, "$1 ").trim();
    $("resultLabel").textContent = "YOUR REAL WHATSAPP PAIRING CODE";
    $("codeStatus").textContent = "READY";
    $("resultBox").classList.remove("hidden");
    $("countdownNote").textContent = "On WhatsApp: Linked Devices → Link with phone number. Enter this code promptly.";
    startCountdown();
    showMessage(data.message || "Code generated. Now enter it in WhatsApp Linked Devices.", "success");
    refreshStatus();
  } catch (error) {
    showMessage(error.message || "Pairing request failed. Please try again.");
  } finally {
    button.disabled = false;
    button.querySelector("span").textContent = "Get pairing code";
  }
});

$("copyBtn").addEventListener("click", async () => {
  const code = $("pairCode").textContent.replace(/\s/g, "");
  try {
    await navigator.clipboard.writeText(code);
    $("copyBtn").innerHTML = "Copied! <span>✓</span>";
    setTimeout(() => $("copyBtn").innerHTML = 'Copy code <span>▣</span>', 1800);
  } catch {
    showMessage("Select and copy the code manually.");
  }
});

refreshStatus();
setInterval(refreshStatus, 10000);
