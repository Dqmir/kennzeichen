const SETTINGS_STORAGE_KEY = "kfzTrainerSettings";

const DEFAULT_SETTINGS = {
  includeLrPlates: false,
  includeExPlates: false,
};

function loadSettings() {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    return raw ? { ...DEFAULT_SETTINGS, ...JSON.parse(raw) } : { ...DEFAULT_SETTINGS };
  } catch (error) {
    console.warn("Could not read settings from localStorage:", error);
    return { ...DEFAULT_SETTINGS };
  }
}

function saveSettings(settings) {
  try {
    localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch (error) {
    console.warn("Could not save settings to localStorage:", error);
  }
}

document.addEventListener("DOMContentLoaded", () => {
  const settings = loadSettings();
  const lrToggle = document.getElementById("toggle-lr-plates");
  const exToggle = document.getElementById("toggle-ex-plates");

  if (lrToggle) {
    lrToggle.checked = Boolean(settings.includeLrPlates);

    lrToggle.addEventListener("change", () => {
      const updated = loadSettings();
      updated.includeLrPlates = lrToggle.checked;
      saveSettings(updated);
    });
  }

  if (exToggle) {
    exToggle.checked = Boolean(settings.includeExPlates);

    exToggle.addEventListener("change", () => {
      const updated = loadSettings();
      updated.includeExPlates = exToggle.checked;
      saveSettings(updated);
    });
  }
});