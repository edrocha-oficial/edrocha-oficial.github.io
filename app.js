// Achievement Tracker — versão com backend Cloudflare Worker
// A API Key do RetroAchievements fica protegida no backend.
// Somente conquistas obtidas no modo Hardcore são consideradas válidas.

const BACKEND_URL = "https://achievement-tracker-api.ed-andersonrs.workers.dev";
const RA_BADGE_BASE = "https://retroachievements.org/Badge";

// Basta listar os Achievement IDs desejados!
const ACHIEVEMENT_IDS = [
  2275,   // Bowser Disposer (Super Mario World)
  21,     // The Final Encounter (Sonic the Hedgehog)
  1288,   // This Is Wonderful! (Aladdin)
  22316,  // Who's the Rookie Now?! (Rock n' Roll Racing)
  1881,    // Mission Complete (Super Metroid)
  51082, // banjo kazooie
  48666, // super mario 64
  59234, // metal slug 1
  59145, // cadilacs and dinossaurs
  12880, // lion king
  173, // sonic 2
  26988,  // super mario bros 3 no all stars
  2239 // mega man x
];

const DEFAULT_PLAYERS = [
  { username: "homes1ckal1en", avatar: "ed.jpg" },
  { username: "arthurfonsecaa", avatar: "arthur.jpeg" },
  { username: "pedromafoo", avatar: "jp.jpeg" },
  { username: "Sarconius", avatar: "" },
  { username: "DeeCee", avatar: "" },
  { username: "Sutarion", avatar: "" }
];




let players = [...DEFAULT_PLAYERS];
let selectedPlayer = "homes1ckal1en";

// Cache em memória dos metadados para não perder título/jogo ao trocar de jogador
const achievementCache = new Map();

const browserResultCache = new Map();

let activeCheckId = 0;

const sleep = ms =>
  new Promise(resolve => setTimeout(resolve, ms));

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

  const total = ACHIEVEMENT_IDS.length;
  collectionCount.textContent = `${String(total).padStart(2, "0")} ${total === 1 ? "ITEM" : "ITENS"}`;

  ACHIEVEMENT_IDS.forEach(id => {
    const cached = achievementCache.get(id) || {};
    const article = document.createElement("article");
    article.className = "achievement-card";
    article.dataset.achievementId = id;

    const initialBadge = getBadgeUrl(cached.badgeName, false);
    const initialAlt = cached.title ? `Imagem do achievement ${cached.title}` : `Imagem do achievement #${id}`;
    const initialPoints = cached.points !== undefined ? `${cached.points} PTS` : "-- PTS";

    article.innerHTML = `
      <div class="achievement-art-wrap">
        <img class="achievement-art is-locked"
             src="${initialBadge}"
             alt="${initialAlt}"
             ${initialBadge ? "" : "hidden"}>
        <div class="image-fallback" ${initialBadge ? "hidden" : ""}>🏆</div>
        <span class="unlock-stamp" aria-hidden="true">✓</span>
      </div>
      <div class="achievement-info">
        <div class="achievement-meta">
          <span class="console-tag">${cached.console || "CARREGANDO..."}</span>
          <span class="points-tag">${initialPoints}</span>
        </div>
        <h3>${cached.game || `Achievement #${id}`}</h3>
        <p>${cached.description || "Buscando detalhes no RetroAchievements..."}</p>
        <div class="achievement-footer">
          <span class="game-name">${cached.title || "Carregando jogo..."}</span>
          <a href="https://retroachievements.org/achievement/${id}" target="_blank" rel="noopener noreferrer">Ver no RA ↗</a>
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
  statusLine.className = `status-line ${kind}`.trim();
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

async function findUserUnlock(achievementId, username) {
  const cacheKey = `${username.toLowerCase()}:${achievementId}`;

  const cached = browserResultCache.get(cacheKey);

  if (cached && Date.now() - cached.time < 120000) {
    return cached.data;
  }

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

  browserResultCache.set(cacheKey, {
    data,
    time: Date.now()
  });

  return data;
}

async function checkSelectedPlayer() {
  const username = selectedPlayer;
  const runId = ++activeCheckId;

  resetAchievementCards();

  setStatus(
    `Consultando achievements Hardcore de ${username}…`,
    "loading"
  );

  try {
    let unlockedCount = 0;

    for (let i = 0; i < ACHIEVEMENT_IDS.length; i++) {

      // Interrompe consultas de jogadores anteriormente selecionados.
      if (runId !== activeCheckId) return;

      // Pequeno intervalo entre as consultas.
      if (i > 0) {
        await sleep(400);
      }

      if (runId !== activeCheckId) return;

      const id = ACHIEVEMENT_IDS[i];

      const result = await findUserUnlock(id, username);

      if (runId !== activeCheckId) return;

      if (result.unlocked) unlockedCount++;

      updateAchievementCard(id, result);
    }

    const total = ACHIEVEMENT_IDS.length;

    if (unlockedCount === 0) {
      setStatus(
        `${username} ainda não conquistou nenhum dos ${total} achievements no modo Hardcore.`
      );
    } else if (unlockedCount === total) {
      setStatus(
        `${username} conquistou todos os ${total} achievements no modo Hardcore!`,
        "success"
      );
    } else {
      setStatus(
        `${username} conquistou ${unlockedCount} de ${total} achievements no modo Hardcore!`,
        "success"
      );
    }

  } catch (error) {
    if (runId !== activeCheckId) return;

    console.error(error);

    setStatus(
      `${error.message} Verifique a configuração do backend.`,
      "error"
    );
  }
}

function resetAchievementCards() {
  document.querySelectorAll(".achievement-card").forEach(card => {
    card.classList.remove("unlocked");

    const id = Number(card.dataset.achievementId);
    const cached = achievementCache.get(id);
    const img = card.querySelector(".achievement-art");

    if (img) {
      img.classList.add("is-locked");
      img.classList.remove("is-unlocked");
      const lockedUrl = getBadgeUrl(cached?.badgeName, false);
      if (lockedUrl) img.src = lockedUrl;
    }

    const state = card.querySelector(".achievement-state");
    if (state) state.textContent = "Aguardando consulta";
  });
}

function updateAchievementCard(id, result) {
  const card = document.querySelector(`[data-achievement-id="${id}"]`);
  if (!card) return;

  const prev = achievementCache.get(id) || {};
  const meta = {
    title: result.game || prev.game,
    description: result.description || prev.description,
    points: result.points ?? prev.points,
    game: result.title || prev.title,
    console: result.console || prev.console,
    badgeName: result.badgeName || prev.badgeName
  };
  achievementCache.set(id, meta);

  if (meta.console) card.querySelector(".console-tag").textContent = meta.console;
  if (meta.points !== undefined) card.querySelector(".points-tag").textContent = `${meta.points} PTS`;
  if (meta.title) {
    const titleEl = card.querySelector("h3");
    titleEl.textContent = meta.title;
    const imgEl = card.querySelector(".achievement-art");
    if (imgEl) imgEl.alt = `Imagem do achievement ${meta.title}`;
  }
  if (meta.description) card.querySelector("p").textContent = meta.description;
  if (meta.game) card.querySelector(".game-name").textContent = meta.game;

  const img = card.querySelector(".achievement-art");
  const state = card.querySelector(".achievement-state");

  const badgeUrl = getBadgeUrl(meta.badgeName, result.unlocked);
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
checkSelectedPlayer();
