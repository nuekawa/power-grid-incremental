const dom = {};
let state = null;
let lastFrameTime = performance.now();
let uiDirty = true;
let lastSaveAt = 0;

document.addEventListener("DOMContentLoaded", () => {
  normalizeHeaderLayout();
  cacheDom();
  loadGame();
  bindEvents();
  buildGeneratorList();
  buildResearchList();
  renderAll();
  requestAnimationFrame(gameLoop);
});

function normalizeHeaderLayout() {
  const brandPanel = document.querySelector(".brand-panel");
  const resourcePanel = document.querySelector(".resource-panel");
  if (!brandPanel || !resourcePanel) return;

  let heroPower = brandPanel.querySelector(".hero-power");
  if (!heroPower) {
    heroPower = document.createElement("div");
    heroPower.className = "hero-power";
    const title = brandPanel.querySelector("h1");
    if (title?.nextSibling) {
      brandPanel.insertBefore(heroPower, title.nextSibling);
    } else {
      brandPanel.appendChild(heroPower);
    }
  }

  let label = heroPower.querySelector(".resource-label");
  if (!label) {
    label = document.createElement("span");
    label.className = "resource-label";
    label.textContent = "Current Power";
    heroPower.appendChild(label);
  }

  const powerNode = document.getElementById("power");
  if (powerNode) {
    const oldArticle = powerNode.closest("article");
    powerNode.className = "hero-power-value";
    heroPower.appendChild(powerNode);
    if (oldArticle && oldArticle.parentElement === resourcePanel) {
      oldArticle.remove();
    }
  }

  const ppsNode = document.getElementById("pps");
  if (ppsNode) {
    const oldArticle = ppsNode.closest("article");
    ppsNode.className = "hero-power-subvalue";
    heroPower.appendChild(ppsNode);
    if (oldArticle && oldArticle.parentElement === resourcePanel) {
      oldArticle.remove();
    }
  }
}

function cacheDom() {
  dom.power = document.getElementById("power");
  dom.totalPower = document.getElementById("total-power");
  dom.pps = document.getElementById("pps");
  dom.gp = document.getElementById("gp");
  dom.researchGp = document.getElementById("research-gp");
  dom.researchParallelNote = document.querySelector(".research-summary article:last-child span");
  dom.researchList = document.getElementById("research-list");
  dom.buyModeButtons = Array.from(document.querySelectorAll("[data-buy-mode]"));
  dom.generators = document.getElementById("generator-list");
  dom.tabs = Array.from(document.querySelectorAll("[data-tab-button]"));
  dom.tabPanels = Array.from(document.querySelectorAll("[data-tab-panel]"));
  dom.saveButton = document.getElementById("save-button");
  dom.exportButton = document.getElementById("export-button");
  dom.importButton = document.getElementById("import-button");
  dom.wipeButton = document.getElementById("wipe-button");
  dom.transmissionCard = document.getElementById("transmission-card");
  dom.gridCard = document.getElementById("grid-card");
  dom.stats = {
    playTime: document.getElementById("stat-play-time"),
    spent: document.getElementById("stat-total-spent"),
    generated: document.getElementById("stat-total-generated"),
    offline: document.getElementById("stat-offline-cap")
  };
}

function createDefaultState() {
  return JSON.parse(JSON.stringify(STARTING_STATE));
}

function toDecimal(value) {
  return new Decimal(value || 0);
}

function serializeDecimal(decimal) {
  return toDecimal(decimal).toString();
}

function loadGame() {
  state = createDefaultState();

  try {
    const raw = localStorage.getItem("powerGridIncrementalSave");
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed.version === SAVE_VERSION && parsed.state) {
        state = mergeState(state, parsed.state);
      }
    }
  } catch (error) {
    console.warn("Failed to load save:", error);
  }

  applyOfflineProgress();
  state.lastUpdate = Date.now();
}

