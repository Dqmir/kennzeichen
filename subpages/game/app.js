let currentPlate = {};
let availablePlates = [];

// Set points to 0
let points = 0;
let total = 0;
let roundTotal = 0;
let tryCount = 0;
let roundFinished = false;
let hasAttempted = false;

// Other objects
let resultDiv = document.querySelector("#result");
let guessInput = document.querySelector("#guess");

// Get current area
const queryString = window.location.search;
const urlParams = new URLSearchParams(queryString);
const area = urlParams.get("area");

function requireKfzRegexTable() {
  if (
    typeof window.KFZ_REGEX_TABLE !== "object" ||
    window.KFZ_REGEX_TABLE === null
  ) {
    throw new Error(
      "Missing required file/global: kfzRegexTable.js must define window.KFZ_REGEX_TABLE before app.js runs.",
    );
  }
  return window.KFZ_REGEX_TABLE;
}

function setEinreichenButtonVisible(visible) {
  const displayValue = visible ? "inline-block" : "none";
  const button =
    document.getElementById("checkGuess") ||
    document.querySelector('button[onclick="checkGuess()"]') ||
    Array.from(
      document.querySelectorAll(
        'button, input[type="submit"], input[type="button"]',
      ),
    ).find((el) =>
      /einreichen|einrechnen/i.test(el.textContent || el.value || ""),
    );

  if (button) {
    button.style.display = displayValue;
  }
}

function getActiveLicensePlates() {
  const { includeLr, includeEx, includeHs } = getTrainerSettings();
  let active = [...licensePlates];

  // On mobile (no state seal shown), keep at most one BK entry per Bundesland
  if (isMobileViewport()) {
    const seenBkByLand = new Set();
    active = active.filter((plate) => {
      if (plate.code !== "BK") return true;
      const landKey = (plate.land || "").trim().toLowerCase();
      if (seenBkByLand.has(landKey)) return false;
      seenBkByLand.add(landKey);
      return true;
    });
  }

  if (
    includeLr &&
    typeof lrlicensePlates !== "undefined" &&
    Array.isArray(lrlicensePlates)
  ) {
    const taggedLrPlates = lrlicensePlates.map((plate) => ({
      ...plate,
      isLrPlate: true,
    }));
    active.push(...taggedLrPlates);
  }

  if (
    includeEx &&
    typeof exlicensePlates !== "undefined" &&
    Array.isArray(exlicensePlates)
  ) {
    const taggedExPlates = exlicensePlates.map((plate) => ({
      ...plate,
      isExPlate: true,
    }));
    active.push(...taggedExPlates);
  }

  if (includeHs) {
    const hsSource =
      typeof hslicensePlates !== "undefined" && Array.isArray(hslicensePlates)
        ? hslicensePlates
        : typeof historicalLicensePlates !== "undefined" &&
            Array.isArray(historicalLicensePlates)
          ? historicalLicensePlates
          : null;

    if (hsSource) {
      const taggedHsPlates = hsSource.map((plate) => ({
        ...plate,
        isHsPlate: true,
      }));
      active.push(...taggedHsPlates);
    }
  }

  return active;
}

function getPlatesForArea(selectedArea) {
  const allPlates = getActiveLicensePlates();
  if (selectedArea && selectedArea !== "Deutschland") {
    return allPlates.filter((plate) => plate.land === selectedArea);
  }
  return allPlates;
}

function resetGame() {
  points = 0;
  tryCount = 0;
  roundFinished = false;
  hasAttempted = false;
  availablePlates = getPlatesForArea(area);
  roundTotal = availablePlates.length;
  total = roundTotal;

  const pointsDiv = document.getElementById("points");
  if (pointsDiv) {
    pointsDiv.innerText = `0 / ${total}`;
  }

  const percentageDiv = document.getElementById("percentage");
  if (percentageDiv) {
    percentageDiv.innerText = "0.00%";
    percentageDiv.style.color = "";
  }

  const buttonContainer = document.getElementById("button-container");
  if (buttonContainer) {
    buttonContainer.innerHTML = "";
  }

  const guessEl = document.getElementById("guess");
  if (guessEl) {
    guessEl.style.display = "";
  }
  setEinreichenButtonVisible(true);
  updateProgressUI();

  startNextQuestion();
}

function startNextQuestion() {
  currentPlate = getRandomLicensePlate();
  if (!currentPlate) {
    return;
  }

  updateProgressUI();

  if (area && area !== "Deutschland") {
    updatePage(currentPlate.land);
  }

  drawLicensePlate(currentPlate.code, currentPlate.land, false, currentPlate);
}

