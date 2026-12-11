// Achievement Tracker — versão com backend Cloudflare Worker
// A API Key do RetroAchievements fica protegida no backend.
// Somente conquistas obtidas no modo Hardcore são consideradas válidas.

const BACKEND_URL = "https://achievement-tracker-api.ed-andersonrs.workers.dev";
const RA_BADGE_BASE = "https://retroachievements.org/Badge";


const ACHIEVEMENTS = [
  {
    id: 2275,
    badgeName: "",
    console: "SUPER NINTENDO",
    points: 25,
    title: "Bowser Disposer",
    game: "Super Mario World",
    gameId: 228,
    description: "Beat Bowser and save the princess."
  },
  {
    id: 21,
    badgeName: "",
    console: "MEGA DRIVE",
    points: 10,
    title: "The Final Encounter",
    game: "Sonic the Hedgehog",
    gameId: 1,
    description: "Complete Final Zone."
  },
  {
    id: 1288,
    badgeName: "",
    console: "SUPER NINTENDO",
    points: 10,
    title: "This Is Wonderful!",
    game: "Aladdin",
    gameId: 379,
    description: "."
  },
  {
    id: 22316,
    badgeName: "",
    console: "SUPER NINTENDO",
    points: 25,
    title: "Who's the Rookie Now?!",
    game: "Rock n' Roll Racing",
    gameId: 237,
    description: "."
  },
   {
    id: 1881,
    badgeName: "",
    console: "SUPER NINTENDO",
    points: 25,
    title: "Mission Complete",
    game: "Super Metroid",
    gameId: 236,
    description: "."
  } 
];

const DEFAULT_PLAYERS = [
  { username: "homes1ckal1en", avatar: "ed.jpg" },
  { username: "arthurfonsecaa", avatar: "" },
  { username: "pedromafoo", avatar: "" }
];

let players = [...DEFAULT_PLAYERS];
let selectedPlayer = "homes1ckal1en";

const playerStrip = document.getElementById("playerStrip");
const statusLine = document.getElementById("statusLine");
const achievementGrid = document.getElementById("achievementGrid");
const collectionCount = document.getElementById("collectionCount");

function getBadgeUrl(badgeName, isUnlocked) {
  if (!badgeName) return "";

  const clean = String(badgeName).replace(/\.png$/i, "");

  return isUnlocked
    ? `${RA_BADGE_BASE}/${clean}.png`
    : `${RA_BADGE_BASE}/${clean}_lock.png`;
}

function renderAchievements() {
  achievementGrid.innerHTML = "";

  const total = ACHIEVEMENTS.length;
  collectionCount.textContent = `${String(total).padStart(2, "0")} ${total === 1 ? "ITEM" : "ITENS"}`;

  ACHIEVEMENTS.forEach(item => {
    const article = document.createElement("article");
    article.className = "achievement-card";
    article.dataset.achievementId = item.id;

    const initialBadge = getBadgeUrl(item.badgeName, false);

    article.innerHTML = `
      <div class="achievement-art-wrap">
        <img class="achievement-art is-locked"
             src="${initialBadge}"
             alt="Imagem do achievement ${item.title}"
             ${initialBadge ? "" : "hidden"}>
        <div class="image-fallback" ${initialBadge ? "hidden" : ""}>🏆</div>
        <span class="unlock-stamp" aria-hidden="true">✓</span>
      </div>
      <div class="achievement-info">
        <div class="achievement-meta">
          <span class="console-tag">${item.console}</span>
          <span class="points-tag">${item.points} PTS</span>
        </div>
        <h3>${item.title}</h3>
        <p>${item.description}</p>
        <div class="achievement-footer">
          <span class="game-name">${item.game}</span>
          <a href="https://retroachievements.org/achievement/${item.id}" target="_blank" rel="noopener noreferrer">Ver no RA ↗</a>
        </div>
      </div>
      <div class="achievement-state">Aguardando consulta</div>
    `;

    const img = article.querySelector(".achievement-art");
    const fallback = article.querySelector(".image-fallback");

    img.addEventListener("error", () => {
      img.hidden = true;
      fallback.hidden = false;
    });

    img.addEventListener("load", () => {
      if (img.getAttribute("src")) {
        img.hidden = false;
        fallback.hidden = true;
      }
    });

    achievementGrid.appendChild(article);
  });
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


async function findUserUnlock(achievement, username) {
  const url = new URL(`${BACKEND_URL}/api/unlock`);
  url.searchParams.set("achievementId", achievement.id);
  url.searchParams.set("gameId", achievement.gameId);
  url.searchParams.set("username", username);
  // ... restante da função permanece igual
  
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

  return data;
}

async function checkSelectedPlayer() {
  const username = selectedPlayer;

  
  
  resetAchievementCards();
  setStatus(`Consultando achievements Hardcore de ${username}…`, "loading");

  try {
    let unlockedCount = 0;

    for (const achievement of ACHIEVEMENTS) {
      const result = await findUserUnlock(achievement, username);

      if (result.unlocked) unlockedCount++;
      updateAchievementCard(achievement, result);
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

    const id = Number(card.dataset.achievementId);
    const item = ACHIEVEMENTS.find(a => a.id === id);
    const img = card.querySelector(".achievement-art");

    if (img) {
      img.classList.add("is-locked");
      img.classList.remove("is-unlocked");
      const lockedUrl = getBadgeUrl(item?.badgeName, false);
      if (lockedUrl) img.src = lockedUrl;
    }

    const state = card.querySelector(".achievement-state");
    if (state) state.textContent = "Aguardando consulta";
  });
}

function updateAchievementCard(achievement, result) {
  const card = document.querySelector(`[data-achievement-id="${achievement.id}"]`);
  if (!card) return;

  const img = card.querySelector(".achievement-art");
  const state = card.querySelector(".achievement-state");

  // Usa o badgeName retornado pelo Worker (se disponível) ou o definido no array
  const badgeCode = result.badgeName || achievement.badgeName;
  if (result.badgeName) achievement.badgeName = result.badgeName;

  const badgeUrl = getBadgeUrl(badgeCode, result.unlocked);
  if (img && badgeUrl) {
    img.src = badgeUrl;
  }

  if (result.unlocked) {
    card.classList.add("unlocked");

    if (img) {
      img.classList.add("is-unlocked");
      img.classList.remove("is-locked");
    }

    const date = result.dateAwarded
      ? new Date(result.dateAwarded).toLocaleDateString("pt-BR")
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

//loadSavedPlayers();
renderPlayers();
renderAchievements();
checkSelectedPlayer()
