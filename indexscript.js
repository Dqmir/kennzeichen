// Initial definitions, setting mapImage2 as default (75%)
let mapImage = document.getElementById("mapImage1");
const areas = document.querySelectorAll("area");

// Simple if function to detect the width and update the id of the map image
function updateMapImage() {
  const width = window.innerWidth;

  if (width <= 500) {
    mapImage = document.getElementById("mapImage4");
  } else if (width > 500 && width < 768) {
    mapImage = document.getElementById("mapImage3");
  } else if (width >= 768 && width < 1024) {
    mapImage = document.getElementById("mapImage3");
  } else if (width >= 1024 && width <= 1536) {
    mapImage = document.getElementById("mapImage2");
  } else {
    mapImage = document.getElementById("mapImage1");
  }

  requestAnimationFrame(renderStateScoreBadges);
}

// Font loader
const loadCustomFont = async () => {
  const font = new FontFace("platefont", "url(fonts/EuroPlate.ttf)");
  await font.load();
  document.fonts.add(font);
};

// Re-render badges as soon as any map image finishes loading
document.querySelectorAll("#mapImage1, #mapImage2, #mapImage3, #mapImage4").forEach((img) => {
  img.addEventListener("load", renderStateScoreBadges);
});

// Initial call to the function
updateMapImage();
window.addEventListener("load", () => {
  renderStateScoreBadges();
  updateHistoricModeIndicator();
});

// Event listeners for the position and click of the cursor
window.addEventListener("resize", () => {
  updateMapImage();
  renderStateScoreBadges();
});

window.addEventListener("pageshow", () => {
  renderStateScoreBadges();
  updateHistoricModeIndicator();
});

document.addEventListener("visibilitychange", () => {
  if (!document.hidden) {
    renderStateScoreBadges();
    updateHistoricModeIndicator();
  }
});

window.addEventListener("storage", (event) => {
  if (event.key === KFZ_SETTINGS_KEY || event.key === KFZ_SCORES_KEY) {
    renderStateScoreBadges();
    updateHistoricModeIndicator();
  }
});

areas.forEach((area) => {
  area.addEventListener("mouseover", function () {
    mapImage.src = area.getAttribute("data-hover");
  });

  area.addEventListener("mouseout", function () {
    mapImage.src = "images/maps/de.png";
  });

  area.addEventListener("click", function (event) {
    event.preventDefault();
    window.location.href = area.href;
  });
});

// Function to open the subpage
function openSubpage(area) {
  window.location.href = "subpages/game/deutschland.html?area=" + encodeURIComponent(area);
}

// Best scores widget
const ALL_STATES_REGION_KEY = "Deutschland";
const ALL_STATES_LABEL = "Alle Bundesländer";

// Colouring of the badges from red to green
function getScoreBadgeColor(percentage, saturation = 100, lightness = 50) {
  const bounded = Math.min(100, Math.max(0, percentage));
  const hue = Math.round((bounded / 100) * 120);
  return `hsl(${hue}, ${saturation}%, ${lightness}%)`;
}

// Initialization of the badges
function createScoreBadgeElement(labelText, stateName, record, includeLabelPrefix = false) {
  const badge = document.createElement("button");
  badge.type = "button";
  badge.dataset.stateName = stateName;

  badge.className = includeLabelPrefix
    ? "state-score-badge all-states-score-badge"
    : "state-score-badge";

  badge.title = record
    ? `${labelText}: ${record.bestPercentage.toFixed(1)}% (${record.bestPoints}/${record.bestTotal})`
    : `${labelText}: Noch kein Score`;

  if (record) {
    const pct = Number(record.bestPercentage);
    badge.textContent = includeLabelPrefix
      ? `${labelText}: ${Math.round(pct)}%`
      : `${Math.round(pct)}%`;
    badge.style.backgroundColor = getScoreBadgeColor(pct);
    badge.style.color = "#ffffff";
    badge.style.borderColor = "rgba(255, 255, 255, 0.85)";
  } else {
    badge.textContent = includeLabelPrefix ? `${labelText}: –` : "–";
    badge.style.backgroundColor = "rgba(30, 30, 30, 0.85)";
    badge.style.color = "#cccccc";
    badge.style.borderColor = "rgba(255, 255, 255, 0.35)";
  }

  badge.style.pointerEvents = "auto";
  badge.style.cursor = "pointer";
  badge.style.zIndex = "25";

  const goToState = (event) => {
    event.preventDefault();
    event.stopPropagation();
    if (stateName) {
      openSubpage(stateName);
    }
  };

  badge.addEventListener("pointerdown", goToState);
  badge.addEventListener("click", goToState);

  return badge;
}