function advanceRoundOrNextQuestion() {
  const buttonContainer = document.getElementById("button-container");
  if (buttonContainer) {
    buttonContainer.innerHTML = "";
  }

  tryCount = 0;

  if (roundFinished) {
    resetGame();
  } else {
    startNextQuestion();
  }
}

// Page load
window.addEventListener("load", function () {
  try {
    requireKfzRegexTable();
  } catch (error) {
    console.error(error);
    if (resultDiv) {
      resultDiv.innerText = "Fehler: kfzRegexTable.js wurde nicht geladen.";
    }
    return;
  }

  points = 0;
  tryCount = 0;
  roundFinished = false;
  hasAttempted = false;
  availablePlates = getPlatesForArea(area);
  roundTotal = availablePlates.length;
  total = roundTotal;

  if (availablePlates.length === 0) {
    if (resultDiv) {
      resultDiv.innerText = "No license plates available for this area.";
    }
    return;
  }

  showPoints();
  showPercentage();
  startNextQuestion();
});

// User guess
document.addEventListener("click", function (event) {
  if (event.target.id === "checkGuess" && tryCount === 0) {
    checkGuess();
  }

  if (event.target.classList.contains("nextQuestion")) {
    advanceRoundOrNextQuestion();
  }

  const link = event.target.closest("a[href]");
  if (link) {
    saveBestScore();
  }
});

// Enter key handling
const guessElement = document.getElementById("guess");
if (guessElement) {
  guessElement.addEventListener("keyup", handleEnterKey);
}

function handleEnterKey(event) {
  if (event.key === "Enter" && tryCount === 0) {
    checkGuess();
  } else if (event.key === "Enter" && tryCount === 1) {
    advanceRoundOrNextQuestion();
  }
}

function extractRegexList(entry) {
  if (!entry) return [];
  if (entry instanceof RegExp) return [entry];
  if (Array.isArray(entry)) {
    return entry.filter((item) => item instanceof RegExp);
  }
  if (typeof entry === "object" && Array.isArray(entry.accept)) {
    return entry.accept.filter((item) => item instanceof RegExp);
  }
  return [];
}

function isGuessValid(guess, plateOrCity) {
  const regexTable = requireKfzRegexTable();
  const cleanGuess = String(guess || "").trim();
  if (!cleanGuess) {
    return false;
  }

  const plate =
    typeof plateOrCity === "object" && plateOrCity !== null
      ? plateOrCity
      : { code: "", city: String(plateOrCity || ""), kreis: "", land: "", isHsPlate: false };

  const historicTable =
    typeof window.KFZ_HISTORIC_REGEX_TABLE === "object" &&
    window.KFZ_HISTORIC_REGEX_TABLE !== null
      ? window.KFZ_HISTORIC_REGEX_TABLE
      : {};

  const desktopBkTable =
    typeof window.KFZ_DESKTOP_BK_REGEX === "object" &&
    window.KFZ_DESKTOP_BK_REGEX !== null
      ? window.KFZ_DESKTOP_BK_REGEX
      : {};

  let entry;
  if (plate.isHsPlate && historicTable[plate.code]) {
    entry = historicTable[plate.code];
  } else if (
    !isMobileViewport() &&
    plate.code === "BK" &&
    desktopBkTable[plate.land]
  ) {
    entry = desktopBkTable[plate.land];
  } else {
    entry = regexTable[plate.code];
  }

  const patterns = extractRegexList(entry);
  if (patterns.length === 0) {
    console.warn(
      `No regex entry found in KFZ_REGEX_TABLE for code "${plate.code}".`,
    );
    return false;
  }

  return patterns.some((regex) => regex.test(cleanGuess));
}

