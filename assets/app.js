const $ = (selector) => document.querySelector(selector);
const money = (value) => `£${Number(value || 0).toLocaleString("en-GB", { maximumFractionDigits: 0 })}`;
const today = () => new Date().toISOString().slice(0, 10);

const starter = (key) => ({
  key,
  owner: "Sol",
  planName: "Project GHOST",
  goalName: "2026 GHOST E-Teru",
  target: 2199,
  jobRate: 330,
  reserveTarget: 100,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
  jobs: [],
  boosts: [],
  wishlist: [
    { id: crypto.randomUUID(), name: "Register bike / Bosch app", cost: 0, done: false },
    { id: crypto.randomUUID(), name: "Film first ride edit", cost: 0, done: false },
    { id: crypto.randomUUID(), name: "Battery off when bike rack travelling", cost: 0, done: false }
  ],
  notes: "Rule 1: every paid website moves me closer to the GHOST.\nRule 2: no random spending from the GHOST pot.\nRule 3: battery off on the bike rack.\nRule 4: ride legal, ride safe, ride earned."
});

let state = starter(getStoredKey());
let saving = false;
let lastUnlocked = 0;

function getStoredKey() {
  let key = localStorage.getItem("ghost-sync-key");
  if (!key) {
    key = "ghost-" + Math.random().toString(36).slice(2, 8);
    localStorage.setItem("ghost-sync-key", key);
  }
  return key;
}

function cleanKey(raw) {
  return String(raw || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, "")
    .slice(0, 48);
}

function totals() {
  const paidJobs = state.jobs.filter((job) => job.status === "paid");
  const paid = paidJobs.reduce((sum, job) => sum + Number(job.amount || 0), 0);
  const boosts = state.boosts.reduce((sum, boost) => sum + Number(boost.amount || 0), 0);
  const total = paid + boosts;
  const target = Number(state.target || 0);
  const percent = target ? Math.min(100, (total / target) * 100) : 0;
  const websitesNeeded = Math.ceil(target / Number(state.jobRate || 330));
  const paidCount = paidJobs.length;
  return { paid, boosts, total, target, percent, websitesNeeded, paidCount };
}

function rankFor(percent) {
  if (percent >= 100) return "GHOST UNLOCKED";
  if (percent >= 85) return "Final Boss";
  if (percent >= 65) return "Turbo Hunter";
  if (percent >= 40) return "Battery Boss";
  if (percent >= 20) return "Trail Starter";
  return "Rookie Rider";
}

function statusLabel(status) {
  return {
    lead: "Lead",
    building: "Building",
    sent: "Sent invoice",
    paid: "Paid"
  }[status] || status;
}

function nextStatus(status) {
  return {
    lead: "building",
    building: "sent",
    sent: "paid",
    paid: "paid"
  }[status] || "lead";
}

function render() {
  const t = totals();
  $("#syncKeyInput").value = state.key;
  $("#goalLabel").textContent = state.goalName;
  $("#targetStat").textContent = money(state.target);
  $("#websitesNeeded").textContent = t.websitesNeeded;
  $("#percentStat").textContent = `${Math.floor(t.percent)}%`;
  $("#bankedAmount").textContent = money(t.total);
  $("#progressFill").style.width = `${t.percent}%`;
  $("#leftAmount").textContent = t.total >= t.target ? "Bike target hit" : `${money(t.target - t.total)} left`;
  $("#overAmount").textContent = t.total > t.target ? `${money(t.total - t.target)} over` : `Reserve goal: ${money(state.reserveTarget)}`;
  $("#paidCount").textContent = t.paidCount;
  $("#boostTotal").textContent = money(t.boosts);
  $("#nextMission").textContent = t.paidCount >= t.websitesNeeded ? "Bike day" : `Website ${t.paidCount + 1}`;
  $("#rankLabel").textContent = rankFor(t.percent);
  $("#notes").value = state.notes || "";
  $("#syncStatus").textContent = saving ? "Saving online…" : "Saved online";

  renderMissions(t);
  renderJobs();
  renderBoosts();
  renderWishlist();

  $("#goalNameInput").value = state.goalName;
  $("#targetInput").value = state.target;
  $("#jobRateInput").value = state.jobRate;
  $("#reserveTargetInput").value = state.reserveTarget;

  if (t.percent >= 100 && lastUnlocked < 100) {
    burstConfetti();
    toast("GHOST UNLOCKED. Bike day is officially possible.");
  }
  lastUnlocked = t.percent;
}

