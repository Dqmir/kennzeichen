const SETTINGS_STORAGE_KEY = "kfzTrainerSettings";

const DEFAULT_SETTINGS = {
  language: "de",
  includeLrPlates: false,
  includeExPlates: false,
  includeHsPlates: false,
};

/* const SETTINGS_PAGE_TEXT = {
  de: {
    pageTitle: "Einstellungen",
    language: "Sprache",
    lrPlates: "Bundeslandregierungen kennzeichen aktivieren",
    exPlates: "Bundesweit KFZ-Kennzeichen aktivieren",
  },
  en: {
    pageTitle: "Settings",
    language: "Language",
    lrPlates: "Enable state government plates",
    exPlates: "Enable countrywide plates",
  },
  fr: {
    pageTitle: "Paramètres",
    language: "Langue",
    lrPlates: "Activer les plaques de les États fédérés",
    exPlates: "Activer les plaques nationales ",
  },
  es: {
    pageTitle: "Ajustes",
    language: "Idioma",
    lrPlates: "Activar matrículas de los estados federados",
    exPlates: "Activar matrículas de ámbito nacional",
  },
}; */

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

/* function applySettingsPageTranslations(lang) {
  const dict = SETTINGS_PAGE_TEXT[lang] || SETTINGS_PAGE_TEXT.de;

  const langLabel = document.getElementById("setting-lang-label");
  const lrLabel = document.getElementById("setting-lr-label");
  const exLabel = document.getElementById("setting-ex-label");
  const subtitleEl = document.querySelector(".titleDesktopDiv .subtitle, .subtitle");

  if (langLabel) langLabel.textContent = dict.language;
  if (lrLabel) lrLabel.textContent = dict.lrPlates;
  if (exLabel) exLabel.textContent = dict.exPlates;
  if (subtitleEl) subtitleEl.textContent = dict.pageTitle;
} */

document.addEventListener("DOMContentLoaded", () => {
  const settings = loadSettings();

 /* // 1. Language Dropdown Setup
  const dropdown = document.getElementById("language-dropdown");
  const trigger = document.getElementById("language-trigger");
  const selectedDisplay = document.getElementById("selected-language-display");
  const options = document.querySelectorAll("#language-options .custom-option");

  function setSelectedLanguage(langCode, persist = true) {
    let matchedOption = Array.from(options).find((opt) => opt.dataset.value === langCode);
    if (!matchedOption) {
      matchedOption = options[0];
      langCode = matchedOption.dataset.value;
    }

    selectedDisplay.innerHTML = matchedOption.innerHTML;

    options.forEach((opt) => {
      const isSelected = opt.dataset.value === langCode;
      opt.classList.toggle("selected", isSelected);
      opt.setAttribute("aria-selected", isSelected ? "true" : "false");
    });

    applySettingsPageTranslations(langCode);

    if (persist) {
      const updated = loadSettings();
      updated.language = langCode;
      saveSettings(updated);
    }
  }

  if (dropdown && trigger && options.length > 0) {
    setSelectedLanguage(settings.language || "de", false);

    trigger.addEventListener("click", (e) => {
      e.stopPropagation();
      const isOpen = dropdown.classList.toggle("open");
      dropdown.setAttribute("aria-expanded", isOpen ? "true" : "false");
    });

    options.forEach((option) => {
      option.addEventListener("click", (e) => {
        e.stopPropagation();
        setSelectedLanguage(option.dataset.value, true);
        dropdown.classList.remove("open");
        dropdown.setAttribute("aria-expanded", "false");
      });
    });

    document.addEventListener("click", () => {
      dropdown.classList.remove("open");
      dropdown.setAttribute("aria-expanded", "false");
    });

    dropdown.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        dropdown.classList.remove("open");
        dropdown.setAttribute("aria-expanded", "false");
      } else if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        const isOpen = dropdown.classList.toggle("open");
        dropdown.setAttribute("aria-expanded", isOpen ? "true" : "false");
      }
    });
  } */

  // 2. Existing Toggles
  const lrToggle = document.getElementById("toggle-lr-plates");
  const exToggle = document.getElementById("toggle-ex-plates");
  const hsToggle = document.getElementById("toggle-hs-plates");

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

  if (hsToggle) {
    hsToggle.checked = Boolean(settings.includeHsPlates);
    hsToggle.addEventListener("change", () => {
      const updated = loadSettings();
      updated.includeHsPlates = hsToggle.checked;
      saveSettings(updated);
    });
  }
});