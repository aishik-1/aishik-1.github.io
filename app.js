/**
 * Always-Animated Arcade Bento Portfolio + Playable Star Catcher Mini-Game
 */
const DEFAULT_USERNAME = "aishik-1";

const LANG_COLORS = {
  JavaScript: "#f1e05a",
  TypeScript: "#3178c6",
  Python: "#3572A5",
  HTML: "#e34c26",
  CSS: "#563d7c",
  Rust: "#dea584",
  Go: "#00ADD8",
  Java: "#b07219",
  "C++": "#f34b7d",
  Shell: "#89e051",
  Vue: "#41b883",
  Ruby: "#701516",
};

const ACCENTS = ["cyan", "violet", "emerald"];
let accentIdx = 0;
let overdrive = false;
let soundEnabled = false;
let currentRepos = [];
let currentUsername = new URLSearchParams(window.location.search).get("user") || DEFAULT_USERNAME;

// --- 1. Web Audio 8-bit Chiptune SFX (Zero external files) ---
let audioCtx = null;
function playTone(freq, duration = 0.08, type = "square", vol = 0.05) {
  if (!soundEnabled) return;
  if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
  gain.gain.setValueAtTime(vol, audioCtx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
  osc.connect(gain);
  gain.connect(audioCtx.destination);
  osc.start();
  osc.stop(audioCtx.currentTime + duration);
}

// --- 2. Always-Animated 60fps Starfield + Synthwave Grid Background ---
(function initArcadeBackground() {
  const canvas = document.getElementById("arcade-bg");
  const ctx = canvas.getContext("2d");
  let w = 0;
  let h = 0;
  let gridOffset = 0;

  const stars = Array.from({ length: 85 }, () => ({
    x: Math.random(),
    y: Math.random(),
    z: Math.random() * 1.5 + 0.4,
    size: Math.random() * 1.8 + 0.6,
  }));

  function resize() {
    w = canvas.width = window.innerWidth;
    h = canvas.height = window.innerHeight;
  }
  window.addEventListener("resize", resize);
  resize();

  function loop() {
    ctx.clearRect(0, 0, w, h);
    const speedMult = overdrive ? 3.2 : 1;
    const accent = getComputedStyle(document.documentElement).getPropertyValue("--accent").trim() || "#22d3ee";

    // Moving perspective horizon grid
    const horizon = h * 0.56;
    ctx.strokeStyle = overdrive ? "rgba(236, 72, 153, 0.22)" : "rgba(34, 211, 238, 0.12)";
    ctx.lineWidth = 1;

    gridOffset = (gridOffset + 0.6 * speedMult) % 40;
    for (let y = horizon; y < h; y += 26) {
      const p = (y - horizon) / (h - horizon);
      const yy = horizon + Math.pow(p, 1.5) * (h - horizon) + (gridOffset * p * 0.4);
      ctx.beginPath();
      ctx.moveTo(0, yy);
      ctx.lineTo(w, yy);
      ctx.stroke();
    }

    const centerX = w / 2;
    for (let i = -10; i <= 10; i++) {
      ctx.beginPath();
      ctx.moveTo(centerX + i * 35, horizon);
      ctx.lineTo(centerX + i * 190, h);
      ctx.stroke();
    }

    // Floating stars
    stars.forEach((s) => {
      s.y += 0.0012 * s.z * speedMult;
      if (s.y > 1) {
        s.y = 0;
        s.x = Math.random();
      }
      ctx.fillStyle = overdrive ? "#f472b6" : accent;
      ctx.globalAlpha = 0.25 + s.z * 0.35;
      ctx.beginPath();
      ctx.arc(s.x * w, s.y * h, s.size, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalAlpha = 1;

    requestAnimationFrame(loop);
  }
  loop();
})();

// --- 3. Playable "Star Catcher" Mini-Game (Always-Animated Attract Mode + Play Mode) ---
(function initMiniGame() {
  const canvas = document.getElementById("mini-game");
  const ctx = canvas.getContext("2d");
  const overlay = document.getElementById("game-overlay");
  const startBtn = document.getElementById("start-game");
  const statusEl = document.getElementById("game-status");
  const scoreEl = document.getElementById("game-score");
  const bestEl = document.getElementById("game-best");

  let best = Number(localStorage.getItem("bento_arcade_best") || 0);
  bestEl.textContent = best;

  let playing = false;
  let score = 0;
  let lives = 3;
  let shipX = canvas.width / 2;
  const shipW = 34;
  const keys = { left: false, right: false };
  let items = [];
  let frame = 0;

  function spawnItem() {
    const r = Math.random();
    const type = r < 0.24 ? "bug" : r < 0.42 ? "gem" : "star";
    items.push({
      x: 16 + Math.random() * (canvas.width - 32),
      y: -12,
      vy: 1.5 + Math.random() * 1.4 + Math.min(2, score / 200),
      type,
    });
  }

  function resetGame() {
    score = 0;
    lives = 3;
    items = [];
    playing = true;
    scoreEl.textContent = "0";
    overlay.classList.add("hidden");
    playTone(520, 0.1, "square");
  }

  startBtn.addEventListener("click", resetGame);

  window.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft" || e.key.toLowerCase() === "a") keys.left = true;
    if (e.key === "ArrowRight" || e.key.toLowerCase() === "d") keys.right = true;
  });
  window.addEventListener("keyup", (e) => {
    if (e.key === "ArrowLeft" || e.key.toLowerCase() === "a") keys.left = false;
    if (e.key === "ArrowRight" || e.key.toLowerCase() === "d") keys.right = false;
  });

  canvas.addEventListener("mousemove", (e) => {
    if (!playing) return;
    const rect = canvas.getBoundingClientRect();
    shipX = ((e.clientX - rect.left) / rect.width) * canvas.width;
  });

  function drawShip(x, y) {
    ctx.fillStyle = "#22d3ee";
    ctx.fillRect(x - 4, y - 12, 8, 6);
    ctx.fillStyle = "#38bdf8";
    ctx.fillRect(x - 10, y - 6, 20, 6);
    ctx.fillStyle = "#818cf8";
    ctx.fillRect(x - 16, y, 32, 6);
    // Thruster flame
    ctx.fillStyle = frame % 10 < 5 ? "#f97316" : "#facc15";
    ctx.fillRect(x - 3, y + 6, 6, 5);
  }

  function tick() {
    frame++;
    ctx.fillStyle = "#03060d";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Subtle arcade grid inside game
    ctx.strokeStyle = "rgba(34, 211, 238, 0.08)";
    for (let gx = 0; gx < canvas.width; gx += 32) {
      ctx.beginPath();
      ctx.moveTo(gx, 0);
      ctx.lineTo(gx, canvas.height);
      ctx.stroke();
    }

    if (frame % 26 === 0) spawnItem();

    if (playing) {
      if (keys.left) shipX -= 4.2;
      if (keys.right) shipX += 4.2;
    } else {
      // Attract mode autopilot: chase nearest star/gem
      const target = items.find((it) => it.type !== "bug");
      if (target) shipX += (target.x - shipX) * 0.08;
    }
    shipX = Math.max(shipW / 2, Math.min(canvas.width - shipW / 2, shipX));

    const shipY = canvas.height - 22;

    for (let i = items.length - 1; i >= 0; i--) {
      const it = items[i];
      it.y += it.vy;

      ctx.font = "15px monospace";
      ctx.textAlign = "center";
      if (it.type === "star") {
        ctx.fillStyle = "#facc15";
        ctx.fillText("★", it.x, it.y);
      } else if (it.type === "gem") {
        ctx.fillStyle = "#22d3ee";
        ctx.fillText("◆", it.x, it.y);
      } else {
        ctx.fillStyle = "#f43f5e";
        ctx.fillText("👾", it.x, it.y);
      }

      // Collision check
      if (Math.abs(it.x - shipX) < 18 && Math.abs(it.y - shipY) < 14) {
        items.splice(i, 1);
        if (playing) {
          if (it.type === "bug") {
            lives--;
            playTone(160, 0.16, "sawtooth");
            if (lives <= 0) {
              playing = false;
              statusEl.textContent = `GAME OVER · SCORE ${score}`;
              overlay.classList.remove("hidden");
            }
          } else {
            score += it.type === "gem" ? 25 : 10;
            scoreEl.textContent = score;
            playTone(it.type === "gem" ? 880 : 660, 0.07, "square");
            if (score > best) {
              best = score;
              bestEl.textContent = best;
              localStorage.setItem("bento_arcade_best", String(best));
            }
          }
        }
        continue;
      }

      if (it.y > canvas.height + 16) items.splice(i, 1);
    }

    drawShip(shipX, shipY);

    if (playing) {
      ctx.fillStyle = "#f43f5e";
      ctx.font = "12px monospace";
      ctx.textAlign = "left";
      ctx.fillText("♥".repeat(lives), 10, 18);
    }

    requestAnimationFrame(tick);
  }
  tick();
})();

// --- 4. Spotlight, Toast, Counters & GitHub Data ---
document.querySelectorAll("[data-spotlight]").forEach((card) => {
  card.addEventListener("mousemove", (e) => {
    const rect = card.getBoundingClientRect();
    card.style.setProperty("--mouse-x", `${e.clientX - rect.left}px`);
    card.style.setProperty("--mouse-y", `${e.clientY - rect.top}px`);
  });
});

function showToast(msg) {
  const toast = document.getElementById("toast");
  toast.textContent = msg;
  toast.classList.add("show");
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toast.classList.remove("show"), 2400);
}

function animateCount(el, target) {
  const duration = 650;
  const t0 = performance.now();
  function step(now) {
    const p = Math.min((now - t0) / duration, 1);
    const eased = 1 - Math.pow(1 - p, 3);
    el.textContent = Math.round(target * eased).toLocaleString();
    if (p < 1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}

async function loadProfile(username) {
  currentUsername = username.trim() || DEFAULT_USERNAME;
  document.getElementById("top-handle").textContent = `PLAYER 1 // @${currentUsername}`;

  try {
    const [userRes, reposRes] = await Promise.all([
      fetch(`https://api.github.com/users/${encodeURIComponent(currentUsername)}`),
      fetch(`https://api.github.com/users/${encodeURIComponent(currentUsername)}/repos?per_page=100&sort=updated`),
    ]);

    if (!userRes.ok) throw new Error(`Player "${currentUsername}" not found (${userRes.status})`);

    const user = await userRes.json();
    const repos = reposRes.ok ? await reposRes.json() : [];
    const nonForks = repos.filter((r) => !r.fork);

    renderProfile(user, nonForks);
    renderLanguages(nonForks);
    currentRepos = [...nonForks].sort(
      (a, b) => b.stargazers_count - a.stargazers_count || new Date(b.pushed_at) - new Date(a.pushed_at)
    );
    renderFilters(currentRepos);
    renderProjects(currentRepos.slice(0, 6));
  } catch (err) {
    showToast(err.message);
  }
}

function renderProfile(user, repos) {
  document.getElementById("avatar").src = user.avatar_url;
  document.getElementById("display-name").textContent = user.name || user.login;
  document.getElementById("bio-text").textContent =
    user.bio || "Crafting interactive web experiences, games & tools with JavaScript.";
  document.getElementById("location-pill").textContent = `📍 ${user.location || "Earth"}`;
  document.getElementById("github-link").href = user.html_url;

  const totalStars = repos.reduce((sum, r) => sum + r.stargazers_count, 0);
  const totalForks = repos.reduce((sum, r) => sum + r.forks_count, 0);

  const xp = user.public_repos * 25 + totalStars * 40 + user.followers * 30 + totalForks * 20;
  const level = Math.max(1, Math.floor(Math.sqrt(xp / 25)) + 1);
  const nextXp = Math.pow(level, 2) * 25;
  const prevXp = Math.pow(level - 1, 2) * 25;
  const progress = Math.min(100, Math.max(12, Math.round(((xp - prevXp) / Math.max(1, nextXp - prevXp)) * 100)));

  document.getElementById("lvl-badge").textContent = `LVL ${level}`;
  document.getElementById("xp-text").textContent = `XP ${xp.toLocaleString()}`;
  document.getElementById("xp-next").textContent = `${progress}% TO LVL ${level + 1}`;
  document.getElementById("xp-fill").style.width = `${progress}%`;

  animateCount(document.getElementById("stat-repos"), user.public_repos);
  animateCount(document.getElementById("stat-stars"), totalStars);
  animateCount(document.getElementById("stat-followers"), user.followers);
  animateCount(document.getElementById("stat-forks"), totalForks);
}

function renderLanguages(repos) {
  const counts = {};
  repos.forEach((r) => {
    if (r.language) counts[r.language] = (counts[r.language] || 0) + 1;
  });
  const sorted = Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 5);
  const total = sorted.reduce((acc, [, n]) => acc + n, 0) || 1;

  const bar = document.getElementById("lang-bar");
  const list = document.getElementById("lang-list");
  bar.innerHTML = "";
  list.innerHTML = "";

  if (!sorted.length) {
    list.innerHTML = `<li class="muted">No skills unlocked yet.</li>`;
    return;
  }

  sorted.forEach(([lang, count]) => {
    const pct = ((count / total) * 100).toFixed(1);
    const color = LANG_COLORS[lang] || "#94a3b8";

    const seg = document.createElement("span");
    seg.style.width = `${pct}%`;
    seg.style.background = color;
    bar.appendChild(seg);

    const li = document.createElement("li");
    li.innerHTML = `
      <span class="lang-name"><span class="lang-dot" style="background:${color}"></span>${lang}</span>
      <span class="mono muted">${pct}%</span>
    `;
    list.appendChild(li);
  });
}

function renderFilters(repos) {
  const langs = ["All", ...new Set(repos.map((r) => r.language).filter(Boolean))].slice(0, 6);
  const bar = document.getElementById("lang-filters");
  bar.innerHTML = "";

  langs.forEach((lang, idx) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `filter-btn ${idx === 0 ? "active" : ""}`;
    btn.textContent = lang;
    btn.addEventListener("click", () => {
      playTone(440, 0.04);
      bar.querySelectorAll(".filter-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      const filtered = lang === "All" ? currentRepos : currentRepos.filter((r) => r.language === lang);
      renderProjects(filtered.slice(0, 6));
    });
    bar.appendChild(btn);
  });
}

function renderProjects(repos) {
  const grid = document.getElementById("projects-grid");
  grid.innerHTML = "";

  if (!repos.length) {
    grid.innerHTML = `<p class="muted">No public quests found.</p>`;
    return;
  }

  repos.forEach((repo) => {
    const card = document.createElement("article");
    card.className = "repo-card";
    const color = LANG_COLORS[repo.language] || "#22d3ee";
    const rank = repo.stargazers_count >= 10 ? "S-RANK" : repo.stargazers_count >= 2 ? "A-RANK" : "QUEST";

    card.innerHTML = `
      <div>
        <div class="repo-head">
          <div class="repo-title">▸ ${repo.name}</div>
          <span class="rank-pill">${rank}</span>
        </div>
        <p class="repo-desc">${repo.description || "Open-source quest on GitHub."}</p>
      </div>
      <div class="repo-foot mono">
        <span><span class="lang-dot" style="display:inline-block;background:${color};margin-right:6px"></span>${repo.language || "Code"}</span>
        <span>★ ${repo.stargazers_count} · ⑂ ${repo.forks_count}</span>
      </div>
    `;
    card.addEventListener("click", () => {
      playTone(580, 0.05);
      openRepoModal(repo);
    });
    grid.appendChild(card);
  });
}

const repoModal = document.getElementById("repo-modal");
function openRepoModal(repo) {
  document.getElementById("modal-title").textContent = repo.name;
  document.getElementById("modal-desc").textContent = repo.description || "No description provided.";
  document.getElementById("modal-meta").textContent = `★ ${repo.stargazers_count} stars · ⑂ ${repo.forks_count} forks · ${repo.language || "Code"}`;
  document.getElementById("modal-link").href = repo.html_url;

  const demoLink = document.getElementById("modal-homepage");
  if (repo.homepage) {
    demoLink.href = repo.homepage;
    demoLink.hidden = false;
  } else {
    demoLink.hidden = true;
  }
  repoModal.showModal();
}

document.getElementById("close-modal").addEventListener("click", () => repoModal.close());
repoModal.addEventListener("click", (e) => {
  if (e.target === repoModal) repoModal.close();
});

function cycleAccent() {
  accentIdx = (accentIdx + 1) % ACCENTS.length;
  const next = ACCENTS[accentIdx];
  document.documentElement.setAttribute("data-accent", next);
  playTone(620, 0.06);
  showToast(`Neon theme: ${next.toUpperCase()}`);
}

function toggleOverdrive() {
  overdrive = !overdrive;
  playTone(overdrive ? 880 : 330, 0.12, "sawtooth");
  showToast(overdrive ? "⚡ OVERDRIVE MODE ENGAGED!" : "Overdrive disengaged");
}

document.getElementById("cycle-accent").addEventListener("click", cycleAccent);
document.getElementById("overdrive-btn").addEventListener("click", toggleOverdrive);
document.getElementById("toggle-sound").addEventListener("click", () => {
  soundEnabled = !soundEnabled;
  document.getElementById("sound-label").textContent = soundEnabled ? "🔊 SFX ON" : "🔇 SFX OFF";
  if (soundEnabled) playTone(660, 0.08);
});

document.getElementById("copy-profile").addEventListener("click", async () => {
  await navigator.clipboard.writeText(`@${currentUsername}`);
  playTone(540, 0.06);
  showToast(`Copied @${currentUsername}`);
});

document.getElementById("user-switch-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const val = document.getElementById("user-input").value.trim();
  if (val) loadProfile(val);
});

// Command Palette
const cmdModal = document.getElementById("cmd-modal");
const cmdInput = document.getElementById("cmd-input");
const cmdList = document.getElementById("cmd-list");

const COMMANDS = [
  { label: "Toggle Overdrive Mode", shortcut: "⚡", action: toggleOverdrive },
  { label: "Switch Neon Theme", shortcut: "🎨", action: cycleAccent },
  { label: "Open GitHub Profile", shortcut: "↗", action: () => window.open(`https://github.com/${currentUsername}`, "_blank") },
  { label: "Copy @username", shortcut: "⌘C", action: async () => { await navigator.clipboard.writeText(`@${currentUsername}`); showToast(`Copied @${currentUsername}`); } },
  { label: "Reload Live GitHub Data", shortcut: "↻", action: () => loadProfile(currentUsername) },
];

function renderCommands(filter = "") {
  const items = COMMANDS.filter((c) => c.label.toLowerCase().includes(filter.toLowerCase()));
  cmdList.innerHTML = "";
  items.forEach((cmd, i) => {
    const li = document.createElement("li");
    if (i === 0) li.classList.add("active");
    li.innerHTML = `<span>${cmd.label}</span><span class="mono muted">${cmd.shortcut}</span>`;
    li.addEventListener("click", () => {
      cmd.action();
      cmdModal.close();
    });
    cmdList.appendChild(li);
  });
}

function openCmd() {
  cmdInput.value = "";
  renderCommands();
  cmdModal.showModal();
  cmdInput.focus();
}

document.getElementById("open-cmd").addEventListener("click", openCmd);
cmdInput.addEventListener("input", (e) => renderCommands(e.target.value));
cmdModal.addEventListener("click", (e) => {
  if (e.target === cmdModal) cmdModal.close();
});

window.addEventListener("keydown", (e) => {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
    e.preventDefault();
    cmdModal.open ? cmdModal.close() : openCmd();
  }
});

loadProfile(currentUsername);
