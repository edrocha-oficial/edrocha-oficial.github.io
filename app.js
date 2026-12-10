// Achievement Tracker — edição inicial
// A API Key é solicitada em tempo de execução e mantida apenas em sessionStorage.
// Não coloque a chave diretamente neste arquivo ou no repositório.

const API_BASE = "https://retroachievements.org/API";
const ACHIEVEMENTS = [
  {
    id: 607036,
    title: "Bowser Disposer",
    game: "Super Mario World",
    gameId: 228,
    description: "Beat Bowser and save the princess."
  }
];

const DEFAULT_PLAYERS = [
  { username: "homes1ckal1en", avatar: "ed.jpg" }
];

let players = [...DEFAULT_PLAYERS];
let selectedPlayer = "homes1ckal1en";

const playerStrip = document.getElementById("playerStrip");
const statusLine = document.getElementById("statusLine");
const settingsDialog = document.getElementById("settingsDialog");
const apiKeyInput = document.getElementById("apiKey");

function getApiKey() {
  return sessionStorage.getItem("ra_web_api_key") || "";
}

function initials(name) {
  return name.slice(0, 2).toUpperCase();
}

function renderPlayers() {
  playerStrip.innerHTML = "";
  players.forEach(player => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = `player-card${player.username === selectedPlayer ? " active" : ""}`;
    button.setAttribute("aria-pressed", String(player.username === selectedPlayer));
    const wrap = document.createElement("span");
    wrap.className = "avatar-wrap";
    const img = document.createElement("img");
    img.className = "avatar";
    img.src = player.avatar || "";
    img.alt = `Avatar de ${player.username}`;
    img.onerror = () => {
      wrap.innerHTML = `<span class="avatar-fallback">${initials(player.username)}</span>`;
    };
    wrap.appendChild(img);
    const name = document.createElement("span");
    name.className = "player-name";
    name.textContent = player.username;
    const role = document.createElement("span");
    role.className = "player-role";
    role.textContent = player.username === selectedPlayer ? "Selecionado" : "Jogador";
    button.append(wrap, name, role);
    button.addEventListener("click", () => {
      selectedPlayer = player.username;
      renderPlayers();
      checkSelectedPlayer();
    });
    playerStrip.appendChild(button);
  });

  const add = document.createElement("button");
  add.type = "button";
  add.className = "player-card add-player";
  add.innerHTML = `<span class="avatar-wrap">+</span><span class="player-name">Adicionar</span><span class="player-role">Novo jogador</span>`;
  add.addEventListener("click", addPlayer);
  playerStrip.appendChild(add);
  document.getElementById("playerCount").textContent = `${players.length} ${players.length === 1 ? "jogador" : "jogadores"}`;
}

function setStatus(message, kind = "") {
  statusLine.className = `status-line ${kind}`;
  statusLine.innerHTML = `<span class="status-dot"></span><span></span>`;
  statusLine.querySelector("span:last-child").textContent = message;
}

function addPlayer() {
  const username = prompt("Digite o nome de usuário no RetroAchievements:");
  if (!username) return;
  const clean = username.trim();
  if (!clean) return;
  if (players.some(p => p.username.toLowerCase() === clean.toLowerCase())) {
    alert("Esse jogador já está na lista.");
    return;
  }
  players.push({ username: clean, avatar: "" });
  localStorage.setItem("ra_tracker_players", JSON.stringify(players));
  selectedPlayer = clean;
  renderPlayers();
  checkSelectedPlayer();
}

function loadSavedPlayers() {
  try {
    const saved = JSON.parse(localStorage.getItem("ra_tracker_players") || "null");
    if (Array.isArray(saved) && saved.length) {
      players = saved;
      if (!players.some(p => p.username === selectedPlayer)) selectedPlayer = players[0].username;
    }
  } catch (_) {}
}