function renderMissions(t) {
  const list = $("#missionList");
  const missionNames = [
    "GHOST Quest Started",
    "Front Wheel Funded",
    "Halfway Beast Mode",
    "Battery Loading",
    "Trail Mode Activated",
    "Nearly There",
    "Bike Unlocked",
    "Ride Ready Reserve"
  ];

  const count = Math.max(7, t.websitesNeeded);
  list.innerHTML = Array.from({ length: count }, (_, i) => {
    const siteNumber = i + 1;
    const missionCash = siteNumber * Number(state.jobRate || 330);
    const done = t.total >= missionCash || t.paidCount >= siteNumber;
    const name = missionNames[i] || `Bonus Mission ${siteNumber}`;
    return `
      <div class="mission ${done ? "done" : ""}">
        <div class="badge">${done ? "✓" : siteNumber}</div>
        <div>
          <strong>${name}</strong>
          <p>${money(missionCash)} target • ${siteNumber} website${siteNumber === 1 ? "" : "s"}</p>
        </div>
        <b>${done ? "DONE" : "LOCKED"}</b>
      </div>
    `;
  }).join("");
}

function renderJobs() {
  const board = $("#jobBoard");
  const columns = ["lead", "building", "sent", "paid"];
  board.innerHTML = columns.map((status) => {
    const jobs = state.jobs.filter((job) => job.status === status);
    return `
      <div class="column">
        <h3>${statusLabel(status)} · ${jobs.length}</h3>
        ${jobs.map(jobCard).join("") || `<p class="empty">No jobs here yet.</p>`}
      </div>
    `;
  }).join("");

  board.querySelectorAll("[data-next]").forEach((button) => {
    button.addEventListener("click", () => {
      const job = state.jobs.find((item) => item.id === button.dataset.next);
      if (job) {
        job.status = nextStatus(job.status);
        if (job.status === "paid") burstConfetti();
        saveAndRender("Website moved forward.");
      }
    });
  });

  board.querySelectorAll("[data-delete]").forEach((button) => {
    button.addEventListener("click", () => {
      state.jobs = state.jobs.filter((item) => item.id !== button.dataset.delete);
      saveAndRender("Website removed.");
    });
  });
}

function jobCard(job) {
  return `
    <div class="job-card">
      ${job.status === "paid" ? `<span class="paid-chip">+${money(job.amount)}</span>` : ""}
      <h4>${escapeHtml(job.title)}</h4>
      <p>${job.client ? escapeHtml(job.client) + " • " : ""}${money(job.amount)} • ${job.date}</p>
      ${job.notes ? `<p>${escapeHtml(job.notes)}</p>` : ""}
      <div class="card-actions">
        ${job.status !== "paid" ? `<button data-next="${job.id}">Move to ${statusLabel(nextStatus(job.status))}</button>` : ""}
        <button data-delete="${job.id}">Delete</button>
      </div>
    </div>
  `;
}

function renderBoosts() {
  const list = $("#boostList");
  if (!state.boosts.length) {
    list.innerHTML = `<p class="empty">No boosts yet. Add birthday money, chores, or random extra cash.</p>`;
    return;
  }

  list.innerHTML = state.boosts.map((boost) => `
    <div class="boost-item">
      <span><strong>${escapeHtml(boost.title)}</strong><small>${boost.date}</small></span>
      <span>
        <b>${money(boost.amount)}</b>
        <button data-boost-delete="${boost.id}">×</button>
      </span>
    </div>
  `).join("");

  list.querySelectorAll("[data-boost-delete]").forEach((button) => {
    button.addEventListener("click", () => {
      state.boosts = state.boosts.filter((boost) => boost.id !== button.dataset.boostDelete);
      saveAndRender("Boost removed.");
    });
  });
}