function mergeState(baseState, savedState) {
  const merged = createDefaultState();
  merged.power = savedState.power ?? baseState.power;
  merged.totalPower = savedState.totalPower ?? baseState.totalPower;
  merged.gridPoints = savedState.gridPoints ?? baseState.gridPoints;
  merged.unifiedPower = savedState.unifiedPower ?? baseState.unifiedPower;
  merged.buyMode = BUY_MODES.includes(savedState.buyMode) ? savedState.buyMode : baseState.buyMode;
  merged.lastUpdate = savedState.lastUpdate ?? 0;
  merged.stats.playTime = savedState.stats?.playTime ?? baseState.stats.playTime;
  merged.stats.totalSpent = savedState.stats?.totalSpent ?? baseState.stats.totalSpent;
  merged.stats.totalGenerated = savedState.stats?.totalGenerated ?? baseState.stats.totalGenerated;
  for (const research of RESEARCH_NODES) {
    merged.research[research.id] = savedState.research?.[research.id] ?? baseState.research[research.id];
  }

  for (const generator of GENERATORS) {
    merged.generators[generator.id] = {
      count: savedState.generators?.[generator.id]?.count ?? baseState.generators[generator.id].count,
      purchased: savedState.generators?.[generator.id]?.purchased ?? baseState.generators[generator.id].purchased
    };
  }

  return merged;
}

function applyOfflineProgress() {
  const lastUpdate = Number(state.lastUpdate || 0);
  if (!lastUpdate) return;

  const elapsedSeconds = Math.max(0, Math.floor((Date.now() - lastUpdate) / 1000));
  const cappedSeconds = Math.min(elapsedSeconds, getOfflineMaxSeconds());
  if (cappedSeconds <= 0) return;

  const offlineGain = getCurrentPps().times(cappedSeconds * getOfflineEfficiency());
  state.power = serializeDecimal(toDecimal(state.power).plus(offlineGain));
  state.totalPower = serializeDecimal(toDecimal(state.totalPower).plus(offlineGain));
  state.stats.totalGenerated = serializeDecimal(toDecimal(state.stats.totalGenerated).plus(offlineGain));
  uiDirty = true;
}

function bindEvents() {
  dom.buyModeButtons.forEach((button) => {
    button.addEventListener("click", () => {
      state.buyMode = button.dataset.buyMode;
      uiDirty = true;
      renderBuyModeButtons();
      renderGenerators();
    });
  });

  dom.tabs.forEach((button) => {
    button.addEventListener("click", () => activateTab(button.dataset.tabButton));
  });

  dom.saveButton.addEventListener("click", () => {
    saveGame();
    flashButton(dom.saveButton, "Saved");
  });

  dom.exportButton.addEventListener("click", exportSave);
  dom.importButton.addEventListener("click", importSave);
  dom.wipeButton.addEventListener("click", wipeSave);
}

function buildGeneratorList() {
  dom.generators.innerHTML = "";

  for (const generator of GENERATORS) {
    const card = document.createElement("article");
    card.className = "generator-card";
    card.id = `generator-${generator.id}`;
    card.innerHTML = `
      <div class="generator-main">
        <div class="generator-copy">
          <h3>${generator.name}</h3>
          <p>${generator.blurb}</p>
        </div>
        <div class="generator-meta">
          <span class="generator-count" data-role="count">0 owned</span>
          <span class="generator-output" data-role="output">0 W/s each</span>
        </div>
      </div>
      <div class="generator-actions">
        <div class="generator-costs">
          <span class="generator-next-cost" data-role="cost">Cost: 0 W</span>
          <span class="generator-total-output" data-role="total-output">Total: 0 W/s</span>
        </div>
        <button class="buy-button" data-generator-id="${generator.id}">Buy</button>
      </div>
    `;

    card.querySelector(".buy-button").addEventListener("click", () => buyGenerator(generator.id));
    dom.generators.appendChild(card);
  }
}

