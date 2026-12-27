/**
 * Interactive Bento GitHub Portfolio
 * Set DEFAULT_USERNAME to your own GitHub handle before deploying to <username>.github.io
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
let currentRepos = [];
let currentUsername = new URLSearchParams(window.location.search).get("user") || DEFAULT_USERNAME;

// 1. Mouse-tracking spotlight on all Bento cards
document.querySelectorAll("[data-spotlight]").forEach((card) => {
  card.addEventListener("mousemove", (e) => {
    const rect = card.getBoundingClientRect();
    card.style.setProperty("--mouse-x", `${e.clientX - rect.left}px`);
    card.style.setProperty("--mouse-y", `${e.clientY - rect.top}px`);
  });
});

// 2. Toast helper
function showToast(msg) {
  const toast = document.getElementById("toast");
  toast.textContent = msg;
  toast.classList.add("show");
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toast.classList.remove("show"), 2400);
}

// 3. Animated number counter
function animateCount(el, target) {
  const start = 0;
  const duration = 650;
  const t0 = performance.now();
  function step(now) {
    const p = Math.min((now - t0) / duration, 1);
    const eased = 1 - Math.pow(1 - p, 3);
    el.textContent = Math.round(start + (target - start) * eased).toLocaleString();
    if (p < 1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}

// 4. Fetch and render GitHub profile + repos
async function loadProfile(username) {
  currentUsername = username.trim() || DEFAULT_USERNAME;
  document.getElementById("top-handle").textContent = `@${currentUsername}`;

  try {
    const [userRes, reposRes] = await Promise.all([
      fetch(`https://api.github.com/users/${encodeURIComponent(currentUsername)}`),
      fetch(`https://api.github.com/users/${encodeURIComponent(currentUsername)}/repos?per_page=100&sort=updated`),
    ]);

    if (!userRes.ok) throw new Error(`GitHub user "${currentUsername}" not found (${userRes.status})`);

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
    user.bio || "Building modern web experiences & open-source tools with JavaScript.";
  document.getElementById("location-pill").textContent = `📍 ${user.location || "Earth"}`;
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
    seg.title = `${lang}: ${pct}%`;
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

// 5. Repo Modal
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

// 6. Accent Theme Switcher
function cycleAccent() {
  accentIdx = (accentIdx + 1) % ACCENTS.length;
  const next = ACCENTS[accentIdx];
  document.documentElement.setAttribute("data-accent", next);
  showToast(`Accent switched to ${next}`);
}
document.getElementById("cycle-accent").addEventListener("click", cycleAccent);

// 7. Copy Handle & User Switcher
document.getElementById("copy-profile").addEventListener("click", async () => {
  await navigator.clipboard.writeText(`@${currentUsername}`);
  showToast(`Copied @${currentUsername}`);
});

document.getElementById("user-switch-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const val = document.getElementById("user-input").value.trim();
  if (val) loadProfile(val);
});

// 8. Command Palette (Cmd+K / Ctrl+K)
const cmdModal = document.getElementById("cmd-modal");
const cmdInput = document.getElementById("cmd-input");
const cmdList = document.getElementById("cmd-list");

const COMMANDS = [
  { label: "Open GitHub Profile", shortcut: "↗", action: () => window.open(`https://github.com/${currentUsername}`, "_blank") },
  { label: "Copy @username", shortcut: "⌘C", action: async () => { await navigator.clipboard.writeText(`@${currentUsername}`); showToast(`Copied @${currentUsername}`); } },
  { label: "Switch Accent Color", shortcut: "🎨", action: cycleAccent },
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

// Boot
loadProfile(currentUsername);
