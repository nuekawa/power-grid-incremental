function rebuildResourcePanel() {
  const panel = document.querySelector(".resource-panel");
  if (!panel) {
    return;
  }

  panel.innerHTML = `
    <article>
      <span class="resource-label">Total Power</span>
      <strong class="resource-value" id="total-power">0 W</strong>
    </article>
    <article>
      <span class="resource-label">Grid Points</span>
      <strong class="resource-value gold" id="gp">0</strong>
    </article>
    <article>
      <span class="resource-label">Union Point</span>
      <strong class="resource-value violet" id="gu">0</strong>
    </article>
  `;
}

function rebuildSidebar() {
  const sidebar = document.querySelector(".sidebar-panel");
  if (!sidebar) {
    return;
  }

  const tabClass = "tab-strip-six";
  sidebar.innerHTML = `
    <nav class="tab-strip ${tabClass}">
      <button class="tab-button active" data-tab-button="upgrades">Upgrades</button>
      <button class="tab-button" data-tab-button="research">Research</button>
      <button class="tab-button" data-tab-button="transmission">Transmission</button>
      <button class="tab-button" data-tab-button="grid-unification">Grid Unification</button>
      <button class="tab-button" data-tab-button="stats">Stats</button>
      <button class="tab-button" data-tab-button="settings">Settings</button>
    </nav>
    <div class="tab-content">
      <section class="tab-panel" data-tab-panel="upgrades">
        <h2>Facility Upgrades</h2>
        <div id="upgrades-content" class="system-list"></div>
      </section>
      <section class="tab-panel" data-tab-panel="research" hidden>
        <h2>Research</h2>
        <div id="research-content" class="system-list"></div>
      </section>
      <section class="tab-panel" data-tab-panel="transmission" hidden>
        <h2>Transmission</h2>
        <div id="transmission-content" class="system-list"></div>
      </section>
      <section class="tab-panel" data-tab-panel="grid-unification" hidden>
        <h2>Grid Unification</h2>
        <div id="grid-unification-content" class="system-list"></div>
      </section>
      <section class="tab-panel" data-tab-panel="stats" hidden>
        <h2>Stats</h2>
        <div id="stats-content" class="system-list"></div>
      </section>
      <section class="tab-panel" data-tab-panel="settings" hidden>
        <h2>Settings</h2>
        <div id="settings-content" class="system-list"></div>
      </section>
      ${getDebugTabPanelMarkup()}
    </div>
  `;
}

function getDebugTabPanelMarkup() {
  return DEBUG_MENU.enabled ? `<section class="tab-panel" data-tab-panel="${DEBUG_MENU.tabId}" hidden><h2>Debug</h2><div id="debug-content" class="system-list"></div></section>` : "";
}