function buildResearchList() {
  if (!dom.researchList) return;
  dom.researchList.innerHTML = "";

  const sections = [
    { title: "Global Research", items: GLOBAL_RESEARCH },
    { title: "Generator Output Doubling", items: GENERATOR_RESEARCH }
  ];

  for (const section of sections) {
    const wrapper = document.createElement("section");
    wrapper.className = "research-section";
    wrapper.innerHTML = `<h3>${section.title}</h3><div class="research-section-list"></div>`;
    const list = wrapper.querySelector(".research-section-list");

    for (const research of section.items) {
      const card = document.createElement("article");
      card.className = "research-card";
      card.id = `research-${research.id}`;
      card.innerHTML = `
        <div class="research-copy">
          <h4>${research.name}</h4>
          <p>${research.description}</p>
          <span class="research-cost" data-role="cost">${research.cost} GP</span>
        </div>
        <button class="panel-button research-button" data-research-id="${research.id}">Research</button>
      `;
      card.querySelector("button").addEventListener("click", () => buyResearch(research.id));
      list.appendChild(card);
    }

    dom.researchList.appendChild(wrapper);
  }
}

function activateTab(tabId) {
  dom.tabs.forEach((button) => {
    button.classList.toggle("active", button.dataset.tabButton === tabId);
  });

  dom.tabPanels.forEach((panel) => {
    panel.hidden = panel.dataset.tabPanel !== tabId;
  });
}

function gameLoop(now) {
  const delta = Math.min((now - lastFrameTime) / 1000, 1);
  lastFrameTime = now;

  tick(delta);
  maybeAutosave();

  if (uiDirty) {
    renderAll();
    uiDirty = false;
  }

  requestAnimationFrame(gameLoop);
}

function tick(deltaSeconds) {
  const pps = getCurrentPps();
  const generated = pps.times(deltaSeconds);

  state.power = serializeDecimal(toDecimal(state.power).plus(generated));
  state.totalPower = serializeDecimal(toDecimal(state.totalPower).plus(generated));
  state.stats.totalGenerated = serializeDecimal(toDecimal(state.stats.totalGenerated).plus(generated));
  state.stats.playTime += deltaSeconds;
  state.lastUpdate = Date.now();
  uiDirty = true;
}

function maybeAutosave() {
  const now = Date.now();
  if (now - lastSaveAt < SAVE_INTERVAL_MS) return;
  saveGame();
  lastSaveAt = now;
}

function saveGame() {
  try {
    state.lastUpdate = Date.now();
    localStorage.setItem("powerGridIncrementalSave", JSON.stringify({
      version: SAVE_VERSION,
      state
    }));
  } catch (error) {
    console.warn("Failed to save:", error);
  }
}

function exportSave() {
  saveGame();
  const raw = localStorage.getItem("powerGridIncrementalSave");
  if (!raw) return;
  const encoded = btoa(unescape(encodeURIComponent(raw)));

  if (navigator.clipboard?.writeText) {
    navigator.clipboard.writeText(encoded)
      .then(() => flashButton(dom.exportButton, "Copied"))
      .catch(() => {
        prompt("Copy your save data:", encoded);
        flashButton(dom.exportButton, "Prompted");
      });
    return;
  }

  prompt("Copy your save data:", encoded);
  flashButton(dom.exportButton, "Prompted");
}

function importSave() {
  const encoded = prompt("Paste your save data:");
  if (!encoded) return;

  try {
    const raw = decodeURIComponent(escape(atob(encoded.trim())));
    const parsed = JSON.parse(raw);
    if (!parsed?.state) throw new Error("Invalid save format");
    localStorage.setItem("powerGridIncrementalSave", raw);
    loadGame();
    renderAll();
    flashButton(dom.importButton, "Imported");
  } catch (error) {
    console.warn(error);
    flashButton(dom.importButton, "Import failed");
  }
}

function wipeSave() {
  const confirmed = confirm("Delete the current save and restart?");
  if (!confirmed) return;
  localStorage.removeItem("powerGridIncrementalSave");
  loadGame();
  buildGeneratorList();
  renderAll();
  flashButton(dom.wipeButton, "Wiped");
}

