/* Block of functions to handle the rezising of the window and applying the
correct map image to the desired scale */

// Initial definitions, setting mapImage2 as default (75%)
// this might be updated in the future to make way for more percentages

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

// Best scores widget

const SCORE_STORAGE_KEY = "kfzBestScores";
const ALL_STATES_REGION_KEY = "Deutschland";
const ALL_STATES_LABEL = "Alle Bundesländer";

function loadBestScores() {
  try {
    const raw = localStorage.getItem(SCORE_STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch (error) {
    return {};
  }
}

// Colouring of the widgets from red to green

function getScoreBadgeColor(percentage, saturation = 100, lightness = 50) {
  const bounded = Math.min(100, Math.max(0, percentage));
  const hue = Math.round((bounded / 100) * 120);
  return `hsl(${hue}, ${saturation}%, ${lightness}%)`;
}

function createScoreBadgeElement(
  labelText,
  stateName,
  record,
  includeLabelPrefix = false,
) {
  const badge = document.createElement("button");
  badge.type = "button";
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

  badge.addEventListener("click", (event) => {
    event.preventDefault();
    event.stopPropagation();
    openSubpage(stateName);
  });

  return badge;
}

// Bundesland checker

function extractAreaStateName(areaEl) {
  const onclickAttr = areaEl.getAttribute("onclick") || "";
  const match = onclickAttr.match(/openSubpage\(['"]([^'"]+)['"]\)/);
  if (match) {
    return match[1];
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
  const scores = loadBestScores();
  const mapContainers = document.querySelectorAll(
    "#bundeslaendermap100, #bundeslaendermap75, #bundeslaendermap60, #bundeslaendermap45",
  );

  mapContainers.forEach((container) => {
    const img = container.querySelector("img");
    if (!img) return;

    // Ensure container is positioned for absolute badges
    container.style.position = "relative";

    let overlay = container.querySelector(".state-score-badges");
    if (!overlay) {
      overlay = document.createElement("div");
      overlay.className = "state-score-badges";
      container.appendChild(overlay);
    }
    overlay.innerHTML = "";

    const centers = computeStateCenters(container);
    centers.forEach((center) => {
      const record = scores[center.stateName];
      const badge = createScoreBadgeElement(
        center.stateName,
        center.stateName,
        record,
        false,
      );

      // Position relative to the map image inside the container

      const BADGE_OFFSETS = {
        Brandenburg: { dx: 40, dy: 45 }, // negative dy moves north (up)
      };

      const offset = BADGE_OFFSETS[center.stateName] || { dx: 0, dy: 0 };
      const scale = img.clientWidth / 531; // 531 is the 100% map width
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

    const allStatesRecord = scores[ALL_STATES_REGION_KEY];
    const allStatesBadge = createScoreBadgeElement(
      ALL_STATES_LABEL,
      ALL_STATES_REGION_KEY,
      allStatesRecord,
      true,
    );

    // Customize ONLY the "Alle Bundesländer" badge text here:
    if (allStatesRecord) {
      allStatesBadge.textContent = `DEUTSCHLAND    ${allStatesRecord.bestPercentage.toFixed(1)}% (${allStatesRecord.bestPoints}/${allStatesRecord.bestTotal})`;
    } else {
      allStatesBadge.textContent = "DEUTSCHLAND    –";
    }

    const centeredLeft = img.offsetLeft + img.clientWidth / 2;
    const bottomTop = img.offsetTop - 20;
    allStatesBadge.style.left = `${centeredLeft}px`;
    allStatesBadge.style.top = `${bottomTop}px`;
    allStatesBadge.style.transform = "translateX(-50%)";
    overlay.appendChild(allStatesBadge);

    applyScoreBadgesVisibility();
  });
}

// Inital call to the function

updateMapImage();

// Event listeners for the position and click of the cursor

window.addEventListener("resize", () => {
  updateMapImage();
  renderStateScoreBadges();
});

window.addEventListener("pageshow", renderStateScoreBadges);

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

let scoreBadgesVisible = true;

function applyScoreBadgesVisibility() {
  document.querySelectorAll(".state-score-badges").forEach((overlay) => {
    overlay.classList.toggle("badges-hidden", !scoreBadgesVisible);
    overlay.style.display = scoreBadgesVisible ? "" : "none";
  });
}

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

// Font loader

const loadCustomFont = async () => {
  const font = new FontFace("platefont", "url(fonts/EuroPlate.ttf)");
  await font.load();
  document.fonts.add(font);
};

//Quitar (hacer con enlace normal)
function openSubpage(area) {
  window.location.href = "subpages/game/deutschland.html?area=" + area;
}

function resetAllScores() {
  const confirmed = window.confirm(
    "Alle gespeicherten Bestpunktzahlen wirklich zurücksetzen?",
  );
  if (!confirmed) {
    return;
  }

  try {
    localStorage.removeItem(SCORE_STORAGE_KEY);
  } catch (error) {
    console.warn("Could not clear best scores from localStorage:", error);
  }

  renderStateScoreBadges();
}
