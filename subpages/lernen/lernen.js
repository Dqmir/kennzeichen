/* Javascript code for the learning module of the application
   Relies on `licensePlates` (from licensePlates.js) and `KFZ_REGEX_TABLE` (from kfzRegexTable.js) */

let fontsLoaded = false;

const loadCustomFont = async () => {
  if (fontsLoaded) return;

  const font = new FontFace('platefont', 'url(../../fonts/EuroPlate.ttf)');
  await font.load();
  document.fonts.add(font);

  const font2 = new FontFace('searchbarfont', 'url(../../fonts/searchbarfont.otf)');
  await font2.load();
  document.fonts.add(font2);

  fontsLoaded = true;
};

// Responsive canvas & layout variables
let canvasWidth = 1000;
let imgWidth = 360;
let imgHeight = 60;
let gap = 30;
let BATCH_SIZE = 8;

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

    BATCH_SIZE = 10;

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

    BATCH_SIZE = 10;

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

    BATCH_SIZE = 7;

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

    BATCH_SIZE = 8;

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

// Normalizes German umlauts & ß for forgiving live substring typing (e.g. "bobl" / "boebl" -> "böblingen")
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

// Regex validation helpers supporting both lexical const/let KFZ_REGEX_TABLE and window.KFZ_REGEX_TABLE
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

  // 1. Exact/alias match against KFZ_REGEX_TABLE
  if (isCityGuessValid(cleanInput, plate)) {
    return true;
  }

  // 2. Dynamic live-typing match (supports ä/ö/ü, ae/oe/ue, and a/o/u)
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
  });
}

let drawQueue = [];
let drawTimeout;
const BATCH_DELAY = 50;

async function drawLicensePlateBatch(ctx, batch) {
  for (const { code, land, kreis, city, x, y, width, height } of batch) {
    await drawLicensePlate(ctx, code, land, kreis, city, x, y, width, height);
  }
}

async function processBatches(ctx) {
  while (drawQueue.length > 0) {
    const firstBatch = drawQueue.splice(0, BATCH_SIZE);
    const secondBatch = drawQueue.splice(BATCH_SIZE, BATCH_SIZE + 4);

    const firstBatchPromise = drawLicensePlateBatch(ctx, firstBatch);
    const secondBatchPromise = secondBatch.length > 0
      ? drawLicensePlateBatch(ctx, secondBatch)
      : Promise.resolve();

    await Promise.all([firstBatchPromise, secondBatchPromise]);

    if (drawQueue.length > 0) {
      await new Promise(resolve => setTimeout(resolve, BATCH_DELAY));
    }
  }
}

function scheduleDraw(ctx, data) {
  drawQueue.push(data);
  if (!drawTimeout) {
    drawTimeout = setTimeout(() => {
      processBatches(ctx).finally(() => {
        drawTimeout = null;
      });
    }, 0);
  }
}

// Draws a specific license plate (or code-only on mobile) on the canvas
async function drawLicensePlate(ctx, code, land, kreis, city, x, y, width, height) {
  await loadCustomFont();

  const isMobile = window.innerWidth < 1024;

  ctx.clearRect(x, y, canvasWidth, height + gap);

  if (!isMobile) {
    const img = await loadImage('../../images/plates/' + land + '.png');
    ctx.drawImage(img, x, y, width, height);
  }

  ctx.font = `${codeFontsize}px "platefont"`;
  ctx.fillStyle = isMobile ? 'white' : 'black';
  ctx.textAlign = 'center';
  ctx.fillText(code, x + codeOffsetX, y + codeOffsetY);

  ctx.textAlign = 'left';

  if (kreis.length <= maxLineLength) {
    ctx.font = `${cityFontsize}px "searchbarfont"`;
    ctx.fillStyle = 'white';
    ctx.fillText(city, x + infoOffsetX, y + cityOffsetY);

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
    ctx.fillText(city, x + infoOffsetX, y + cityOffsetY);

    ctx.font = `${kreislandFontsize}px "searchbarfont"`;
    ctx.fillStyle = '#cccccc';
    ctx.fillText(line1, x + infoOffsetX, y + line1OffsetY);
    ctx.fillText(line2 + ', ' + land, x + infoOffsetX, y + line2OffsetY);
  }
}

function createObserver(ctx, imgWidth, imgHeight, gap) {
  const tableRoot = document.getElementById('table');

  const options = {
    root: tableRoot,
    rootMargin: '100px 0px',
    threshold: 0.01
  };

  return new IntersectionObserver((entries, observer) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const { code, land, kreis, city, index } = entry.target.dataset;
        const x = 0;
        const y = index * (imgHeight + gap);

        scheduleDraw(ctx, { code, land, kreis, city, x, y, width: imgWidth, height: imgHeight });
        observer.unobserve(entry.target);
      }
    });
  }, options);
}

function generateFilteredLicensePlates(filteredPlates) {
  const canvas = document.getElementById('license-plate-canvas');
  const ctx = canvas.getContext('2d');

  canvas.width = canvasWidth;
  const bottomPadding = 12;
  const totalHeight = filteredPlates.length > 0
    ? filteredPlates.length * (imgHeight + gap) - gap + bottomPadding
    : 0;
  canvas.height = totalHeight;

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  drawQueue = [];

  const parent = canvas.parentElement;
  parent.style.height = `${totalHeight}px`;
  Array.from(parent.getElementsByTagName('div')).forEach(div => parent.removeChild(div));

  const observer = createObserver(ctx, imgWidth, imgHeight, gap);

  filteredPlates.forEach((plate, index) => {
    const div = document.createElement('div');
    div.style.position = 'absolute';
    div.style.top = `${index * (imgHeight + gap)}px`;
    div.style.width = '100%';
    div.style.height = `${imgHeight}px`;
    div.dataset.code = plate.code;
    div.dataset.land = plate.land;
    div.dataset.kreis = plate.kreis;
    div.dataset.city = plate.city;
    div.dataset.index = index;

    parent.appendChild(div);
    observer.observe(div);
  });
}

document.addEventListener('DOMContentLoaded', function() {
  if (!getKfzRegexTable()) {
    console.warn('KFZ_REGEX_TABLE was not found; using dynamic text search only.');
  }

  let codeFilter = document.getElementById('code-input').value;
  let cityFilter = document.getElementById('city-input').value;
  let regionFilter = document.getElementById('bundesland-input').value;

  const tableEl = document.getElementById('table');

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

    const filteredPlates = licensePlates.filter(plate => {
      const matchesCode =
        trimmedCode === '' ||
        plate.code.toLowerCase().startsWith(trimmedCode);

      const matchesCity = matchesOrtFilter(cityFilter, plate);

      const matchesRegion =
        regionFilter === 'Alle Bundesländer' || plate.land === regionFilter;

      return matchesCode && matchesCity && matchesRegion;
    });

    generateFilteredLicensePlates(filteredPlates);
    tableEl.scrollTop = 0;
  };

  window.addEventListener('resize', () => {
    valueReassignment();
    applyFilters();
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