/* Javascript code for the learning module of the application
   Relies on `licensePlates` (from licensePlates.js) and `KFZ_REGEX_TABLE` (from kfzRegexTable.js) */

const SETTINGS_STORAGE_KEY = 'kfzTrainerSettings';

function getActiveLicensePlates() {
  let includeLr = false;
  let includeEx = false;
  let includeHs = false;
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      includeLr = Boolean(parsed.includeLrPlates);
      includeEx = Boolean(parsed.includeExPlates);
      includeHs = Boolean(parsed.includeHsPlates);
    }
  } catch (error) {
    console.warn('Could not read settings from localStorage:', error);
  }

  const active = [...licensePlates];

  if (
    includeLr &&
    typeof lrlicensePlates !== 'undefined' &&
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
    typeof exlicensePlates !== 'undefined' &&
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
      typeof hslicensePlates !== 'undefined' && Array.isArray(hslicensePlates)
        ? hslicensePlates
        : typeof historicalLicensePlates !== 'undefined' &&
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

let fontsLoaded = false;

const loadCustomFont = async () => {
  if (fontsLoaded) return;

  const font = new FontFace('platefont', 'url(../../fonts/EuroPlate.ttf)');
  await font.load();
  document.fonts.add(font);

  const font2 = new FontFace('searchbarfont', 'url(../../fonts/searchbarfont.otf)');
  await font2.load();
  document.fonts.add(font2);

  const font3 = new FontFace('dinfont', 'url(../../fonts/DINMittelschriftStd.otf)');
  await font3.load();
  document.fonts.add(font3);

  fontsLoaded = true;
};

// Responsive canvas & layout variables
let canvasWidth = 1000;
let imgWidth = 360;
let imgHeight = 60;
let gap = 30;

let codeFontsize = 53;
let codeOffsetX = 90;
let codeOffsetY = 50;

let infoOffsetX = 450;
let maxLineLength = 66;

let cityFontsize = 18;
let cityOffsetY = 20;

let kreislandFontsize = 12;
let combinedOffsetY = 50;
let line1OffsetY = 44;
let line2OffsetY = 57;

function valueReassignment() {
  const width = window.innerWidth;

  if (width <= 500) {
    canvasWidth = Math.min(width - 32, 450);
    imgWidth = 75;
    imgHeight = 40;
    gap = 14;

    codeFontsize = 24;
    codeOffsetX = 35;
    codeOffsetY = 27;

    infoOffsetX = 85;
    maxLineLength = 34;

    cityFontsize = 14;
    cityOffsetY = 14;

    kreislandFontsize = 11;
    combinedOffsetY = 28;
    line1OffsetY = 25;
    line2OffsetY = 37;
  } else if (width > 500 && width < 1024) {
    canvasWidth = Math.min(width - 32, 450);
    imgWidth = 90;
    imgHeight = 44;
    gap = 16;

    codeFontsize = 28;
    codeOffsetX = 42;
    codeOffsetY = 30;

    infoOffsetX = 100;
    maxLineLength = 42;

    cityFontsize = 15;
    cityOffsetY = 15;

    kreislandFontsize = 11;
    combinedOffsetY = 31;
    line1OffsetY = 27;
    line2OffsetY = 39;
  } else if (width >= 1024 && width <= 1536) {
    canvasWidth = 1000;
    imgWidth = 300;
    imgHeight = 50;
    gap = 30;

    codeFontsize = 43;
    codeOffsetX = 73;
    codeOffsetY = 41;

    infoOffsetX = 360;
    maxLineLength = 56;
    combinedOffsetY = 44;

    cityFontsize = 16;
    cityOffsetY = 18;

    kreislandFontsize = 12;
    line1OffsetY = 34;
    line2OffsetY = 48;
  } else {
    canvasWidth = 1000;
    imgWidth = 360;
    imgHeight = 60;
    gap = 30;

    codeFontsize = 53;
    codeOffsetX = 90;
    codeOffsetY = 50;

    infoOffsetX = 450;
    maxLineLength = 66;

    cityFontsize = 18;
    cityOffsetY = 20;

    kreislandFontsize = 12;
    combinedOffsetY = 50;
    line1OffsetY = 44;
    line2OffsetY = 57;
  }
}

valueReassignment();

// Normalizes German umlauts & ß for forgiving live substring typing
function normalizeGermanText(str) {
  return String(str || '')
    .toLowerCase()
    .replace(/ä/g, 'a')
    .replace(/ö/g, 'o')
    .replace(/ü/g, 'u')
    .replace(/ß/g, 'ss')
    .replace(/ae/g, 'a')
    .replace(/oe/g, 'o')
    .replace(/ue/g, 'u');
}

function getKfzRegexTable() {
  if (typeof KFZ_REGEX_TABLE === 'object' && KFZ_REGEX_TABLE !== null) {
    return KFZ_REGEX_TABLE;
  }
  if (
    typeof window !== 'undefined' &&
    typeof window.KFZ_REGEX_TABLE === 'object' &&
    window.KFZ_REGEX_TABLE !== null
  ) {
    return window.KFZ_REGEX_TABLE;
  }
  return null;
}

function extractRegexList(entry) {
  if (!entry) return [];
  if (entry instanceof RegExp) return [entry];
  if (Array.isArray(entry)) {
    return entry.filter((item) => item instanceof RegExp);
  }
  if (typeof entry === 'object' && Array.isArray(entry.accept)) {
    return entry.accept.filter((item) => item instanceof RegExp);
  }
  return [];
}

function isCityGuessValid(guess, plate) {
  const regexTable = getKfzRegexTable();
  const cleanGuess = String(guess || '').trim();
  if (!regexTable || !cleanGuess || !plate || !plate.code) {
    return false;
  }

  const codeKey = String(plate.code).trim();
  const patterns = extractRegexList(regexTable[codeKey]);
  if (patterns.length === 0) {
    return false;
  }

  return patterns.some((regex) => {
    regex.lastIndex = 0;
    return regex.test(cleanGuess);
  });
}

function matchesOrtFilter(rawInput, plate) {
  const cleanInput = String(rawInput || '').trim();
  if (cleanInput === '') {
    return true;
  }

  if (isCityGuessValid(cleanInput, plate)) {
    return true;
  }

  const lowerInput = cleanInput.toLowerCase();
  const normalizedInput = normalizeGermanText(cleanInput);

  const cityLower = String(plate.city || '').toLowerCase();
  const kreisLower = String(plate.kreis || '').toLowerCase();

  return (
    cityLower.includes(lowerInput) ||
    kreisLower.includes(lowerInput) ||
    normalizeGermanText(cityLower).includes(normalizedInput) ||
    normalizeGermanText(kreisLower).includes(normalizedInput)
  );
}

// Image cache
const imageCache = {};

async function loadImage(src) {
  if (imageCache[src]) return imageCache[src];

  const img = new Image();
  img.src = src;

  return new Promise((resolve) => {
    img.onload = () => {
      imageCache[src] = img;
      resolve(img);
    };
    img.onerror = () => {
      resolve(null);
    };
  });
}

// Draws a single plate row onto the viewport canvas
// Replace the text-drawing section inside drawPlateRow(ctx, plate, img, x, y, width, height, isMobile) in lernen.js:
function drawPlateRow(ctx, plate, img, x, y, width, height, isMobile) {
  if (!isMobile && img) {
    ctx.drawImage(img, x, y, width, height);
  }
  const activeFont = plate.isHsPlate ? 'dinfont' : 'platefont';
  ctx.font = `${codeFontsize}px "${activeFont}"`;
  ctx.fillStyle = isMobile ? 'white' : 'black';
  ctx.textAlign = 'center';
  ctx.fillText(plate.code, x + codeOffsetX, y + codeOffsetY);

  ctx.textAlign = 'left';

  const displayCity = plate.isHsPlate ? `${plate.city} (Historisch)` : plate.city;
  const kreis = (plate.kreis || '').trim();
  const land = (plate.land || '').trim();

  if (plate.isLrPlate || plate.isExPlate || (!kreis && !land)) {
    ctx.font = `${cityFontsize}px "searchbarfont"`;
    ctx.fillStyle = 'white';
    ctx.textBaseline = 'middle';
    ctx.fillText(displayCity, x + infoOffsetX, y + height / 2);
    ctx.textBaseline = 'alphabetic';
    return;
  }

  if (!kreis && land) {
    // e.g. historical Landesregierung plate RWL (has land, no kreis)
    ctx.font = `${cityFontsize}px "searchbarfont"`;
    ctx.fillStyle = 'white';
    ctx.fillText(displayCity, x + infoOffsetX, y + cityOffsetY);

    ctx.fillStyle = '#cccccc';
    ctx.fillText(land, x + infoOffsetX, y + combinedOffsetY);
    return;
  }

  if (kreis.length <= maxLineLength) {
    ctx.font = `${cityFontsize}px "searchbarfont"`;
    ctx.fillStyle = 'white';
    ctx.fillText(displayCity, x + infoOffsetX, y + cityOffsetY);

    if (kreis.length + land.length <= maxLineLength) {
      ctx.fillStyle = '#cccccc';
      ctx.fillText(licensePlateString(kreis, land), x + infoOffsetX, y + combinedOffsetY);
    } else {
      ctx.font = `${kreislandFontsize}px "searchbarfont"`;
      ctx.fillStyle = '#cccccc';
      ctx.fillText(kreis, x + infoOffsetX, y + line1OffsetY);
      ctx.fillText(land, x + infoOffsetX, y + line2OffsetY);
    }
  } else {
    const lastSpaceIndex = kreis.lastIndexOf(' ', maxLineLength);

    let line1, line2;
    if (lastSpaceIndex !== -1) {
      line1 = kreis.substring(0, lastSpaceIndex);
      line2 = kreis.substring(lastSpaceIndex + 1);
    } else {
      line1 = kreis.substring(0, maxLineLength);
      line2 = kreis.substring(maxLineLength);
    }

    ctx.font = `${cityFontsize}px "searchbarfont"`;
    ctx.fillStyle = 'white';
    ctx.fillText(displayCity, x + infoOffsetX, y + cityOffsetY);

    ctx.font = `${kreislandFontsize}px "searchbarfont"`;
    ctx.fillStyle = '#cccccc';
    ctx.fillText(line1, x + infoOffsetX, y + line1OffsetY);
    ctx.fillText(line2 + (land ? ', ' + land : ''), x + infoOffsetX, y + line2OffsetY);
  }
}

// Virtual scrolling state so canvas height never exceeds browser limits
let currentFilteredPlates = [];
let renderToken = 0;

async function renderVisiblePlates() {
  const token = ++renderToken;
  const tableEl = document.getElementById('table');
  const canvas = document.getElementById('license-plate-canvas');
  if (!tableEl || !canvas) return;

  const viewportHeight = Math.max(tableEl.clientHeight || 600, 100);
  if (canvas.width !== canvasWidth) canvas.width = canvasWidth;
  if (canvas.height !== viewportHeight) canvas.height = viewportHeight;

  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  if (currentFilteredPlates.length === 0) return;

  await loadCustomFont();
  if (token !== renderToken) return;

  const rowStride = imgHeight + gap;
  const scrollTop = tableEl.scrollTop;
  const startIndex = Math.max(0, Math.floor(scrollTop / rowStride));
  const endIndex = Math.min(
    currentFilteredPlates.length - 1,
    Math.ceil((scrollTop + viewportHeight) / rowStride)
  );

  const isMobile = window.innerWidth < 1024;
  const visibleSlice = currentFilteredPlates.slice(startIndex, endIndex + 1);

  // Preload plate images for visible rows in parallel
  const loadedImages = isMobile
    ? visibleSlice.map(() => null)
    : await Promise.all(
        visibleSlice.map((p) => {
          if (p.isHsPlate) {
            return loadImage('../../images/plates/historic.svg');
          }
          if (p.isExPlate) {
            return loadImage('../../images/template.png');
          }
          return p.land
            ? loadImage('../../images/plates/' + p.land + '.png')
            : Promise.resolve(null);
        })
      );

  if (token !== renderToken) return;

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  visibleSlice.forEach((plate, offset) => {
    const absoluteIndex = startIndex + offset;
    const y = absoluteIndex * rowStride - scrollTop;
    drawPlateRow(ctx, plate, loadedImages[offset], 0, y, imgWidth, imgHeight, isMobile);
  });
}

function generateFilteredLicensePlates(filteredPlates) {
  currentFilteredPlates = filteredPlates;

  const canvas = document.getElementById('license-plate-canvas');
  const parent = canvas.parentElement;

  const bottomPadding = 12;
  const totalHeight =
    filteredPlates.length > 0
      ? filteredPlates.length * (imgHeight + gap) - gap + bottomPadding
      : 0;

  parent.style.position = 'relative';
  parent.style.height = `${totalHeight}px`;

  // Keep canvas pinned to the visible scroll viewport instead of stretching to 70,000px
  canvas.style.position = 'sticky';
  canvas.style.top = '0px';
  canvas.style.display = 'block';

  renderVisiblePlates();
}

document.addEventListener('DOMContentLoaded', function () {
  if (!getKfzRegexTable()) {
    console.warn('KFZ_REGEX_TABLE was not found; using dynamic text search only.');
  }

  let codeFilter = document.getElementById('code-input').value;
  let cityFilter = document.getElementById('city-input').value;
  let regionFilter = document.getElementById('bundesland-input').value;

  const tableEl = document.getElementById('table');

  let scrollScheduled = false;
  tableEl.addEventListener('scroll', () => {
    if (!scrollScheduled) {
      scrollScheduled = true;
      requestAnimationFrame(() => {
        scrollScheduled = false;
        renderVisiblePlates();
      });
    }
  });

  const applyFilters = () => {
    const isMobile = window.innerWidth < 1024;

    if (isMobile) {
      tableEl.classList.add('active-results');
      document.body.classList.add('has-results');
    } else {
      tableEl.classList.remove('active-results');
      document.body.classList.remove('has-results');
    }

    const trimmedCode = codeFilter.trim().toLowerCase();
    const activePlates = getActiveLicensePlates();

    const filteredPlates = activePlates.filter((plate) => {
      const matchesCode =
        trimmedCode === '' || plate.code.toLowerCase().startsWith(trimmedCode);

      const matchesCity = matchesOrtFilter(cityFilter, plate);

      const matchesRegion =
        regionFilter === 'Alle Bundesländer' || plate.land === regionFilter;

      return matchesCode && matchesCity && matchesRegion;
    });

    tableEl.scrollTop = 0;
    generateFilteredLicensePlates(filteredPlates);
  };

  window.addEventListener('resize', () => {
    valueReassignment();
    applyFilters();
  });

  window.addEventListener('storage', (event) => {
    if (event.key === SETTINGS_STORAGE_KEY) {
      applyFilters();
    }
  });

  applyFilters();

  document.getElementById('code-input').addEventListener('input', (e) => {
    codeFilter = e.target.value;
    applyFilters();
  });

  document.getElementById('city-input').addEventListener('input', (e) => {
    cityFilter = e.target.value;
    applyFilters();
  });

  document.getElementById('bundesland-input').addEventListener('change', (e) => {
    regionFilter = e.target.value;
    applyFilters();
  });
});

function licensePlateString(kreis, land) {
  if (land === '') {
    return kreis;
  } else {
    return kreis + ', ' + land;
  }
}