// Bundesland checker: extract exact ?area= parameter first so keys match app.js 1:1
function extractAreaStateName(areaEl) {
  const hrefAttr = areaEl.getAttribute("href") || "";
  if (hrefAttr.includes("area=")) {
    try {
      const url = new URL(hrefAttr, window.location.href);
      const areaParam = url.searchParams.get("area");
      if (areaParam) return decodeURIComponent(areaParam).trim();
    } catch (e) {
      const matchHref = hrefAttr.match(/[?&]area=([^&#]+)/);
      if (matchHref) return decodeURIComponent(matchHref[1]).trim();
    }
  }

  const onclickAttr = areaEl.getAttribute("onclick") || "";
  const match = onclickAttr.match(/openSubpage\(['"]([^'"]+)['"]\)/);
  if (match) {
    return match[1].trim();
  }

  const alt = (areaEl.getAttribute("alt") || "").trim();
  if (alt === "Hansestadt Bremen") return "Bremen";
  if (alt === "Hansestadt Hamburg") return "Hamburg";
  return alt;
}

// Function to calculate where is the center of each Bundesland
function computeStateCenters(mapContainer) {
  const statePoints = new Map();
  const areaEls = mapContainer.querySelectorAll("area[coords]");

  areaEls.forEach((areaEl) => {
    const stateName = extractAreaStateName(areaEl);
    if (!stateName) return;

    const nums = areaEl
      .getAttribute("coords")
      .split(",")
      .map(Number)
      .filter((n) => !Number.isNaN(n));

    if (!statePoints.has(stateName)) {
      statePoints.set(stateName, { sumX: 0, sumY: 0, count: 0, areaEl });
    }

    const entry = statePoints.get(stateName);
    for (let i = 0; i + 1 < nums.length; i += 2) {
      entry.sumX += nums[i];
      entry.sumY += nums[i + 1];
      entry.count += 1;
    }
  });

  const centers = [];
  statePoints.forEach((data, stateName) => {
    if (data.count > 0) {
      centers.push({
        stateName,
        x: data.sumX / data.count,
        y: data.sumY / data.count,
        hoverSrc: data.areaEl.getAttribute("data-hover"),
      });
    }
  });

  return centers;
}

// Score Badge render function
function renderStateScoreBadges() {
  const mapContainers = document.querySelectorAll(
    "#bundeslaendermap100, #bundeslaendermap75, #bundeslaendermap60, #bundeslaendermap45",
  );

  mapContainers.forEach((container) => {
    const img = container.querySelector("img");
    if (!img || img.clientWidth === 0) return;

    img.style.position = "relative";
    img.style.zIndex = "1";

    let overlay = container.querySelector(".state-score-badges");
    if (!overlay) {
      overlay = document.createElement("div");
      overlay.className = "state-score-badges";
      container.appendChild(overlay);
    }
    overlay.style.position = "absolute";
    overlay.style.inset = "0";
    overlay.style.pointerEvents = "none";
    overlay.style.zIndex = "20";

    overlay.innerHTML = "";

    const centers = computeStateCenters(container);
    centers.forEach((center) => {
      const record = getBestScoreForRegion(center.stateName);
      const badge = createScoreBadgeElement(
        center.stateName,
        center.stateName,
        record,
        false,
      );

      const BADGE_OFFSETS = {
        Brandenburg: { dx: 40, dy: 45 },
      };

      const offset = BADGE_OFFSETS[center.stateName] || { dx: 0, dy: 0 };
      const scale = img.clientWidth / 531;
      const offsetLeft = img.offsetLeft + center.x + offset.dx * scale;
      const offsetTop = img.offsetTop + center.y + offset.dy * scale;
      badge.style.left = `${offsetLeft}px`;
      badge.style.top = `${offsetTop}px`;

      badge.addEventListener("mouseenter", () => {
        if (center.hoverSrc && mapImage) {
          mapImage.src = center.hoverSrc;
        }
      });

      badge.addEventListener("mouseleave", () => {
        if (mapImage) {
          mapImage.src = "images/maps/de.png";
        }
      });

      overlay.appendChild(badge);
    });

    // Record saving and storing for Deutschland
    const allStatesRecord = getBestScoreForRegion(ALL_STATES_REGION_KEY);
    const allStatesBadge = createScoreBadgeElement(
      ALL_STATES_LABEL,
      ALL_STATES_REGION_KEY,
      allStatesRecord,
      true,
    );

    if (allStatesRecord) {
      allStatesBadge.textContent = `DEUTSCHLAND    ${allStatesRecord.bestPercentage.toFixed(1)}% (${allStatesRecord.bestPoints}/${allStatesRecord.bestTotal})`;
    } else {
      allStatesBadge.textContent = "DEUTSCHLAND    –";
    }

    const centeredLeft = img.offsetLeft + img.clientWidth / 2;
    const bottomTop = img.offsetTop - 40;
    allStatesBadge.style.left = `${centeredLeft}px`;
    allStatesBadge.style.top = `${bottomTop}px`;
    allStatesBadge.style.transform = "translateX(-50%)";
    overlay.appendChild(allStatesBadge);

    applyScoreBadgesVisibility();
  });
}

// Call for the badges to be initialized
let scoreBadgesVisible = true;

function applyScoreBadgesVisibility() {
  document.querySelectorAll(".state-score-badges").forEach((overlay) => {
    overlay.classList.toggle("badges-hidden", !scoreBadgesVisible);
    overlay.style.display = scoreBadgesVisible ? "" : "none";
  });
}

// Keyboard shortcut actions
document.addEventListener("keydown", function (event) {
  const target = event.target;
  const isTyping =
    target &&
    (target.tagName === "INPUT" ||
      target.tagName === "TEXTAREA" ||
      target.isContentEditable);

  if (isTyping || event.metaKey || event.ctrlKey || event.altKey) {
    return;
  }

  const key = (event.key || "").toLowerCase();
  if (key === "h") {
    event.preventDefault();
    scoreBadgesVisible = !scoreBadgesVisible;
    applyScoreBadgesVisibility();
  } else if (key === "r") {
    event.preventDefault();
    resetAllScores();
  }
});

// Function to reset the scores
function resetAllScores() {
  const confirmed = window.confirm(
    "Alle gespeicherten Bestpunktzahlen wirklich zurücksetzen?",
  );
  if (!confirmed) {
    return;
  }

  clearAllBestScores();
  renderStateScoreBadges();
}

// Check whether historic mode is enabled in settings (using scores.js helper)
function isHistoricModeEnabled() {
  if (typeof getTrainerSettings === "function") {
    return getTrainerSettings().includeHs;
  }
  return false;
}

// Show or hide the historic mode indicator in the bottom-left HUD
function updateHistoricModeIndicator() {
  const indicator = document.getElementById("historicModeIndicator");
  if (!indicator) return;

  indicator.hidden = !isHistoricModeEnabled();
}

// Run immediately on initial script load as well
updateHistoricModeIndicator();