function getGeneratorState(generatorId) {
  return state.generators[generatorId];
}

function getGeneratorCount(generatorId) {
  return toDecimal(getGeneratorState(generatorId).count);
}

function getGeneratorMultiplier() {
  const gp = toDecimal(state.gridPoints);
  return gp.div(25).plus(1);
}

function hasResearch(researchId) {
  return Boolean(state.research?.[researchId]);
}

function getResearchById(researchId) {
  return RESEARCH_NODES.find((research) => research.id === researchId);
}

function getGlobalResearchOutputMultiplier() {
  let multiplier = new Decimal(1);
  for (const research of GLOBAL_RESEARCH) {
    if (research.effectType === "global_output_mult" && hasResearch(research.id)) {
      multiplier = multiplier.times(research.effectValue);
    }
  }
  return multiplier;
}

function getGlobalCostMultiplier() {
  let multiplier = new Decimal(1);
  for (const research of GLOBAL_RESEARCH) {
    if (research.effectType === "global_cost_mult" && hasResearch(research.id)) {
      multiplier = multiplier.times(research.effectValue);
    }
  }
  return multiplier;
}

function getGeneratorResearchMultiplier(generatorId) {
  const research = GENERATOR_RESEARCH.find((item) => item.generatorId === generatorId);
  if (!research || !hasResearch(research.id)) return new Decimal(1);
  return new Decimal(research.effectValue);
}

function getOfflineMaxSeconds() {
  let total = BASE_OFFLINE_MAX_SECONDS;
  for (const research of GLOBAL_RESEARCH) {
    if (research.effectType === "offline_cap_bonus" && hasResearch(research.id)) {
      total += research.effectValue;
    }
  }
  return total;
}

function getOfflineEfficiency() {
  let total = BASE_OFFLINE_EFFICIENCY;
  for (const research of GLOBAL_RESEARCH) {
    if (research.effectType === "offline_efficiency_bonus" && hasResearch(research.id)) {
      total += research.effectValue;
    }
  }
  return total;
}

function isResearchUnlocked(research) {
  const transmissionUnlocked = toDecimal(state.totalPower).gte(PRESTIGE_LAYERS[0].unlockAtTotalPower) || toDecimal(state.gridPoints).gt(0);
  if (!transmissionUnlocked) return false;
  if (research.requires?.some((requirement) => !hasResearch(requirement))) return false;
  if (!research.generatorId) return true;
  const generator = GENERATORS.find((item) => item.id === research.generatorId);
  return getGeneratorCount(research.generatorId).gt(0) || toDecimal(state.totalPower).gte(generator?.unlockAt || 0);
}

function buyResearch(researchId) {
  const research = getResearchById(researchId);
  if (!research || hasResearch(researchId) || !isResearchUnlocked(research)) return;
  const cost = new Decimal(research.cost);
  if (toDecimal(state.gridPoints).lt(cost)) return;

  state.gridPoints = serializeDecimal(toDecimal(state.gridPoints).minus(cost));
  state.research[researchId] = true;
  uiDirty = true;
}

function getCurrentPps() {
  const transmissionMultiplier = getGeneratorMultiplier();
  const researchMultiplier = getGlobalResearchOutputMultiplier();
  let total = new Decimal(0);

  for (const generator of GENERATORS) {
    const count = getGeneratorCount(generator.id);
    if (count.lte(0)) continue;
    const perGeneratorMultiplier = getGeneratorResearchMultiplier(generator.id);
    total = total.plus(
      toDecimal(generator.baseOutput)
        .times(count)
        .times(transmissionMultiplier)
        .times(researchMultiplier)
        .times(perGeneratorMultiplier)
    );
  }

  return total;
}

