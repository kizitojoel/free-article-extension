// Service worker: wires the toolbar click's alternative entry points
// (keyboard shortcut + context menus) to the primary unlock action.
// The popup handles the full chain UI; these entry points run the primary
// (archive.today newest) immediately for speed.

import {
  DEFAULT_MIRROR,
  archiveTodayUrl,
  isUnlockableUrl,
} from "./lib/services.js";

const CONTEXT_MENU_PAGE = "unlock-page";
const CONTEXT_MENU_LINK = "unlock-link";

async function getMirror() {
  const { mirror } = await chrome.storage.sync.get("mirror");
  return mirror || DEFAULT_MIRROR;
}

// Open the archive.today newest snapshot for `url` in a new tab next to `openerTabId`.
async function unlock(url, openerTabId) {
  if (!isUnlockableUrl(url)) {
    // Give the user a hint instead of silently doing nothing.
    if (openerTabId != null) {
      chrome.action.setBadgeText({ tabId: openerTabId, text: "n/a" });
      setTimeout(() => chrome.action.setBadgeText({ tabId: openerTabId, text: "" }), 2000);
    }
    return;
  }
  const mirror = await getMirror();
  await chrome.tabs.create({
    url: archiveTodayUrl(url, mirror),
    openerTabId: openerTabId ?? undefined,
  });
}

// --- Context menus ----------------------------------------------------------

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: CONTEXT_MENU_PAGE,
    title: "Unlock this article",
    contexts: ["page"],
  });
  chrome.contextMenus.create({
    id: CONTEXT_MENU_LINK,
    title: "Unlock linked article",
    contexts: ["link"],
  });
});

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === CONTEXT_MENU_LINK && info.linkUrl) {
    unlock(info.linkUrl, tab?.id);
  } else if (info.menuItemId === CONTEXT_MENU_PAGE) {
    unlock(info.pageUrl || tab?.url, tab?.id);
  }
});

// --- Keyboard shortcut ------------------------------------------------------

chrome.commands.onCommand.addListener(async (command) => {
  if (command !== "unlock-article") return;
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (tab) unlock(tab.url, tab.id);
});