function renderWishlist() {
  const list = $("#wishlist");
  list.innerHTML = state.wishlist.map((item) => `
    <div class="wish-item ${item.done ? "done" : ""}">
      <span><strong>${escapeHtml(item.name)}</strong><small>${item.cost ? money(item.cost) : "No cost"}</small></span>
      <span>
        <button data-wish-toggle="${item.id}">${item.done ? "Undo" : "Done"}</button>
        <button data-wish-delete="${item.id}">×</button>
      </span>
    </div>
  `).join("");

  list.querySelectorAll("[data-wish-toggle]").forEach((button) => {
    button.addEventListener("click", () => {
      const item = state.wishlist.find((wish) => wish.id === button.dataset.wishToggle);
      if (item) item.done = !item.done;
      saveAndRender("Checklist updated.");
    });
  });

  list.querySelectorAll("[data-wish-delete]").forEach((button) => {
    button.addEventListener("click", () => {
      state.wishlist = state.wishlist.filter((wish) => wish.id !== button.dataset.wishDelete);
      saveAndRender("Checklist item deleted.");
    });
  });
}

async function loadOnline(key = state.key) {
  const clean = cleanKey(key);
  if (clean.length < 4) {
    toast("Use a sync code with at least 4 letters/numbers.");
    return;
  }

  $("#syncStatus").textContent = "Loading online…";
  try {
    const res = await fetch(`/api/budget?key=${encodeURIComponent(clean)}`);
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Load failed");
    state = { ...starter(clean), ...data, key: clean };
    localStorage.setItem("ghost-sync-key", clean);
    $("#saveStamp").textContent = data.updatedAt ? `Loaded ${new Date(data.updatedAt).toLocaleString("en-GB")}` : "New online plan";
    toast("Online plan loaded.");
    render();
  } catch (error) {
    $("#syncStatus").textContent = "Offline preview";
    toast(`Could not load online: ${error.message}`);
    render();
  }
}

async function saveOnline() {
  saving = true;
  $("#syncStatus").textContent = "Saving online…";
  state.updatedAt = new Date().toISOString();

  try {
    const res = await fetch(`/api/budget?key=${encodeURIComponent(state.key)}`, {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(state)
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Save failed");
    state = data.budget;
    $("#saveStamp").textContent = `Saved ${new Date(data.savedAt).toLocaleString("en-GB")}`;
    $("#syncStatus").textContent = "Saved online";
  } catch (error) {
    $("#syncStatus").textContent = "Save failed";
    toast(`Online save failed: ${error.message}`);
  } finally {
    saving = false;
  }
}

async function saveAndRender(message) {
  render();
  await saveOnline();
  render();
  if (message) toast(message);
}

function toast(message) {
  const el = $("#toast");
  el.textContent = message;
  el.classList.add("show");
  clearTimeout(window.__toastTimer);
  window.__toastTimer = setTimeout(() => el.classList.remove("show"), 2600);
}

function escapeHtml(text) {
  return String(text).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  }[char]));
}

function burstConfetti() {
  const canvas = $("#confetti");
  const ctx = canvas.getContext("2d");
  const ratio = window.devicePixelRatio || 1;
  canvas.width = innerWidth * ratio;
  canvas.height = innerHeight * ratio;
  ctx.scale(ratio, ratio);

  const pieces = Array.from({ length: 110 }, () => ({
    x: innerWidth / 2,
    y: innerHeight * 0.26,
    vx: (Math.random() - 0.5) * 12,
    vy: Math.random() * -8 - 4,
    size: Math.random() * 7 + 3,
    life: 90 + Math.random() * 35,
    hue: [95, 175, 310, 45][Math.floor(Math.random() * 4)]
  }));

  let frame = 0;
  function animate() {
    frame++;
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    pieces.forEach((p) => {
      p.vy += 0.25;
      p.x += p.vx;
      p.y += p.vy;
      p.life--;
      ctx.globalAlpha = Math.max(0, p.life / 100);
      ctx.fillStyle = `hsl(${p.hue} 100% 62%)`;
      ctx.fillRect(p.x, p.y, p.size, p.size * 1.7);
    });

    if (frame < 130) requestAnimationFrame(animate);
    else ctx.clearRect(0, 0, innerWidth, innerHeight);
  }
  animate();
}