function getGeneratorCost(generator, purchaseCount) {
  const owned = getGeneratorCount(generator.id);
  const baseCost = toDecimal(generator.baseCost);
  const rate = new Decimal(BASE_COST_RATE);
  const costMultiplier = getGlobalCostMultiplier();

  if (purchaseCount === "max") {
    return getMaxAffordable(generator).cost;
  }

  const amount = Number(purchaseCount);
  if (amount <= 0) return new Decimal(0);

  if (BASE_COST_RATE === 1) {
    return baseCost.times(amount).times(costMultiplier);
  }

  const startFactor = rate.pow(owned);
  const numerator = rate.pow(amount).minus(1);
  return baseCost.times(startFactor).times(numerator).div(rate.minus(1)).times(costMultiplier);
}

function getMaxAffordable(generator) {
  const currentPower = toDecimal(state.power);
  const owned = getGeneratorCount(generator.id).toNumber();
  const baseCost = toDecimal(generator.baseCost).toNumber();
  const rate = BASE_COST_RATE;
  const costMultiplier = getGlobalCostMultiplier().toNumber();

  if (currentPower.lte(0) || baseCost <= 0 || rate <= 1) {
    return { count: 0, cost: new Decimal(0) };
  }

  const scaledBase = baseCost * costMultiplier * Math.pow(rate, owned);
  const maxCount = Math.floor(Math.log((currentPower.toNumber() * (rate - 1)) / scaledBase + 1) / Math.log(rate));

  if (!Number.isFinite(maxCount) || maxCount <= 0) {
    return { count: 0, cost: new Decimal(0) };
  }

  const cost = getGeometricSeriesCost(generator, maxCount);
  return { count: maxCount, cost };
}

function getGeometricSeriesCost(generator, amount) {
  const owned = getGeneratorCount(generator.id);
  const baseCost = toDecimal(generator.baseCost);
  const rate = new Decimal(BASE_COST_RATE);
  const costMultiplier = getGlobalCostMultiplier();
  const startFactor = rate.pow(owned);
  const numerator = rate.pow(amount).minus(1);
  return baseCost.times(startFactor).times(numerator).div(rate.minus(1)).times(costMultiplier);
}

function buyGenerator(generatorId) {
  const generator = GENERATORS.find((item) => item.id === generatorId);
  if (!generator) return;

  let purchaseCount = 0;
  let totalCost = new Decimal(0);

  if (state.buyMode === "max") {
    const result = getMaxAffordable(generator);
    purchaseCount = result.count;
    totalCost = result.cost;
  } else {
    purchaseCount = Number(state.buyMode);
    totalCost = getGeneratorCost(generator, state.buyMode);
  }

  if (purchaseCount <= 0) return;
  if (toDecimal(state.power).lt(totalCost)) return;

  const generatorState = getGeneratorState(generatorId);
  generatorState.count = serializeDecimal(toDecimal(generatorState.count).plus(purchaseCount));
  generatorState.purchased = serializeDecimal(toDecimal(generatorState.purchased).plus(purchaseCount));
  state.power = serializeDecimal(toDecimal(state.power).minus(totalCost));
  state.stats.totalSpent = serializeDecimal(toDecimal(state.stats.totalSpent).plus(totalCost));
  uiDirty = true;
}

function attemptTransmissionPrestige() {
  const reward = getTransmissionReward();
  if (reward.lte(0)) return;

  state.gridPoints = serializeDecimal(toDecimal(state.gridPoints).plus(reward));
  const preserved = {
    gridPoints: state.gridPoints,
    unifiedPower: state.unifiedPower,
    research: { ...state.research }
  };
  state = createDefaultState();
  state.gridPoints = preserved.gridPoints;
  state.unifiedPower = preserved.unifiedPower;
  state.research = preserved.research;
  state.lastUpdate = Date.now();
  buildGeneratorList();
  buildResearchList();
  uiDirty = true;
}

function getTransmissionReward() {
  const threshold = toDecimal(PRESTIGE_LAYERS[0].unlockAtTotalPower);
  const totalPower = toDecimal(state.totalPower);
  if (totalPower.lt(threshold)) return new Decimal(0);
  return totalPower.div(threshold).sqrt().floor();
}

