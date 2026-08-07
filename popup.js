import {
  MIRRORS,
  DEFAULT_MIRROR,
  CHAIN,
  isUnlockableUrl,
  isMedium,
  archiveTodayUrl,
  archiveNowUrl,
  waybackFallbackUrl,
  waybackAvailable,
  freediumUrl,
  twelveFtUrl,
} from "./lib/services.js";

const urlEl = document.getElementById("current-url");
const servicesEl = document.getElementById("services");
const archiveNowBtn = document.getElementById("archive-now");
const mirrorSel = document.getElementById("mirror");

let currentUrl = null;
let mirror = DEFAULT_MIRROR;

function openTab(url) {
  chrome.tabs.create({ url });
  window.close();
}

// Resolve a chain entry to its target URL and open it. Wayback is async
// (availability check first); everything else is a synchronous builder.
async function runService(kind, btn) {
  switch (kind) {
    case "archive-today":
      return openTab(archiveTodayUrl(currentUrl, mirror));
    case "wayback": {
      btn.disabled = true;
      const snap = await waybackAvailable(currentUrl);
      return openTab(snap || waybackFallbackUrl(currentUrl));
    }
    case "freedium":
      return openTab(freediumUrl(currentUrl));
    case "twelveft":
      return openTab(twelveFtUrl(currentUrl));
  }
}

function renderServices() {
  servicesEl.innerHTML = "";
  const medium = isMedium(currentUrl);
  const visible = CHAIN.filter((s) => !s.mediumOnly || medium);

  visible.forEach((s, i) => {
    const btn = document.createElement("button");
    btn.className = "btn" + (i === 0 ? " btn-primary" : "");
    btn.innerHTML = `${s.label}<span class="sub">${s.hint}</span>`;
    btn.addEventListener("click", () => runService(s.kind, btn));
    servicesEl.appendChild(btn);
  });
}

function renderMirrors() {
  mirrorSel.innerHTML = "";
  MIRRORS.forEach((m) => {
    const opt = document.createElement("option");
    opt.value = m;
    opt.textContent = m;
    if (m === mirror) opt.selected = true;
    mirrorSel.appendChild(opt);
  });
}

mirrorSel.addEventListener("change", () => {
  mirror = mirrorSel.value;
  chrome.storage.sync.set({ mirror });
});

archiveNowBtn.addEventListener("click", () => {
  if (currentUrl) openTab(archiveNowUrl(currentUrl, mirror));
});

async function init() {
  const { mirror: stored } = await chrome.storage.sync.get("mirror");
  mirror = stored || DEFAULT_MIRROR;
  renderMirrors();

  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  currentUrl = tab?.url || null;
  urlEl.textContent = currentUrl || "No active tab";
  urlEl.title = currentUrl || "";

  if (!isUnlockableUrl(currentUrl)) {
    servicesEl.innerHTML =
      '<p class="disabled-note">This page can\'t be unlocked (not an http/https article, or already an archive).</p>';
    archiveNowBtn.disabled = true;
    return;
  }
  renderServices();
}

init();