function cacheDom() {
  dom.power = document.getElementById("power");
  dom.totalPower = document.getElementById("total-power");
  dom.pps = document.getElementById("pps");
  dom.gp = document.getElementById("gp");
  dom.gu = document.getElementById("gu");
  dom.buyModeButtons = [...document.querySelectorAll("[data-buy-mode]")];
  dom.generators = document.getElementById("generator-list");
  dom.tabs = [...document.querySelectorAll("[data-tab-button]")];
  dom.tabPanels = [...document.querySelectorAll("[data-tab-panel]")];
  dom.upgradesContent = document.getElementById("upgrades-content");
  dom.researchContent = document.getElementById("research-content");
  dom.transmissionContent = document.getElementById("transmission-content");
  dom.gridUnificationContent = document.getElementById("grid-unification-content");
  dom.statsContent = document.getElementById("stats-content");
  dom.settingsContent = document.getElementById("settings-content");
  dom.debugContent = document.getElementById("debug-content");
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
          <span data-role="count">0 owned</span>
          <span data-role="output">0 W/s each</span>
        </div>
      </div>
      <div class="generator-actions">
        <div class="generator-costs">
          <span data-role="cost">Cost: 0 W</span>
          <span data-role="total-output">Total: 0 W/s</span>
        </div>
        <button class="buy-button">Buy</button>
      </div>
    `;
    card.querySelector("button").addEventListener("click", () => buyGenerator(generator.id));
    dom.generators.appendChild(card);
  }
}

function buildSystemCards() {
  dom.upgradesContent.innerHTML = createSystemSection("W Upgrades", FACILITY_UPGRADES_V2, "facility");
  dom.researchContent.innerHTML = createResearchMarkup();
  dom.transmissionContent.innerHTML = `<div id="transmission-execute"></div>${createSystemSection("GP Upgrades", GP_UPGRADES, "gp")}`;
  dom.gridUnificationContent.innerHTML = `<div id="gu-execute"></div>${createSystemSection("UP Upgrades", GU_UPGRADES, "gu")}`;
  dom.statsContent.innerHTML = `<div id="stats-records"></div><div id="stats-achievements"></div>`;
  dom.settingsContent.innerHTML = `
    <div class="settings-actions">
      <button class="panel-button" id="save-button">Save</button>
      <button class="panel-button" id="export-button">Export</button>
      <button class="panel-button" id="import-button">Import</button>
      <button class="panel-button danger-button" id="wipe-button">Wipe Save</button>
      ${DEBUG_MENU.enabled ? '<button class="panel-button" id="open-debug-button">Open Debug Menu</button>' : ""}
    </div>
    <div class="settings-note">セーブ、書き出し、読み込み、初期化はここから実行できます。</div>
  `;

  if (dom.debugContent) {
    dom.debugContent.innerHTML = getDebugMenuMarkup();
  }

  document.querySelectorAll("[data-upgrade-kind]").forEach((button) => {
    button.addEventListener("click", () => buySystemUpgrade(button.dataset.upgradeKind, button.dataset.upgradeId));
  });
  dom.researchContent.addEventListener("click", handleResearchContentClick);

  document.getElementById("save-button").addEventListener("click", () => {
    saveGame();
    flashButton(document.getElementById("save-button"), "Saved");
  });
  document.getElementById("export-button").addEventListener("click", exportSave);
  document.getElementById("import-button").addEventListener("click", importSave);
  document.getElementById("wipe-button").addEventListener("click", wipeSave);

  const openDebugButton = document.getElementById("open-debug-button");
  if (openDebugButton) {
    openDebugButton.addEventListener("click", () => activateTab(DEBUG_MENU.tabId));
  }

  bindDebugMenuEvents();
}

function createSystemSection(title, items, kind) {
  const cards = items
    .map((item) => `
      <article class="system-card" id="${kind}-${item.id}">
        <div class="system-copy">
          <h3>${item.name}</h3>
          <p>${item.description}</p>
          <span class="system-cost" data-role="cost"></span>
        </div>
        <button class="panel-button" data-upgrade-kind="${kind}" data-upgrade-id="${item.id}">Buy</button>
      </article>
    `)
    .join("");

  return `<section class="system-section"><h3>${title}</h3><div class="system-section-list">${cards}</div></section>`;
}

function createResearchMarkup() {
  const purchased = W_RESEARCH.filter((item) => hasFlag("research", item.id)).length;

  return `
    <section class="research-summary">
      <article>
        <strong>${purchased}/${W_RESEARCH.length}</strong>
        <span>Unlocked Nodes</span>
      </article>
      <article>
        <strong>${formatPower(state?.power || 0)} W</strong>
        <span>Research Budget</span>
      </article>
    </section>
    <section class="system-section research-tree-section">
      <h3>Research Tree</h3>
      <p class="settings-note">中央から外側へ研究が広がります。前提研究を満たせば、すべてのノードを順番に購入できます。</p>
      <div class="research-tree-board">
        <svg class="research-tree-links" aria-hidden="true"></svg>
        ${W_RESEARCH.map(createResearchNodeMarkup).join("")}
      </div>
    </section>
  `;
}

function createResearchNodeMarkup(node) {
  const requires = node.requires?.map(getResearchName).join(" / ") || "Root";
  const effectText = describeResearchEffects(node);

  return `
    <article
      class="research-tree-node"
      id="research-${node.id}"
      style="--research-column:${node.lane}; --research-row:${node.tier};"
    >
      <div class="research-hover-zone">
        <div class="research-node-head">
          <span class="research-chip">${node.shortLabel}</span>
        </div>
        <div class="research-copy">
          <h4>${node.name}</h4>
        </div>
        <div class="research-tooltip" role="tooltip">
          <h5>${node.name}</h5>
          <p>${node.description}</p>
          <div class="research-tooltip-meta">
            <span>Effect: ${effectText}</span>
            <span>Requires: ${requires}</span>
            <span data-role="cost-meta">Cost: ${formatPower(node.cost)} W</span>
          </div>
        </div>
      </div>
      <div class="research-node-actions">
        <button class="panel-button" type="button" data-research-id="${node.id}">Research</button>
      </div>
    </article>
  `;
}

function handleResearchContentClick(event) {
  const button = event.target.closest("[data-research-id]");
  if (!button || button.disabled) {
    return;
  }
  handleResearchButtonClick(button.dataset.researchId, button);
}

function handleResearchButtonClick(id, button) {
  const node = getUpgradeByKind("research", id);
  if (!node) {
    return;
  }

  if (hasFlag("research", id)) {
    flashButton(button, "Done");
    return;
  }

  if (!isResearchUnlocked(node)) {
    flashButton(button, "Locked");
    return;
  }

  if (toDecimal(state.power).lt(getResearchCost(node))) {
    flashButton(button, "Need Power");
    return;
  }

  buyResearchNode(id);
  flashButton(button, "Done");
}

function getResearchName(id) {
  return W_RESEARCH.find((item) => item.id === id)?.name || id;
}

function describeResearchEffects(node) {
  return getNodeEffects(node)
    .map((effect) => {
      if (effect.type === "output_mult") {
        return `Output x${formatPower(effect.value)}`;
      }
      if (effect.type === "cost_mult") {
        return `Cost ${Math.round((1 - effect.value) * 100)}% off`;
      }
      if (effect.type === "offline_cap_bonus") {
        return `Offline +${Math.round(effect.value / 3600)}h`;
      }
      if (effect.type === "offline_efficiency_bonus") {
        return `Offline +${Math.round(effect.value * 100)}%`;
      }
      if (effect.type === "gp_gain_mult") {
        return `GP gain x${formatPower(effect.value)}`;
      }
      if (effect.type === "transmission_mult") {
        return `Transmission x${formatPower(effect.value)}`;
      }
      return effect.type;
    })
    .join(" | ");
}

function getDebugMenuMarkup() {
  if (!DEBUG_MENU.enabled) {
    return "";
  }

  return `
    <section class="system-section debug-section">
      <h3>Quick Actions</h3>
      <div class="debug-button-grid">
        <button class="panel-button" data-debug-action="power_small">+1e3 W</button>
        <button class="panel-button" data-debug-action="power_medium">+1e6 W</button>
        <button class="panel-button" data-debug-action="power_large">+1e12 W</button>
        <button class="panel-button" data-debug-action="power_huge">+1e18 W</button>
        <button class="panel-button" data-debug-action="power_extreme">+1e24 W</button>
        <button class="panel-button" data-debug-action="power_astronomical">+1e30 W</button>
        <button class="panel-button" data-debug-action="power_cosmic">+1e36 W</button>
        <button class="panel-button" data-debug-action="power_transcendent">+1e42 W</button>
        <button class="panel-button" data-debug-action="power_omega">+1e48 W</button>
        <button class="panel-button" data-debug-action="gp">+10 GP</button>
        <button class="panel-button" data-debug-action="gu">+1 UP</button>
        <button class="panel-button" data-debug-action="buy_all_generators">Unlock Generators</button>
        <button class="panel-button" data-debug-action="complete_facility">Facility Upgrades</button>
        <button class="panel-button" data-debug-action="complete_research">Research</button>
        <button class="panel-button" data-debug-action="complete_gp">GP Upgrades</button>
        <button class="panel-button" data-debug-action="complete_gu">UP Upgrades</button>
        <button class="panel-button" data-debug-action="transmission_ready">Transmission Ready</button>
        <button class="panel-button" data-debug-action="gu_ready">UP Ready</button>
      </div>
    </section>
    <section class="system-section debug-section">
      <h3>Snapshot</h3>
      <div class="stat-list">
        <article><strong>Power</strong><span id="debug-power-value">0 W</span></article>
        <article><strong>Total Power</strong><span id="debug-total-power-value">0 W</span></article>
        <article><strong>Grid Points</strong><span id="debug-gp-value">0</span></article>
        <article><strong>Union Point</strong><span id="debug-gu-value">0</span></article>
      </div>
      <div class="settings-note"><code>DEBUG_MENU.enabled</code> が false のとき、このタブは表示されません。</div>
    </section>
  `;
}

function bindDebugMenuEvents() {
  if (!dom.debugContent) {
    return;
  }

  dom.debugContent.querySelectorAll("[data-debug-action]").forEach((button) => {
    button.addEventListener("click", () => runDebugAction(button.dataset.debugAction, button));
  });
}

function runDebugAction(action, button) {
  if (!state) {
    return;
  }

  if (DEBUG_POWER_GRANTS[action]) {
    const grant = toDecimal(DEBUG_POWER_GRANTS[action]);
    state.power = serializeDecimal(toDecimal(state.power).plus(grant));
    state.totalPower = serializeDecimal(toDecimal(state.totalPower).plus(grant));
    state.stats.totalGenerated = serializeDecimal(toDecimal(state.stats.totalGenerated).plus(grant));
  } else if (action === "gp") {
    state.gridPoints = serializeDecimal(toDecimal(state.gridPoints).plus(10));
  } else if (action === "gu") {
    state.gridUnification = serializeDecimal(toDecimal(state.gridUnification).plus(1));
  } else if (action === "buy_all_generators") {
    for (const generator of GENERATORS) {
      state.generators[generator.id].count = serializeDecimal(Decimal.max(getGeneratorCount(generator.id), 1));
    }
  } else if (action === "complete_facility") {
  for (const upgrade of FACILITY_UPGRADES_V2) {
      state.facilityUpgrades[upgrade.id] = true;
    }
  } else if (action === "complete_research") {
    for (const node of W_RESEARCH) {
      state.research[node.id] = true;
    }
  } else if (action === "complete_gp") {
    for (const upgrade of GP_UPGRADES) {
      state.gpUpgrades[upgrade.id] = true;
    }
  } else if (action === "complete_gu") {
    for (const upgrade of GU_UPGRADES) {
      state.guUpgrades[upgrade.id] = true;
    }
  } else if (action === "transmission_ready") {
    const threshold = toDecimal(PRESTIGE_LAYERS[0].unlockAtTotalPower);
    state.totalPower = serializeDecimal(Decimal.max(toDecimal(state.totalPower), threshold));
    state.power = serializeDecimal(Decimal.max(toDecimal(state.power), threshold));
  } else if (action === "gu_ready") {
    const threshold = toDecimal(PRESTIGE_LAYERS[1].unlockAtTotalPower);
    state.totalPower = serializeDecimal(Decimal.max(toDecimal(state.totalPower), threshold));
    state.power = serializeDecimal(Decimal.max(toDecimal(state.power), threshold));
  }

  updateAchievements();
  uiDirty = true;
  renderAll();

  if (button) {
    flashButton(button, "Applied");
  }
}

function renderAll() {
  renderHeader();
  renderBuyModeButtons();
  renderGenerators();
  renderSystems();
  activateTab(document.body.dataset.activeTab || document.querySelector("[data-tab-button].active")?.dataset.tabButton || "upgrades");
}

function renderHeader() {
  dom.power.textContent = `${formatPower(state.power)} W`;
  dom.totalPower.textContent = `${formatPower(state.totalPower)} W`;
  dom.pps.textContent = `${formatPower(getCurrentPps())} W/s`;
  dom.gp.textContent = formatPrestigeValue(state.gridPoints);
  dom.gu.textContent = formatPrestigeValue(state.gridUnification);
}

function renderBuyModeButtons() {
  dom.buyModeButtons.forEach((button) => {
    button.classList.toggle("active", button.dataset.buyMode === state.buyMode);
  });
}

function renderGenerators() {
  const availablePower = toDecimal(state.power);
  const researchMultiplier = getResearchOutputMultiplier();
  const globalUpgradeMultiplier = getGlobalUpgradeOutputMultiplier();
  const transmissionMultiplier = getTransmissionOutputMultiplier();
  const guMultiplier = getGuOutputMultiplier();

  for (const generator of GENERATORS) {
    const card = document.getElementById(`generator-${generator.id}`);
    const count = getGeneratorCount(generator.id);
    const visible = isGeneratorVisible(generator.id);
    card.hidden = !visible;

    if (!visible) {
      continue;
    }

    const result = state.buyMode === "max" ? getMaxAffordable(generator) : null;
    const amount = result ? result.count : Number(state.buyMode);
    const cost = result ? result.cost : getGeneratorCost(generator, amount);
    const eachOutput = toDecimal(generator.baseOutput)
      .times(getFacilityMultiplier(generator.id))
      .times(researchMultiplier)
      .times(globalUpgradeMultiplier)
      .times(transmissionMultiplier)
      .times(guMultiplier);

    card.querySelector("[data-role='count']").textContent = `${formatWhole(count)} owned`;
    card.querySelector("[data-role='output']").textContent = `${formatPower(eachOutput)} W/s each`;
    card.querySelector("[data-role='total-output']").textContent = `Total: ${formatPower(eachOutput.times(count))} W/s`;
    card.querySelector("[data-role='cost']").textContent =
      state.buyMode === "max" && amount > 0 ? `Cost (${amount}): ${formatPower(cost)} W` : `Cost: ${formatPower(cost)} W`;

    const button = card.querySelector("button");
    button.disabled = state.buyMode === "max" ? amount <= 0 : availablePower.lt(cost);
    button.textContent = state.buyMode === "max" ? "Buy Max" : `Buy x${state.buyMode}`;
  }
}

function renderSystems() {
  renderUpgradeSection("facility", FACILITY_UPGRADES_V2, "facilityUpgrades", "W");
  renderResearchTree();
  renderUpgradeSection("gp", GP_UPGRADES, "gpUpgrades", "GP");
  renderUpgradeSection("gu", GU_UPGRADES, "guUpgrades", "UP");
  renderTransmissionTab();
  renderGridUnificationTab();
  renderStatsTab();
  renderDebugMenu();
}

function renderDebugMenu() {
  if (!dom.debugContent) {
    return;
  }

  const power = document.getElementById("debug-power-value");
  const totalPower = document.getElementById("debug-total-power-value");
  const gp = document.getElementById("debug-gp-value");
  const gu = document.getElementById("debug-gu-value");

  if (power) {
    power.textContent = `${formatPower(state.power)} W`;
  }
  if (totalPower) {
    totalPower.textContent = `${formatPower(state.totalPower)} W`;
  }
  if (gp) {
    gp.textContent = formatPrestigeValue(state.gridPoints);
  }
  if (gu) {
    gu.textContent = formatPrestigeValue(state.gridUnification);
  }
}

function renderUpgradeSection(kind, items, collection, suffix) {
  for (const item of items) {
    const card = document.getElementById(`${kind}-${item.id}`);
    if (!card) {
      continue;
    }

    const unlocked = isSystemUpgradeUnlocked(kind, item);
    const purchased = hasFlag(collection, item.id);
    card.hidden = purchased || !unlocked;
    card.classList.toggle("purchased", purchased);

    if (purchased || !unlocked) {
      continue;
    }

    const cost = getSystemUpgradeCost(kind, item);
    card.querySelector("[data-role='cost']").textContent = `Cost: ${formatPower(cost)} ${suffix}`;

    const button = card.querySelector("button");
    button.disabled = getCurrencyAmount(kind).lt(cost);
    button.textContent = "Buy";
  }
}

function renderResearchTree() {
  const summaryCards = dom.researchContent.querySelectorAll(".research-summary strong");
  if (summaryCards[0]) {
    summaryCards[0].textContent = `${W_RESEARCH.filter((item) => hasFlag("research", item.id)).length}/${W_RESEARCH.length}`;
  }
  if (summaryCards[1]) {
    summaryCards[1].textContent = `${formatPower(state.power)} W`;
  }

  for (const node of W_RESEARCH) {
    const card = document.getElementById(`research-${node.id}`);
    if (!card) {
      continue;
    }

    const purchased = hasFlag("research", node.id);
    const unlocked = isResearchUnlocked(node);
    const cost = getResearchCost(node);
    const affordable = toDecimal(state.power).gte(cost);
    const button = card.querySelector("button");

    card.classList.toggle("purchased", purchased);
    card.classList.toggle("available", unlocked && !purchased);
    card.classList.toggle("locked", !unlocked && !purchased);
    const costMeta = card.querySelector("[data-role='cost-meta']");
    if (costMeta) {
      costMeta.textContent = `Cost: ${formatPower(cost)} W`;
    }
    button.disabled = purchased;
    button.textContent = purchased ? "Completed" : !unlocked ? "Locked" : affordable ? "Research" : "Need Power";
  }

  renderResearchConnections();
}

function renderResearchConnections() {
  const board = dom.researchContent?.querySelector(".research-tree-board");
  const svg = board?.querySelector(".research-tree-links");
  if (!board || !svg || board.offsetWidth <= 0 || board.offsetHeight <= 0) {
    return;
  }

  const boardRect = board.getBoundingClientRect();
  const paths = [];

  for (const node of W_RESEARCH) {
    const target = document.getElementById(`research-${node.id}`);
    if (!target || !node.requires?.length) {
      continue;
    }

    const targetRect = target.getBoundingClientRect();
    const endX = targetRect.left - boardRect.left + targetRect.width / 2;
    const endY = targetRect.top - boardRect.top + 18;

    for (const requiredId of node.requires) {
      const source = document.getElementById(`research-${requiredId}`);
      if (!source) {
        continue;
      }

      const sourceRect = source.getBoundingClientRect();
      const startX = sourceRect.left - boardRect.left + sourceRect.width / 2;
      const startY = sourceRect.bottom - boardRect.top - 18;
      const midY = startY + (endY - startY) / 2;
      const connectionState = getResearchConnectionState(requiredId, node.id);

      paths.push(`
        <path class="research-link-path ${connectionState}" d="M ${startX} ${startY} C ${startX} ${midY}, ${endX} ${midY}, ${endX} ${endY}" />
        <circle class="research-link-dot ${connectionState}" cx="${endX}" cy="${endY}" r="4" />
      `);
    }
  }

  svg.setAttribute("viewBox", `0 0 ${boardRect.width} ${boardRect.height}`);
  svg.setAttribute("width", `${boardRect.width}`);
  svg.setAttribute("height", `${boardRect.height}`);
  svg.innerHTML = paths.join("");
}

function getResearchConnectionState(sourceId, targetId) {
  const sourcePurchased = hasFlag("research", sourceId);
  const targetPurchased = hasFlag("research", targetId);
  const targetNode = getUpgradeByKind("research", targetId);
  const targetUnlocked = targetNode ? isResearchUnlocked(targetNode) : false;

  if (sourcePurchased && targetPurchased) {
    return "purchased";
  }
  if (sourcePurchased && targetUnlocked) {
    return "available";
  }
  return "locked";
}

function renderTransmissionTab() {
  const host = document.getElementById("transmission-execute");
  if (!host) {
    return;
  }

  if (!host.firstElementChild) {
    host.innerHTML = `
      <article class="panel-card prestige-execute prestige-gold">
        <div class="panel-card-copy">
          <h3 class="prestige-title prestige-title-gold">Execute Transmission</h3>
          <p data-role="description"></p>
          <p data-role="reward"></p>
          <p data-role="multiplier"></p>
        </div>
        <button class="panel-button prestige-button prestige-button-gold">Reset for GP</button>
      </article>
    `;
    host.querySelector("button").addEventListener("click", executeTransmission);
  }

  const reward = getTransmissionReward();
  host.querySelector("[data-role='description']").textContent = PRESTIGE_LAYERS[0].description;
  host.querySelector("[data-role='reward']").textContent = `Reward: ${formatPrestigeValue(reward)} GP`;
  host.querySelector("[data-role='multiplier']").textContent = `Current multiplier: x${formatPower(getTransmissionOutputMultiplier())}`;

  const button = host.querySelector("button");
  button.disabled = !reward.gt(0);
}

function renderGridUnificationTab() {
  const host = document.getElementById("gu-execute");
  if (!host) {
    return;
  }

  if (!host.firstElementChild) {
    host.innerHTML = `
      <article class="panel-card prestige-execute prestige-violet">
        <div class="panel-card-copy">
          <h3 class="prestige-title prestige-title-violet">Execute Grid Unification</h3>
          <p data-role="description"></p>
          <p data-role="reward"></p>
          <p data-role="multiplier"></p>
        </div>
        <button class="panel-button prestige-button prestige-button-violet">Reset for UP</button>
      </article>
    `;
    host.querySelector("button").addEventListener("click", executeGridUnification);
  }

  const reward = getGridUnificationReward();
  host.querySelector("[data-role='description']").textContent = PRESTIGE_LAYERS[1].description;
  host.querySelector("[data-role='reward']").textContent = `Reward: ${formatPrestigeValue(reward)} UP`;
  host.querySelector("[data-role='multiplier']").textContent = `Current multiplier: x${formatPower(getGuOutputMultiplier())}`;

  const button = host.querySelector("button");
  button.disabled = !reward.gt(0);
}

function renderStatsTab() {
  const unlockedAchievementCount = getUnlockedAchievementCount();
  document.getElementById("stats-records").innerHTML = `
    <section class="system-section">
      <h3>Records</h3>
      <div class="stat-list">
        <article><strong>Play Time</strong><span>${formatDuration(state.stats.playTime)}</span></article>
        <article><strong>Total Generated</strong><span>${formatPower(state.stats.totalGenerated)} W</span></article>
        <article><strong>Total Spent</strong><span>${formatPower(state.stats.totalSpent)} W</span></article>
        <article><strong>Best PPS</strong><span>${formatPower(state.stats.bestPps)} W/s</span></article>
        <article><strong>Transmission Count</strong><span>${state.stats.transmissionCount}</span></article>
        <article><strong>Grid Unification Count</strong><span>${state.stats.gridUnificationCount}</span></article>
        <article><strong>Achievements</strong><span>${unlockedAchievementCount}/${ACHIEVEMENTS.length}</span></article>
        <article><strong>Achievement Bonus</strong><span>+${unlockedAchievementCount}% PPS</span></article>
      </div>
    </section>
  `;

  const achievementCards = ACHIEVEMENTS.map((achievement) => {
    const unlocked = Boolean(state.achievements?.[achievement.id]);
    return `
      <article class="system-card ${unlocked ? "purchased" : ""}">
        <div class="system-copy">
          <h3>${achievement.name}</h3>
          <p>${achievement.description}</p>
          <span class="system-cost">${unlocked ? "Unlocked" : "Locked"}</span>
        </div>
      </article>
    `;
  }).join("");

  document.getElementById("stats-achievements").innerHTML = `
    <section class="system-section">
      <h3>Achievements (${unlockedAchievementCount}/${ACHIEVEMENTS.length})</h3>
      <div class="system-section-list">${achievementCards}</div>
    </section>
  `;
}

function flashButton(button, label) {
  const original = button.textContent;
  button.textContent = label;
  setTimeout(() => {
    button.textContent = original;
  }, 1000);
}

function formatPower(value) {
  const number = toDecimal(value).toNumber();
  if (!Number.isFinite(number)) {
    return "Infinity";
  }
  if (number < 1000) {
    return number.toFixed(number >= 100 ? 0 : number >= 10 ? 1 : 2).replace(/\.0+$/, "");
  }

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
        return `${(number / unit.threshold).toFixed(2).replace(/\.0+$/, "")}${unit.suffix}`;
      }
    }
  }

  return number.toExponential(2).replace("+", "");
}

function formatWhole(value) {
  return Math.floor(toDecimal(value).toNumber()).toString();
}

function formatPrestigeValue(value) {
  const number = Math.floor(toDecimal(value).toNumber());
  if (!Number.isFinite(number)) {
    return "Infinity";
  }
  if (number < 1000) {
    return number.toString();
  }

  return number.toExponential(2).replace("+", "");
}

function formatDuration(seconds) {
  const total = Math.floor(seconds);
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const remaining = total % 60;
  return [hours, minutes, remaining].map((item) => String(item).padStart(2, "0")).join(":");
}

