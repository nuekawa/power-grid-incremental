const SAVE_KEY = "powerGridIncrementalSave";
const APP_SAVE_VERSION = 4;

const dom = {};
let state = null;
let lastFrameTime = performance.now();
let lastSaveAt = 0;
let uiDirty = true;

function createDefaultState() {
  const facilityUpgrades = {};
  const research = {};
  const gpUpgrades = {};
  const guUpgrades = {};
  const achievements = {};

  for (const item of FACILITY_UPGRADES_V2) {
    facilityUpgrades[item.id] = false;
  }
  for (const item of W_RESEARCH) {
    research[item.id] = false;
  }
  for (const item of GP_UPGRADES) {
    gpUpgrades[item.id] = false;
  }
  for (const item of GU_UPGRADES) {
    guUpgrades[item.id] = false;
  }
  for (const achievement of ACHIEVEMENTS) {
    achievements[achievement.id] = false;
  }

  return {
    power: "0",
    totalPower: "0",
    gridPoints: "0",
    gridUnification: "0",
    buyMode: "1",
    runTime: 0,
    lastUpdate: 0,
    stats: {
      playTime: 0,
      totalSpent: "0",
      totalGenerated: "0",
      transmissionCount: 0,
      gridUnificationCount: 0,
      bestPps: "1"
    },
    generators: GENERATORS.reduce((accumulator, generator) => {
      accumulator[generator.id] = { count: generator.id === "hand_crank" ? "1" : "0" };
      return accumulator;
    }, {}),
    facilityUpgrades,
    research,
    gpUpgrades,
    guUpgrades,
    achievements
  };
}

function toDecimal(value) {
  return new Decimal(value || 0);
}

function serializeDecimal(value) {
  return toDecimal(value).toString();
}

function loadGame() {
  state = createDefaultState();

  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed?.state) {
        state = mergeState(state, parsed.state);
      }
    }
  } catch (error) {
    console.warn(error);
  }

  applyOfflineProgress();
  updateAchievements();
  state.lastUpdate = Date.now();
}

function mergeState(baseState, savedState) {
  const merged = createDefaultState();

  Object.assign(merged.stats, baseState.stats, savedState.stats || {});
  merged.power = savedState.power ?? baseState.power;
  merged.totalPower = savedState.totalPower ?? baseState.totalPower;
  merged.gridPoints = savedState.gridPoints ?? baseState.gridPoints;
  merged.gridUnification = savedState.gridUnification ?? baseState.gridUnification;
  merged.buyMode = BUY_MODES.includes(savedState.buyMode) ? savedState.buyMode : baseState.buyMode;
  merged.runTime = typeof savedState.runTime === "number" ? savedState.runTime : baseState.runTime;
  merged.lastUpdate = savedState.lastUpdate ?? 0;

  for (const generator of GENERATORS) {
    merged.generators[generator.id] = {
      count: savedState.generators?.[generator.id]?.count ?? baseState.generators[generator.id].count
    };
  }

  for (const item of FACILITY_UPGRADES_V2) {
    const legacyId = item.id.endsWith("_retrofit") ? `facility_${item.generatorId}` : undefined;
    merged.facilityUpgrades[item.id] =
      savedState.facilityUpgrades?.[item.id]
      ?? (legacyId ? savedState.facilityUpgrades?.[legacyId] : undefined)
      ?? baseState.facilityUpgrades[item.id];
  }
  for (const item of W_RESEARCH) {
    merged.research[item.id] = savedState.research?.[item.id] ?? baseState.research[item.id];
  }
  for (const item of GP_UPGRADES) {
    merged.gpUpgrades[item.id] = savedState.gpUpgrades?.[item.id] ?? baseState.gpUpgrades[item.id];
  }
  for (const item of GU_UPGRADES) {
    merged.guUpgrades[item.id] = savedState.guUpgrades?.[item.id] ?? baseState.guUpgrades[item.id];
  }
  for (const achievement of ACHIEVEMENTS) {
    merged.achievements[achievement.id] = savedState.achievements?.[achievement.id] ?? baseState.achievements[achievement.id];
  }

  return merged;
}

function saveGame() {
  state.lastUpdate = Date.now();
  localStorage.setItem(SAVE_KEY, JSON.stringify({ version: APP_SAVE_VERSION, state }));
}

function exportSave() {
  saveGame();
  const raw = localStorage.getItem(SAVE_KEY);
  const encoded = btoa(unescape(encodeURIComponent(raw)));

  if (navigator.clipboard?.writeText) {
    navigator.clipboard.writeText(encoded).then(() => {
      flashButton(document.getElementById("export-button"), "Copied");
    }).catch(() => {
      prompt("Copy your save data:", encoded);
    });
    return;
  }

  prompt("Copy your save data:", encoded);
}

function importSave() {
  const encoded = prompt("Paste your save data:");
  if (!encoded) {
    return;
  }

  try {
    const raw = decodeURIComponent(escape(atob(encoded.trim())));
    const parsed = JSON.parse(raw);
    if (!parsed?.state) {
      throw new Error("Invalid save");
    }

    localStorage.setItem(SAVE_KEY, raw);
    loadGame();
    uiDirty = true;
    flashButton(document.getElementById("import-button"), "Imported");
  } catch (error) {
    console.warn(error);
    flashButton(document.getElementById("import-button"), "Failed");
  }
}

function wipeSave() {
  if (!confirm("Delete the current save and restart?")) {
    return;
  }

  localStorage.removeItem(SAVE_KEY);
  loadGame();
  uiDirty = true;
}
