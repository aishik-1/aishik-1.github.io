import * as THREE from "three";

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
};

let currentRepos = [];
let currentUsername = new URLSearchParams(window.location.search).get("user") || DEFAULT_USERNAME;
let prismHigh = true;

// --- 1. Three.js Realistic 3D Atmospheric Alpine Lake & Prism Horizon ---
const canvas = document.getElementById("three-scene");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x040509);
scene.fog = new THREE.FogExp2(0x060810, 0.016);

const camera = new THREE.PerspectiveCamera(52, window.innerWidth / window.innerHeight, 0.1, 300);
camera.position.set(0, 6.5, 34);

// Lighting matching the PFP: Warm Crimson-Amber left + Electric Cobalt-Blue right + Moonlight
const ambientLight = new THREE.AmbientLight(0x1a1e2e, 1.1);
scene.add(ambientLight);

const warmLight = new THREE.DirectionalLight(0xff5a1f, 2.8);
warmLight.position.set(-28, 18, -32);
scene.add(warmLight);

const coolLight = new THREE.DirectionalLight(0x3b82f6, 2.8);
coolLight.position.set(28, 18, -32);
scene.add(coolLight);

const rimLight = new THREE.PointLight(0xffffff, 24, 90, 1.4);
rimLight.position.set(0, 14, -40);
scene.add(rimLight);

// Procedural Mountain Range (Multi-octave noise)
function ridgeNoise(x, z) {
  const n1 = Math.sin(x * 0.08) * Math.cos(z * 0.08);
  const n2 = Math.sin(x * 0.19 + 1.4) * Math.sin(z * 0.17 + 0.8) * 0.5;
  const n3 = Math.cos(x * 0.41 - z * 0.33) * 0.22;
  const ridge = 1 - Math.abs(n1 + n2 * 0.6);
  return Math.pow(Math.max(0, ridge), 1.6) * 18 + n3 * 4;
}

const terrainGeo = new THREE.PlaneGeometry(180, 120, 150, 110);
terrainGeo.rotateX(-Math.PI / 2);
const pos = terrainGeo.attributes.position;
for (let i = 0; i < pos.count; i++) {
  const x = pos.getX(i);
  const z = pos.getZ(i);
  // Keep foreground open for the lake, rise into realistic peaks in the distance
  const distFactor = THREE.MathUtils.smoothstep(-z, -10, 48);
  const valley = THREE.MathUtils.smoothstep(Math.abs(x), 4, 42);
  const height = ridgeNoise(x, z) * distFactor * (0.35 + valley * 0.85) - 1.2;
  pos.setY(i, height);
}
terrainGeo.computeVertexNormals();

const terrainMat = new THREE.MeshStandardMaterial({
  color: 0x10131c,
  roughness: 0.88,
  metalness: 0.15,
  flatShading: false,
});
const terrain = new THREE.Mesh(terrainGeo, terrainMat);
terrain.position.set(0, 0, -24);
scene.add(terrain);

// Realistic Reflective Water Surface with Dynamic Vertex Ripples
const waterGeo = new THREE.PlaneGeometry(180, 110, 120, 80);
waterGeo.rotateX(-Math.PI / 2);
const waterMat = new THREE.MeshStandardMaterial({
  color: 0x050912,
  roughness: 0.12,
  metalness: 0.92,
});
const water = new THREE.Mesh(waterGeo, waterMat);
water.position.set(0, 0.2, 8);
scene.add(water);
const waterPos = waterGeo.attributes.position;
const baseWaterZ = new Float32Array(waterPos.count);
for (let i = 0; i < waterPos.count; i++) baseWaterZ[i] = waterPos.getZ(i);

// Volumetric Chromatic Prism Light Pillars (Matching PFP)
function createPrismCurtain(color, x, scaleX) {
  const geo = new THREE.PlaneGeometry(scaleX, 42, 1, 1);
  const mat = new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity: 0.16,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(x, 18, -55);
  return mesh;
}

const warmCurtain = createPrismCurtain(0xff4d1c, -12, 24);
const coreCurtain = createPrismCurtain(0xffffff, 0, 10);
const coolCurtain = createPrismCurtain(0x2563eb, 12, 24);
scene.add(warmCurtain, coreCurtain, coolCurtain);

// Realistic Starfield & Atmospheric Mist Particles
const starCount = 900;
const starGeo = new THREE.BufferGeometry();
const starPositions = new Float32Array(starCount * 3);
for (let i = 0; i < starCount; i++) {
  starPositions[i * 3] = (Math.random() - 0.5) * 200;
  starPositions[i * 3 + 1] = Math.random() * 65 + 4;
  starPositions[i * 3 + 2] = -Math.random() * 110 - 10;
}
starGeo.setAttribute("position", new THREE.BufferAttribute(starPositions, 3));
const starMat = new THREE.PointsMaterial({
  color: 0xe2e8f0,
  size: 0.24,
  transparent: true,
  opacity: 0.75,
});
const stars = new THREE.Points(starGeo, starMat);
scene.add(stars);

// Mouse Parallax
const mouse = { x: 0, y: 0, targetX: 0, targetY: 0 };
window.addEventListener("mousemove", (e) => {
  mouse.targetX = (e.clientX / window.innerWidth - 0.5) * 2;
  mouse.targetY = (e.clientY / window.innerHeight - 0.5) * 2;
});

window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