$("#jobForm").addEventListener("submit", (event) => {
  event.preventDefault();
  const form = new FormData(event.currentTarget);
  state.jobs.unshift({
    id: crypto.randomUUID(),
    title: form.get("title"),
    client: form.get("client"),
    amount: Number(form.get("amount") || state.jobRate),
    status: form.get("status"),
    date: today(),
    notes: form.get("notes")
  });
  event.currentTarget.reset();
  event.currentTarget.amount.value = state.jobRate;
  saveAndRender("Website mission added.");
});

$("#boostForm").addEventListener("submit", (event) => {
  event.preventDefault();
  const form = new FormData(event.currentTarget);
  state.boosts.unshift({
    id: crypto.randomUUID(),
    title: form.get("title"),
    amount: Number(form.get("amount") || 0),
    date: today()
  });
  event.currentTarget.reset();
  saveAndRender("Money boost added.");
});

$("#wishForm").addEventListener("submit", (event) => {
  event.preventDefault();
  const form = new FormData(event.currentTarget);
  const name = String(form.get("name") || "").trim();
  if (!name) return;
  state.wishlist.push({
    id: crypto.randomUUID(),
    name,
    cost: Number(form.get("cost") || 0),
    done: false
  });
  event.currentTarget.reset();
  saveAndRender("Checklist item added.");
});

$("#addQuickPaid").addEventListener("click", () => {
  const number = state.jobs.filter((job) => job.status === "paid").length + 1;
  state.jobs.unshift({
    id: crypto.randomUUID(),
    title: `Website ${number}`,
    client: "Paid client",
    amount: Number(state.jobRate || 330),
    status: "paid",
    date: today(),
    notes: "Quick add paid website."
  });
  burstConfetti();
  saveAndRender(`Website ${number} paid. GHOST fund boosted.`);
});

$("#openSettings").addEventListener("click", () => $("#settingsDialog").showModal());

$("#settingsForm").addEventListener("submit", (event) => {
  event.preventDefault();
  state.goalName = $("#goalNameInput").value || state.goalName;
  state.target = Number($("#targetInput").value || state.target);
  state.jobRate = Number($("#jobRateInput").value || state.jobRate);
  state.reserveTarget = Number($("#reserveTargetInput").value || state.reserveTarget);
  $("#settingsDialog").close();
  saveAndRender("Mission settings saved.");
});

$("#loadKeyBtn").addEventListener("click", () => loadOnline($("#syncKeyInput").value));

$("#newKeyBtn").addEventListener("click", () => {
  const key = "ghost-" + Math.random().toString(36).slice(2, 8);
  $("#syncKeyInput").value = key;
  state = starter(key);
  localStorage.setItem("ghost-sync-key", key);
  saveAndRender("New online save code created.");
});

$("#saveNotes").addEventListener("click", () => {
  state.notes = $("#notes").value;
  saveAndRender("Boss rules saved.");
});

$("#downloadBackup").addEventListener("click", () => {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `ghost-fund-backup-${state.key}.json`;
  a.click();
  URL.revokeObjectURL(a.href);
});

$("#resetDemo").addEventListener("click", () => {
  state.jobs = [
    { id: crypto.randomUUID(), title: "CreateCareMaintain refresh", client: "Michael", amount: 330, status: "paid", date: today(), notes: "Example paid website." },
    { id: crypto.randomUUID(), title: "Equine dentistry site", client: "Emil", amount: 330, status: "building", date: today(), notes: "Example current build." },
    { id: crypto.randomUUID(), title: "Event Wi‑Fi landing page", client: "Carys", amount: 330, status: "lead", date: today(), notes: "Example lead." }
  ];
  state.boosts = [{ id: crypto.randomUUID(), title: "Starter boost", amount: 25, date: today() }];
  saveAndRender("Starter demo loaded.");
});

window.addEventListener("resize", () => {
  const canvas = $("#confetti");
  canvas.width = innerWidth;
  canvas.height = innerHeight;
});

render();
loadOnline(state.key);