async function findUserUnlock(achievementId, username, apiKey) {
  const pageSize = 500;
  let offset = 0;
  let total = Infinity;

  while (offset < total) {
    const url = new URL(`${API_BASE}/API_GetAchievementUnlocks.php`);
    url.searchParams.set("y", apiKey);
    url.searchParams.set("a", achievementId);
    url.searchParams.set("c", String(pageSize));
    url.searchParams.set("o", String(offset));

    const response = await fetch(url);
    if (!response.ok) throw new Error(`RetroAchievements respondeu HTTP ${response.status}.`);
    const data = await response.json();

    if (!Array.isArray(data.Unlocks)) {
      throw new Error("A resposta da API não veio no formato esperado.");
    }

    total = Number(data.UnlocksCount || 0);
    const found = data.Unlocks.find(
      unlock => unlock.User?.toLowerCase() === username.toLowerCase()
    );
    if (found) return found;

    if (data.Unlocks.length === 0) break;
    offset += data.Unlocks.length;
    if (offset < total) await new Promise(resolve => setTimeout(resolve, 220));
  }
  return null;
}

async function checkSelectedPlayer() {
  const username = selectedPlayer;
  const apiKey = getApiKey();
  resetAchievementCards();

  if (!apiKey) {
    setStatus(`Jogador ${username} selecionado. Configure sua API Key para consultar os desbloqueios.`, "");
    return;
  }

  setStatus(`Consultando achievements de ${username}…`, "loading");
  try {
    for (const achievement of ACHIEVEMENTS) {
      const earned = await findUserUnlock(achievement.id, username, apiKey);
      updateAchievementCard(achievement.id, earned);
    }
    const card = document.querySelector(`[data-achievement-id="${ACHIEVEMENTS[0].id}"]`);
    const unlocked = card?.classList.contains("unlocked");
    setStatus(
      unlocked
        ? `${username} já conquistou ${ACHIEVEMENTS[0].title}.`
        : `${username} ainda não aparece na lista de desbloqueios de ${ACHIEVEMENTS[0].title}.`,
      unlocked ? "success" : ""
    );
  } catch (error) {
    console.error(error);
    setStatus(`${error.message} Verifique a chave e tente novamente.`, "error");
  }
}

function resetAchievementCards() {
  document.querySelectorAll(".achievement-card").forEach(card => {
    card.classList.remove("unlocked");
    const img = card.querySelector(".achievement-art");
    if (img) img.classList.add("is-locked"), img.classList.remove("is-unlocked");
    const state = card.querySelector(".achievement-state");
    if (state) state.textContent = "Aguardando consulta";
  });
}

function updateAchievementCard(id, unlock) {
  const card = document.querySelector(`[data-achievement-id="${id}"]`);
  if (!card) return;
  const img = card.querySelector(".achievement-art");
  const state = card.querySelector(".achievement-state");
  if (unlock) {
    card.classList.add("unlocked");
    if (img) img.classList.add("is-unlocked"), img.classList.remove("is-locked");
    state.textContent = `Conquistado em ${new Date(unlock.DateAwarded).toLocaleDateString("pt-BR")} · ${Number(unlock.HardcoreMode) === 1 ? "Hardcore" : "Softcore"}`;
  } else {
    card.classList.remove("unlocked");
    if (img) img.classList.add("is-locked"), img.classList.remove("is-unlocked");
    state.textContent = "Ainda não conquistado (segundo os desbloqueios retornados pela API)";
  }
}

document.getElementById("settingsButton").addEventListener("click", () => {
  apiKeyInput.value = getApiKey();
  settingsDialog.showModal();
});
document.getElementById("saveKey").addEventListener("click", () => {
  const key = apiKeyInput.value.trim();
  if (!key) {
    alert("Cole sua Web API Key.");
    return;
  }
  sessionStorage.setItem("ra_web_api_key", key);
  settingsDialog.close();
  checkSelectedPlayer();
});
document.getElementById("clearKey").addEventListener("click", () => {
  sessionStorage.removeItem("ra_web_api_key");
  apiKeyInput.value = "";
  settingsDialog.close();
  resetAchievementCards();
  setStatus("API Key removida desta sessão.");
});

loadSavedPlayers();
renderPlayers();
checkSelectedPlayer();
