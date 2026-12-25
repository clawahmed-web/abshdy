// UI-only preferences; no credentials, messages or network requests.
export const AVATARS = Object.freeze(["robot", "orb", "fox", "cat", "turtle"]);
export const PALETTES = Object.freeze(["midnight", "graphite", "violet"]);
export const WORKSPACE_VIEWS = Object.freeze(["home", "chat", "library", "studio", "sandbox", "admin"]);
const allowed = (value, choices) => choices.includes(value) ? value : choices[0];
export function workspacePreferences(input) {
  const data = input && typeof input === "object" ? input : {};
  return {
    avatar: allowed(data.avatar, AVATARS),
    palette: allowed(data.palette, PALETTES),
    motion: typeof data.motion === "boolean" ? data.motion : true
  };
}
export function workspaceStatus({ authenticated, online, modelCount, busy }) {
  if (!authenticated) return "locked";
  if (busy) return "thinking";
  if (online !== true) return "offline";
  return Number.isInteger(modelCount) && modelCount > 0 ? "ready" : "noModel";
}
export function workspaceView(value, owner) {
  return WORKSPACE_VIEWS.includes(value) && (value !== "admin" || owner === true) ? value : "home";
}
export function safeReadPreferences(storage) {
  try { return workspacePreferences(JSON.parse(storage.getItem("abshdy.workspace.ui") || "{}")); }
  catch { return workspacePreferences({}); }
}
export function safeSavePreferences(storage, preferences) {
  try { storage.setItem("abshdy.workspace.ui", JSON.stringify(workspacePreferences(preferences))); return true; }
  catch { return false; }
}