function renderAll() {
  renderHeader();
  renderBuyModeButtons();
  renderGenerators();
  renderPrestige();
  renderResearch();
  renderStats();
  activateTab(document.querySelector("[data-tab-button].active")?.dataset.tabButton || "upgrades");
}

function renderHeader() {
  const pps = getCurrentPps();
  dom.power.textContent = `${formatPower(state.power)} W`;
  dom.totalPower.textContent = `${formatPower(state.totalPower)} W`;
  dom.pps.textContent = `${formatPower(pps)} W/s`;
  dom.gp.textContent = formatWhole(state.gridPoints);
}

function renderBuyModeButtons() {
  dom.buyModeButtons.forEach((button) => {
    button.classList.toggle("active", button.dataset.buyMode === state.buyMode);
  });
}

function renderGenerators() {
  const transmissionMultiplier = getGeneratorMultiplier();
  const researchMultiplier = getGlobalResearchOutputMultiplier();
  const availablePower = toDecimal(state.power);

  for (const generator of GENERATORS) {
    const card = document.getElementById(`generator-${generator.id}`);
    const count = getGeneratorCount(generator.id);
    const unlocked = availablePower.gte(generator.unlockAt) || count.gt(0) || toDecimal(state.totalPower).gte(generator.unlockAt);
    card.hidden = !unlocked;
    if (!unlocked) continue;

    const maxResult = state.buyMode === "max" ? getMaxAffordable(generator) : null;
    const purchaseAmount = maxResult ? maxResult.count : Number(state.buyMode);
    let purchaseCost = maxResult ? maxResult.cost : getGeneratorCost(generator, state.buyMode);

    if (state.buyMode === "max" && purchaseAmount <= 0) {
      purchaseCost = getGeometricSeriesCost(generator, 1);
    }

    const perGeneratorMultiplier = getGeneratorResearchMultiplier(generator.id);
    const eachOutput = toDecimal(generator.baseOutput)
      .times(transmissionMultiplier)
      .times(researchMultiplier)
      .times(perGeneratorMultiplier);
    const totalOutput = eachOutput.times(count);
    card.querySelector('[data-role="count"]').textContent = `${formatWhole(count)} owned`;
    card.querySelector('[data-role="output"]').textContent = `${formatPower(eachOutput)} W/s each`;
    card.querySelector('[data-role="cost"]').textContent = state.buyMode === "max" && purchaseAmount > 0
      ? `Cost (${purchaseAmount}): ${formatPower(purchaseCost)} W`
      : `Cost: ${formatPower(purchaseCost)} W`;
    card.querySelector('[data-role="total-output"]').textContent = `Total: ${formatPower(totalOutput)} W/s`;

    const buyButton = card.querySelector(".buy-button");
    buyButton.disabled = state.buyMode === "max" ? purchaseAmount <= 0 : availablePower.lt(purchaseCost);
    buyButton.textContent = state.buyMode === "max" ? "Buy Max" : `Buy x${state.buyMode}`;
  }
}

function renderResearch() {
  if (!dom.researchList || !dom.researchGp) return;
  dom.researchGp.textContent = `${formatWhole(state.gridPoints)} GP available`;
  if (dom.researchParallelNote) {
    dom.researchParallelNote.textContent = "すべての研究は並列に全回収可能です。";
  }

  for (const research of RESEARCH_NODES) {
    const card = document.getElementById(`research-${research.id}`);
    if (!card) continue;

    const unlocked = isResearchUnlocked(research);
    const purchased = hasResearch(research.id);
    const affordable = toDecimal(state.gridPoints).gte(research.cost);
    card.hidden = !unlocked && !purchased;
    card.classList.toggle("purchased", purchased);
    if (!unlocked && !purchased) continue;

    const costLabel = card.querySelector('[data-role="cost"]');
    const button = card.querySelector("button");
    costLabel.textContent = purchased ? "Completed" : `Cost: ${research.cost} GP`;
    button.disabled = purchased || !affordable;
    button.textContent = purchased ? "Completed" : "Research";
  }
}