const clock = new THREE.Clock();
function animate3D() {
  const t = clock.getElapsedTime();

  // Smooth camera parallax + subtle breathing drift
  mouse.x += (mouse.targetX - mouse.x) * 0.04;
  mouse.y += (mouse.targetY - mouse.y) * 0.04;
  camera.position.x = mouse.x * 4.5 + Math.sin(t * 0.18) * 1.2;
  camera.position.y = 6.5 - mouse.y * 1.6 + Math.cos(t * 0.22) * 0.25;
  camera.lookAt(0, 4.2, -24);

  // Subtle realistic water ripples
  for (let i = 0; i < waterPos.count; i++) {
    const x = waterPos.getX(i);
    const z = baseWaterZ[i];
    const wave =
      Math.sin(x * 0.25 + t * 1.1) * 0.09 +
      Math.cos(z * 0.35 + t * 0.85) * 0.07;
    waterPos.setY(i, wave);
  }
  waterPos.needsUpdate = true;
  waterGeo.computeVertexNormals();

  // Subtle prism aurora shimmer
  const mult = prismHigh ? 1 : 0.45;
  warmCurtain.material.opacity = (0.14 + Math.sin(t * 0.8) * 0.04) * mult;
  coolCurtain.material.opacity = (0.14 + Math.cos(t * 0.7) * 0.04) * mult;
  coreCurtain.material.opacity = (0.09 + Math.sin(t * 1.1) * 0.03) * mult;

  stars.rotation.y = t * 0.004;

  renderer.render(scene, camera);
  requestAnimationFrame(animate3D);
}
animate3D();

// --- 2. UI Spotlight, Toast & GitHub Data ---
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

const PRIORITY_REPOS = ["BhashaBridge", "Jumbo-Typer-Pro", "Bio-Trail", "Tech-Verse"];

function sortRepos(repos) {
  return [...repos].sort((a, b) => {
    const ia = PRIORITY_REPOS.indexOf(a.name);
    const ib = PRIORITY_REPOS.indexOf(b.name);
    if (ia !== -1 && ib !== -1) return ia - ib;
    if (ia !== -1) return -1;
    if (ib !== -1) return 1;
    return b.stargazers_count - a.stargazers_count || new Date(b.pushed_at) - new Date(a.pushed_at);
  });
}

async function loadProfile(username) {
  currentUsername = username.trim() || DEFAULT_USERNAME;
  document.getElementById("top-handle").textContent = currentUsername;

  try {
    const [userRes, reposRes] = await Promise.all([
      fetch(`https://api.github.com/users/${encodeURIComponent(currentUsername)}`),
      fetch(`https://api.github.com/users/${encodeURIComponent(currentUsername)}/repos?per_page=100&sort=updated`),
    ]);

    if (!userRes.ok) throw new Error(`User "${currentUsername}" not found (${userRes.status})`);

    const user = await userRes.json();
    const repos = reposRes.ok ? await reposRes.json() : [];
    const nonForks = repos.filter((r) => !r.fork);

    renderProfile(user, nonForks);
    renderLanguages(nonForks);
    currentRepos = sortRepos(nonForks);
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
    user.bio || "Building atmospheric, modern web experiences and intelligent tools.";
  document.getElementById("location-pill").textContent = user.location || "India · IST";
  document.getElementById("github-link").href = user.html_url;

  const totalStars = repos.reduce((sum, r) => sum + r.stargazers_count, 0);
  const totalForks = repos.reduce((sum, r) => sum + r.forks_count, 0);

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
    list.innerHTML = `<li class="muted">No language data available.</li>`;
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
    grid.innerHTML = `<p class="muted">No public repositories found.</p>`;
    return;
  }

  repos.forEach((repo) => {
    const card = document.createElement("article");
    card.className = "repo-card";
    const color = LANG_COLORS[repo.language] || "#38bdf8";
    card.innerHTML = `
      <div>
        <div class="repo-title">${repo.name}</div>
        <p class="repo-desc">${repo.description || "Open-source project on GitHub."}</p>
      </div>
      <div class="repo-foot mono">
        <span><span class="lang-dot" style="display:inline-block;background:${color};margin-right:6px"></span>${repo.language || "Code"}</span>
        <span>★ ${repo.stargazers_count} · ⑂ ${repo.forks_count}</span>
      </div>
    `;
    card.addEventListener("click", () => openRepoModal(repo));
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

// Controls
const mainHud = document.getElementById("main-hud");
const hudLabel = document.getElementById("hud-label");
document.getElementById("toggle-hud").addEventListener("click", () => {
  const hidden = mainHud.classList.toggle("hud-hidden");
  hudLabel.textContent = hidden ? "Show UI" : "Hide UI";
});

const prismBtn = document.getElementById("toggle-aurora");
prismBtn.addEventListener("click", () => {
  prismHigh = !prismHigh;
  prismBtn.textContent = `Prism Light: ${prismHigh ? "High" : "Subtle"}`;
});

document.getElementById("reset-cam").addEventListener("click", () => {
  mouse.targetX = 0;
  mouse.targetY = 0;
  showToast("Camera centered");
});

document.getElementById("copy-profile").addEventListener("click", async () => {
  await navigator.clipboard.writeText(`@${currentUsername}`);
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
  { label: "Toggle UI Overlay (View 3D Scenery)", shortcut: "H", action: () => document.getElementById("toggle-hud").click() },
  { label: "Toggle Prism Light Intensity", shortcut: "P", action: () => prismBtn.click() },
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