function checkGuess() {
  const guess = String(document.querySelector("#guess").value.trim());
  hasAttempted = true;

  const isCorrect = isGuessValid(guess, currentPlate);
  if (isCorrect) {
    points += 1;
  }

  // Save best score immediately after every guess
  saveBestScore();

  const prefix = isCorrect ? "Richtig!" : "Falsch.";
  const codeLabel = currentPlate.isHsPlate
    ? `${currentPlate.code} (historisch)`
    : currentPlate.code;
  const verb = currentPlate.isHsPlate ? "gehörte" : "gehört";

  const hasKreis = Boolean(currentPlate.kreis && currentPlate.kreis.trim());
  const hasLand = Boolean(currentPlate.land && currentPlate.land.trim());

  let feedback = "";

  if (currentPlate.isLrPlate || currentPlate.isExPlate || (!hasKreis && !hasLand)) {
    feedback = `${prefix} ${codeLabel} ${verb} zu ${currentPlate.city}.`;
  } else if (!hasKreis && hasLand) {
    feedback = `${prefix} ${codeLabel} ${verb} zu ${currentPlate.city} (${currentPlate.land}).`;
  } else if (currentPlate.kreis.includes("Stadt")) {
    feedback = `${prefix} ${codeLabel} ${verb} zu ${currentPlate.city} in der ${currentPlate.kreis} (${currentPlate.land}).`;
  } else {
    feedback = `${prefix} ${codeLabel} ${verb} zu ${currentPlate.city} im ${currentPlate.kreis} (${currentPlate.land}).`;
  }

  showFlag();
  showPoints();
  showPercentage();

  if (availablePlates.length === 0) {
    roundFinished = true;
    saveBestScore();
    resultDiv.innerText = `${feedback}\n\n Alle Kennzeichen gezeigt! Klicken Sie auf „Neu starten“, um ein neues Spiel zu beginnen`;

    const guessEl = document.getElementById("guess");
    if (guessEl) {
      guessEl.style.display = "none";
    }
    setEinreichenButtonVisible(false);
  } else {
    resultDiv.innerText = feedback;
  }

  showButton();
  tryCount++;
}

function getRandomLicensePlate() {
  if (availablePlates.length === 0) {
    return null;
  }

  const randomIndex = Math.floor(Math.random() * availablePlates.length);
  const [selectedPlate] = availablePlates.splice(randomIndex, 1);

  return selectedPlate;
}

function saveBestScore() {
  if (!hasAttempted) {
    return;
  }

  const fixedTotal = roundTotal || total;
  if (!fixedTotal || fixedTotal <= 0) {
    return;
  }

  const regionKey = area && area.trim() ? area.trim() : "Deutschland";
  saveBestScoreForRegion(regionKey, points, fixedTotal);
}

window.addEventListener("pagehide", saveBestScore);
window.addEventListener("beforeunload", saveBestScore);

/* Functions for drawing license plate and updating ui */

let fontsLoaded = false;

const loadCustomFont = async () => {
  if (fontsLoaded) return;
  try {
    if (document.fonts && document.fonts.ready) {
      await document.fonts.ready;
    }

    const plateFont = new FontFace("platefont", "url(../../fonts/EuroPlate.ttf)");
    const loadedPlateFont = await plateFont.load();
    document.fonts.add(loadedPlateFont);

    const dinFont = new FontFace("dinfont", "url(../../fonts/DINMittelschriftStd.otf)");
    const loadedDinFont = await dinFont.load();
    document.fonts.add(loadedDinFont);

    await document.fonts.load('83px "platefont"');
    await document.fonts.load('83px "dinfont"');
    fontsLoaded = true;
  } catch (error) {
    console.warn(
      "Custom font could not be loaded, using fallback font.",
      error,
    );
  }
};

function isMobileViewport() {
  return window.matchMedia("(max-width: 768px)").matches;
}

async function drawLicensePlate(code, land, preserveFeedback = false, plateMeta = false) {
  await loadCustomFont();

  const isExPlate =
    typeof plateMeta === "object" && plateMeta !== null
      ? Boolean(plateMeta.isExPlate)
      : Boolean(plateMeta);
  const isHsPlate =
    typeof plateMeta === "object" && plateMeta !== null
      ? Boolean(plateMeta.isHsPlate)
      : false;

  const plateTextEl = document.getElementById("license-plate");
  if (plateTextEl) {
    plateTextEl.textContent = code;
    plateTextEl.style.display = "none";
  }

  const canvas = document.getElementById("license-plate-canvas");
  if (canvas) {
    const mobile = isMobileViewport();
    const ctx = canvas.getContext("2d");

    if (mobile) {
      canvas.width = 500;
      canvas.height = 200;
    } else {
      canvas.width = 600;
      canvas.height = 100;
    }

    const img = new Image();
    if (mobile) {
      img.src = isHsPlate
        ? "../../images/plates/histtemplate.svg"
        : "../../images/plates/template.svg";
    } else if (isHsPlate) {
      img.src = "../../images/plates/historic.svg";
    } else if (isExPlate) {
      img.src = "../../images/template.png";
    } else {
      img.src = "../../images/plates/" + land + ".png";
    }

    img.onload = function () {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      ctx.fillStyle = "black";
      ctx.textBaseline = "middle";

      const activeFont = isHsPlate ? "dinfont" : "platefont";

      if (mobile) {
        ctx.font = `bold 112px "${activeFont}", sans-serif`;
        ctx.textAlign = "center";
        if (isHsPlate) {
          ctx.fillText(code, 250, 115);
        } else {
          ctx.fillText(code, 275, 110);
        }
      } else {
        ctx.textBaseline = "alphabetic";
        ctx.font = `83px "${activeFont}", sans-serif`;
        if (isHsPlate) {
          ctx.textAlign = "center";
          ctx.fillText(code, 140, 80);
          ctx.textAlign = "left";
          ctx.fillText("- AA 123", 250, 80);
        } else {
          ctx.textAlign = "center";
          ctx.fillText(code, 140, 80);
        }
      }
    };

    img.onerror = function () {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      if (plateTextEl) {
        plateTextEl.style.display = "block";
      }
    };
  }

  if (!preserveFeedback) {
    const imageContainer = document.getElementById("image-container");
    if (imageContainer) {
      imageContainer.textContent = "";
    }

    document.getElementById("guess").value = "";
    document.getElementById("result").innerText = "";

    if (!roundFinished) {
      document.getElementById("guess").style.display = "";
      setEinreichenButtonVisible(true);

      if (guessInput) {
        guessInput.focus();
      }
    }
  }
}