function renderPrestige() {
  const transmissionReward = getTransmissionReward();
  const transmissionUnlocked = toDecimal(state.totalPower).gte(PRESTIGE_LAYERS[0].unlockAtTotalPower);
  const gridUnlocked = toDecimal(state.totalPower).gte(PRESTIGE_LAYERS[1].unlockAtTotalPower);

  dom.transmissionCard.innerHTML = `
    <div class="panel-card-copy prestige-copy prestige-copy-gold">
      <h3 class="prestige-title prestige-title-gold">${PRESTIGE_LAYERS[0].name}</h3>
      <p>${PRESTIGE_LAYERS[0].description}</p>
      <p>Unlock: ${formatPower(PRESTIGE_LAYERS[0].unlockAtTotalPower)} W total</p>
      <p>Next reward: ${formatWhole(transmissionReward)} GP</p>
      <p>Global multiplier: x${formatPower(getGeneratorMultiplier())}</p>
    </div>
    <button class="panel-button prestige-button prestige-button-gold" ${transmissionUnlocked && transmissionReward.gt(0) ? "" : "disabled"}>Reset for GP</button>
  `;
  dom.transmissionCard.querySelector("button").addEventListener("click", attemptTransmissionPrestige);

  dom.gridCard.innerHTML = `
    <div class="panel-card-copy prestige-copy prestige-copy-violet">
      <h3 class="prestige-title prestige-title-violet">${PRESTIGE_LAYERS[1].name}</h3>
      <p>${PRESTIGE_LAYERS[1].description}</p>
      <p>Unlock: ${formatPower(PRESTIGE_LAYERS[1].unlockAtTotalPower)} W total</p>
      <p>Status: ${gridUnlocked ? "Planned for next milestone build" : "Locked"}</p>
    </div>
    <button class="panel-button prestige-button prestige-button-violet" disabled>Coming Soon</button>
  `;
}

function renderStats() {
  dom.stats.playTime.textContent = formatDuration(state.stats.playTime);
  dom.stats.spent.textContent = `${formatPower(state.stats.totalSpent)} W`;
  dom.stats.generated.textContent = `${formatPower(state.stats.totalGenerated)} W`;
  dom.stats.offline.textContent = `${formatDuration(getOfflineMaxSeconds())} at ${Math.round(getOfflineEfficiency() * 100)}% efficiency`;
}

function formatPower(value) {
  const decimal = toDecimal(value);
  const number = decimal.toNumber();
  if (!Number.isFinite(number)) return "Infinity";
  if (number < 1000) return number.toFixed(number >= 100 ? 0 : number >= 10 ? 1 : 2).replace(/\.0+$/, "");

  const units = [
    { threshold: 1e15, suffix: "P" },
    { threshold: 1e12, suffix: "T" },
    { threshold: 1e9, suffix: "G" },
    { threshold: 1e6, suffix: "M" },
    { threshold: 1e3, suffix: "k" }
  ];

  if (number < 1e18) {
    for (const unit of units) {
      if (number >= unit.threshold) {
        return `${(number / unit.threshold).toFixed(number >= unit.threshold * 100 ? 0 : 2).replace(/\.0+$/, "")}${unit.suffix}`;
      }
    }
  }

  return number.toExponential(2).replace("+", "");
}

function formatWhole(value) {
  const decimal = toDecimal(value);
  const number = decimal.toNumber();
  if (number < 1000) return Math.floor(number).toString();
  return formatPower(number);
}

function formatDuration(seconds) {
  const totalSeconds = Math.floor(seconds);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const remaining = totalSeconds % 60;
  return [hours, minutes, remaining].map((value) => String(value).padStart(2, "0")).join(":");
}

function flashButton(button, label) {
  const original = button.dataset.originalLabel || button.textContent;
  button.dataset.originalLabel = original;
  button.textContent = label;
  setTimeout(() => {
    button.textContent = original;
  }, 1200);
}
