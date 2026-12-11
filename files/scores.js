/* Shared best-score helper:
   - hs active: tracks & saves its own scores for Deutschland and any Bundesland that has historic (hs) plates.
     Bundesländer in BUNDESLAENDER_WITHOUT_HS stay on their default base key (and are not altered by hs).
   - lr or ex active (without effective hs): only tracks & saves scores for Deutschland; Bundesländer do not save new scores. */

const KFZ_SETTINGS_KEY = "kfzTrainerSettings";
const KFZ_SCORES_KEY = "kfzBestScores";

// Add or remove Bundesländer here that have no historic (hs) plates
const BUNDESLAENDER_WITHOUT_HS = [
  "Berlin",
  "Bremen",
  "Hamburg",
  "Saarland",
];

function getTrainerSettings() {
  let includeLr = false;
  let includeEx = false;
  let includeHs = false;

  try {
    const raw = localStorage.getItem(KFZ_SETTINGS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      includeLr = Boolean(parsed.includeLrPlates);
      includeEx = Boolean(parsed.includeExPlates);
      includeHs = Boolean(parsed.includeHsPlates);
    }
  } catch (e) {
    console.warn("Could not read settings:", e);
  }

  return { includeLr, includeEx, includeHs };
}

function regionHasHistoricPlates(cleanRegion) {
  const lower = cleanRegion.toLowerCase();
  return !BUNDESLAENDER_WITHOUT_HS.some((state) => state.toLowerCase() === lower);
}

function getActiveScoreKey(regionKey) {
  const cleanRegion =
    regionKey && regionKey.trim() ? regionKey.trim() : "Deutschland";
  const { includeLr, includeEx, includeHs } = getTrainerSettings();

  if (cleanRegion.toLowerCase() === "deutschland") {
    if (!includeLr && !includeEx && !includeHs) {
      return cleanRegion;
    }
    return `${cleanRegion}__lr${includeLr ? 1 : 0}_ex${includeEx ? 1 : 0}_hs${includeHs ? 1 : 0}`;
  }

  // Only scope to __hs1 if hs is active AND this Bundesland is not in BUNDESLAENDER_WITHOUT_HS
  const effectiveHs = includeHs && regionHasHistoricPlates(cleanRegion);
  if (effectiveHs) {
    return `${cleanRegion}__hs1`;
  }

  return cleanRegion;
}

function getAllBestScores() {
  try {
    const raw = localStorage.getItem(KFZ_SCORES_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch (e) {
    console.warn("Could not read best scores:", e);
    return {};
  }
}

function getBestScoreForRegion(regionKey) {
  const scores = getAllBestScores();
  return scores[getActiveScoreKey(regionKey)] || null;
}

function saveBestScoreForRegion(regionKey, points, fixedTotal) {
  if (!fixedTotal || fixedTotal <= 0) return;

  const cleanRegion =
    regionKey && regionKey.trim() ? regionKey.trim() : "Deutschland";
  const isDeutschland = cleanRegion.toLowerCase() === "deutschland";
  const { includeLr, includeEx, includeHs } = getTrainerSettings();

  const effectiveHs = includeHs && regionHasHistoricPlates(cleanRegion);

  // If lr or ex is active on a Bundesland without effective hs, do not save new scores
  if (!isDeutschland && !effectiveHs && (includeLr || includeEx)) {
    return;
  }

  const scoreKey = getActiveScoreKey(cleanRegion);
  const percentage = Number(((points / fixedTotal) * 100).toFixed(2));
  const scores = getAllBestScores();
  const currentBest = scores[scoreKey];

  const isBetter =
    !currentBest ||
    percentage > currentBest.bestPercentage ||
    (percentage === currentBest.bestPercentage &&
      points > currentBest.bestPoints) ||
    (percentage === currentBest.bestPercentage &&
      fixedTotal > currentBest.bestTotal);

  if (isBetter) {
    scores[scoreKey] = {
      bestPoints: points,
      bestTotal: fixedTotal,
      bestPercentage: percentage,
    };

    try {
      localStorage.setItem(KFZ_SCORES_KEY, JSON.stringify(scores));
    } catch (e) {
      console.warn("Could not save best score:", e);
    }
  }
}

function clearAllBestScores() {
  try {
    localStorage.removeItem(KFZ_SCORES_KEY);
  } catch (e) {
    console.warn("Could not clear best scores from localStorage:", e);
  }
}