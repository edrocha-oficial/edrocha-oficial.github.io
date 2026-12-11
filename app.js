// Achievement Tracker — versão com backend Cloudflare Worker
// A API Key do RetroAchievements fica protegida no backend.
// Somente conquistas obtidas no modo Hardcore são consideradas válidas.

const BACKEND_URL = "https://achievement-tracker-api.ed-andersonrs.workers.dev";

const ACHIEVEMENTS = [
  {
    id: 607036,
    title: "Bowser Disposer",
    game: "Super Mario World",
    gameId: 228,
    description: "Beat Bowser and save the princess."
  },
  {
    id: 32,
    title: "The Final Encounter",
    game: "Sonic the Hedgehog",
    gameId: 1,
    description: "Complete Final Zone."
  }
];

const DEFAULT_PLAYERS = [
  { username: "homes1ckal1en", avatar: "ed.jpg" }
];

let players = [...DEFAULT_PLAYERS];
let selectedPlayer = "homes1ckal1en";

const playerStrip = document.getElementById("playerStrip");
const statusLine = document.getElementById("statusLine");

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

  document.getElementById("playerCount").textContent =
    `${players.length} ${players.length === 1 ? "jogador" : "jogadores"}`;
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

      if (!players.some(p => p.username === selectedPlayer)) {
        selectedPlayer = players[0].username;
      }
    }
  } catch (_) {}
}

// Consulta o backend, que verifica exclusivamente desbloqueios Hardcore.
async function findUserUnlock(achievementId, username) {
  const url = new URL(`${BACKEND_URL}/api/unlock`);

  url.searchParams.set("achievementId", achievementId);
  url.searchParams.set("username", username);

  const response = await fetch(url);

  if (!response.ok) {
    let message = `O backend respondeu HTTP ${response.status}.`;

    try {
      const errorData = await response.json();
      if (errorData.error) message = errorData.error;
    } catch (_) {}

    throw new Error(message);
  }

  const data = await response.json();

  if (typeof data.unlocked !== "boolean") {
    throw new Error("Resposta inesperada do backend.");
  }

  return data.unlocked ? data : null;
}

async function checkSelectedPlayer() {
  const username = selectedPlayer;

  resetAchievementCards();
  setStatus(`Consultando achievements Hardcore de ${username}…`, "loading");

  try {
    let unlockedCount = 0;

    for (const achievement of ACHIEVEMENTS) {
      const earned = await findUserUnlock(achievement.id, username);
      if (earned) unlockedCount++;
      updateAchievementCard(achievement.id, earned);
    }

    const total = ACHIEVEMENTS.length;

    if (unlockedCount === 0) {
      setStatus(`${username} ainda não conquistou nenhum dos ${total} achievements no modo Hardcore.`, "");
    } else if (unlockedCount === total) {
      setStatus(`${username} conquistou todos os ${total} achievements no modo Hardcore!`, "success");
    } else {
      setStatus(`${username} conquistou ${unlockedCount} de ${total} achievements no modo Hardcore!`, "success");
    }

  } catch (error) {
    console.error(error);
    setStatus(`${error.message} Verifique a configuração do backend.`, "error");
  }
}

function resetAchievementCards() {
  document.querySelectorAll(".achievement-card").forEach(card => {
    card.classList.remove("unlocked");

    const img = card.querySelector(".achievement-art");

    if (img) {
      img.classList.add("is-locked");
      img.classList.remove("is-unlocked");
    }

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

    if (img) {
      img.classList.add("is-unlocked");
      img.classList.remove("is-locked");
    }

    const date = unlock.dateAwarded
      ? new Date(unlock.dateAwarded).toLocaleDateString("pt-BR")
      : "";

    state.textContent = date
      ? `Conquistado em ${date} · Hardcore`
      : "Conquistado · Hardcore";

  } else {
    card.classList.remove("unlocked");

    if (img) {
      img.classList.add("is-locked");
      img.classList.remove("is-unlocked");
    }

    state.textContent = "Ainda não conquistado no modo Hardcore";
  }
}

loadSavedPlayers();
renderPlayers();
checkSelectedPlayer();