window.addEventListener("resize", function () {
  if (currentPlate && currentPlate.code) {
    drawLicensePlate(currentPlate.code, currentPlate.land, true, currentPlate);
  }
});

/* Functions to update page */
function updatePage(area) {
  var contentSections = document.getElementsByClassName("content-section");
  for (var i = 0; i < contentSections.length; i++) {
    contentSections[i].style.display = "none";
  }

  var selectedContent = document.getElementById(area + "-content");
  if (selectedContent) {
    selectedContent.style.display = "block";
    document.title = area + "s Trainer";
    document.getElementById("favicon").href =
      "../../images/icons/pages/" + area + ".png";
  } else {
    document.getElementById("content").innerHTML = "<p>Content not found.</p>";
  }
}

function showPoints() {
  const pointsDiv = document.getElementById("points");
  const displayTotal = roundTotal || total;
  pointsDiv.innerText = `${points} / ${displayTotal}`;
}

function showPercentage() {
  const percentageDiv = document.getElementById("percentage");
  const displayTotal = roundTotal || total;
  const percentage = displayTotal > 0 ? (points / displayTotal) * 100 : 0;
  const percentageString = percentage.toFixed(2) + "%";

  const color = getColorFromPercentage(percentage);

  percentageDiv.innerText = percentageString;
  percentageDiv.style.color = color;
}

function updateProgressUI() {
  const displayTotal = roundTotal || total;
  const playedCount = Math.max(0, displayTotal - availablePlates.length);

  const progressTextEl = document.getElementById("round-progress-text");
  if (progressTextEl) {
    progressTextEl.innerText =
      displayTotal > 0 ? `Kennzeichen ${playedCount} / ${displayTotal}` : "";
  }

  const progressBarEl = document.getElementById("round-progress-bar");
  if (progressBarEl) {
    const pct = displayTotal > 0 ? (playedCount / displayTotal) * 100 : 0;
    progressBarEl.style.width = `${pct}%`;
  }
}

function getColorFromPercentage(percentage) {
  const boundedPercentage = Math.min(100, Math.max(0, percentage));

  const red = Math.min(255, Math.floor((100 - boundedPercentage) * 2.55));
  const green = Math.min(255, Math.floor(boundedPercentage * 2.55));

  return `rgb(${red}, ${green}, 0)`;
}

function showFlag() {
  const imageContainer = document.getElementById("image-container");
  if (!imageContainer) return;

  imageContainer.textContent = "";

  // Do not show flag on mobile viewports
  if (isMobileViewport()) {
    return;
  }

  const hasLand = Boolean(currentPlate.land && currentPlate.land.trim());
  const flagName =
    currentPlate.isExPlate || !hasLand
      ? "Germany"
      : currentPlate.land;

  const newImage = document.createElement("img");
  newImage.src = `../../images/flags/${flagName}.png`;
  newImage.style.marginTop = "10px";
  newImage.style.width = "83px";
  newImage.style.height = "50px";

  imageContainer.appendChild(newImage);
}

function showButton() {
  const buttonContainer = document.getElementById("button-container");
  if (!buttonContainer) return;

  buttonContainer.innerHTML = "";

  const newButton = document.createElement("button");
  newButton.textContent = roundFinished
    ? "Neu starten"
    : "Nächstes Kfz-Kennzeichen";
  newButton.style.marginTop = "10px";
  newButton.className = "nextQuestion";

  buttonContainer.appendChild(newButton);
}