const SAVE_KEY = "powerGridIncrementalSave";
const APP_SAVE_VERSION = 4;

const FACILITY_UPGRADES = GENERATORS.map((generator, index) => ({
  id: `facility_${generator.id}`,
  generatorId: generator.id,
  name: `${generator.name} Retrofit`,
  description: `${generator.name} の出力を2倍にします。`,
  cost: new Decimal(generator.baseCost).times(Math.pow(18, Math.min(index + 1, 6))).toString(),
  effectValue: 2
}));

const W_RESEARCH = [
  {
    id: "research_grid_theory",
    name: "Grid Theory",
    shortLabel: "Core",
    description: "研究ツリーの起点。全設備の出力を20%上昇させます。",
    cost: "50000",
    tier: 1,
    lane: 2,
    effects: [{ type: "output_mult", value: 1.2 }]
  },
  {
    id: "research_load_balancing",
    name: "Load Balancing",
    shortLabel: "Flow",
    description: "送配電の流れを最適化し、設備コストを8%低下させます。",
    cost: "180000",
    tier: 2,
    lane: 1,
    requires: ["research_grid_theory"],
    effects: [{ type: "cost_mult", value: 0.92 }]
  },
  {
    id: "research_storage",
    name: "Storage Networks",
    shortLabel: "Cache",
    description: "蓄電網を整備し、オフライン上限時間を1時間延長します。",
    cost: "220000",
    tier: 2,
    lane: 3,
    requires: ["research_grid_theory"],
    effects: [{ type: "offline_cap_bonus", value: 3600 }]
  },
  {
    id: "research_dispatch_ai",
    name: "Dispatch AI",
    shortLabel: "AI",
    description: "需給制御AIで全設備の出力をさらに35%上昇させます。",
    cost: "900000",
    tier: 3,
    lane: 1,
    requires: ["research_load_balancing"],
    effects: [{ type: "output_mult", value: 1.35 }]
  },
  {
    id: "research_remote_ops",
    name: "Remote Operations",
    shortLabel: "Remote",
    description: "遠隔運用を確立し、オフライン収益効率を25%上昇させます。",
    cost: "1200000",
    tier: 3,
    lane: 3,
    requires: ["research_storage"],
    effects: [{ type: "offline_efficiency_bonus", value: 0.25 }]
  },
  {
    id: "research_forecasting",
    name: "Demand Forecasting",
    shortLabel: "Forecast",
    description: "需要予測により、出力+25%と設備コスト-7%を同時に得ます。",
    cost: "2800000",
    tier: 4,
    lane: 2,
    requires: ["research_dispatch_ai", "research_remote_ops"],
    effects: [
      { type: "output_mult", value: 1.25 },
      { type: "cost_mult", value: 0.93 }
    ]
  },
  {
    id: "research_focus_scaling",
    name: "Scaling Doctrine",
    shortLabel: "Scale",
    description: "成長特化。全設備の出力をさらに75%上昇させます。",
    cost: "9000000",
    tier: 5,
    lane: 1,
    requires: ["research_forecasting"],
    choiceGroup: "research_doctrine",
    effects: [{ type: "output_mult", value: 1.75 }]
  },
  {
    id: "research_focus_resilience",
    name: "Resilience Doctrine",
    shortLabel: "Resist",
    description: "安定運用特化。オフライン上限+2時間、効率+35%。",
    cost: "9000000",
    tier: 5,
    lane: 3,
    requires: ["research_forecasting"],
    choiceGroup: "research_doctrine",
    effects: [
      { type: "offline_cap_bonus", value: 7200 },
      { type: "offline_efficiency_bonus", value: 0.35 }
    ]
  }
];

const GP_UPGRADES = [
  { id: "gp_overclock", name: "Transmission Overclock", description: "Transmission由来の全体倍率を2倍にします。", cost: 2, effectType: "transmission_mult", effectValue: 2 },
  { id: "gp_cost_curve", name: "Cost Curve Flattening", description: "全設備の購入コストを15%低下させます。", cost: 4, effectType: "cost_mult", effectValue: 0.85 },
  { id: "gp_offline_router", name: "Offline Router", description: "オフライン収益効率を25%上昇させます。", cost: 6, effectType: "offline_efficiency_bonus", effectValue: 0.25 },
  { id: "gp_autonomy", name: "Autonomous Grid", description: "Transmission後もSolar Panelを1台確保します。", cost: 10, effectType: "starter_bonus", effectValue: 1 }
];

const GU_UPGRADES = [
  { id: "gu_resonance", name: "Unified Resonance", description: "全設備出力を3倍にします。", cost: 1, effectType: "global_output_mult", effectValue: 3 },
  { id: "gu_gp_flux", name: "GP Flux", description: "Transmissionで得られるGPを2倍にします。", cost: 2, effectType: "gp_gain_mult", effectValue: 2 },
  { id: "gu_singularity_cache", name: "Singularity Cache", description: "オフライン上限+2時間、効率+25%。", cost: 3, effectType: "offline_bundle", effectValue: 1 },
  { id: "gu_hyper_grid", name: "Hyper Grid", description: "Union Point由来の倍率を2倍にします。", cost: 5, effectType: "gu_mult", effectValue: 2 }
];

const ACHIEVEMENTS = [
  { name: "First Kilowatt", description: "合計出力1kW到達", check: (inputState) => toDecimal(inputState.stats.totalGenerated).gte(1000) },
  { name: "Regional Grid", description: "Transmission解放", check: (inputState) => toDecimal(inputState.stats.totalGenerated).gte(1000000) },
  { name: "Grid Architect", description: "GPを10獲得", check: (inputState) => toDecimal(inputState.gridPoints).gte(10) },
  { name: "Unifier", description: "UPを1獲得", check: (inputState) => toDecimal(inputState.gridUnification).gte(1) },
  { name: "Star Builder", description: "Dyson Swarmを1台所持", check: (inputState) => toDecimal(inputState.generators.dyson_swarm?.count || 0).gte(1) }
];

const dom = {};
let state = null;
let lastFrameTime = performance.now();
let lastSaveAt = 0;
let uiDirty = true;

const DEBUG_POWER_GRANTS = {
  power_small: "1e3",
  power_medium: "1e6",
  power_large: "1e12",
  power_huge: "1e18",
  power_extreme: "1e24",
  power_astronomical: "1e30",
  power_cosmic: "1e36",
  power_transcendent: "1e42",
  power_omega: "1e48"
};

const DEBUG_MENU = {
  enabled: true,
  tabId: "debug"
};

document.addEventListener("DOMContentLoaded", () => {
  rebuildResourcePanel();
  rebuildSidebar();
  cacheDom();
  loadGame();
  bindEvents();
  buildGeneratorList();
  buildSystemCards();
  renderAll();
  requestAnimationFrame(gameLoop);
});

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

  const tabClass = DEBUG_MENU.enabled ? "tab-strip-seven" : "tab-strip-six";
  sidebar.innerHTML = `
    <nav class="tab-strip ${tabClass}">
      <button class="tab-button active" data-tab-button="upgrades">Upgrades</button>
      <button class="tab-button" data-tab-button="research">Research</button>
      <button class="tab-button" data-tab-button="transmission">Transmission</button>
      <button class="tab-button" data-tab-button="grid-unification">Grid Unification</button>
      <button class="tab-button" data-tab-button="stats">Stats</button>
      <button class="tab-button" data-tab-button="settings">Settings</button>
      ${getDebugTabButtonMarkup()}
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

function getDebugTabButtonMarkup() {
  return DEBUG_MENU.enabled ? `<button class="tab-button" data-tab-button="${DEBUG_MENU.tabId}">Debug</button>` : "";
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
function createDefaultState() {
  const facilityUpgrades = {};
  const research = {};
  const gpUpgrades = {};
  const guUpgrades = {};

  for (const item of FACILITY_UPGRADES) {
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

  return {
    power: "0",
    totalPower: "0",
    gridPoints: "0",
    gridUnification: "0",
    buyMode: "1",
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
    guUpgrades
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
  merged.lastUpdate = savedState.lastUpdate ?? 0;

  for (const generator of GENERATORS) {
    merged.generators[generator.id] = {
      count: savedState.generators?.[generator.id]?.count ?? baseState.generators[generator.id].count
    };
  }

  for (const item of FACILITY_UPGRADES) {
    merged.facilityUpgrades[item.id] = savedState.facilityUpgrades?.[item.id] ?? baseState.facilityUpgrades[item.id];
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

  return merged;
}

function bindEvents() {
  dom.buyModeButtons.forEach((button) => {
    button.addEventListener("click", () => {
      state.buyMode = button.dataset.buyMode;
      uiDirty = true;
    });
  });

  dom.tabs.forEach((button) => {
    button.addEventListener("click", () => activateTab(button.dataset.tabButton));
  });
}

function activateTab(id) {
  dom.tabs.forEach((button) => button.classList.toggle("active", button.dataset.tabButton === id));
  dom.tabPanels.forEach((panel) => {
    panel.hidden = panel.dataset.tabPanel !== id;
  });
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
  dom.upgradesContent.innerHTML = createSystemSection("W Upgrades", FACILITY_UPGRADES, "facility");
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
    <div class="settings-note">セーブ、テキスト書き出し、読み込み、全消去をここで管理します。</div>
  `;

  if (dom.debugContent) {
    dom.debugContent.innerHTML = getDebugMenuMarkup();
  }

  document.querySelectorAll("[data-upgrade-kind]").forEach((button) => {
    button.addEventListener("click", () => buySystemUpgrade(button.dataset.upgradeKind, button.dataset.upgradeId));
  });
  document.querySelectorAll("[data-research-id]").forEach((button) => {
    button.addEventListener("click", () => buyResearchNode(button.dataset.researchId));
  });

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
      <p class="settings-note">中央から分岐して研究が広がります。最終段では1つだけ専門化を選べます。</p>
      <div class="research-tree-board">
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
      <div class="research-node-head">
        <span class="research-chip">${node.shortLabel}</span>
        ${node.choiceGroup ? '<span class="research-choice-chip">Choice</span>' : ""}
      </div>
      <div class="research-copy">
        <h4>${node.name}</h4>
        <p>${node.description}</p>
      </div>
      <div class="research-node-meta">
        <span>${effectText}</span>
        <span>Requires: ${requires}</span>
      </div>
      <div class="research-node-actions">
        <span class="research-cost">Cost: ${formatPower(node.cost)} W</span>
        <button class="panel-button" data-research-id="${node.id}">Research</button>
      </div>
    </article>
  `;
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
      <div class="settings-note"><code>DEBUG_MENU.enabled</code> を false にすると、このタブごと外せます。</div>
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
    for (const upgrade of FACILITY_UPGRADES) {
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

  uiDirty = true;
  renderAll();

  if (button) {
    flashButton(button, "Applied");
  }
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

function tick(delta) {
  const pps = getCurrentPps();
  const generated = pps.times(delta);
  state.power = serializeDecimal(toDecimal(state.power).plus(generated));
  state.totalPower = serializeDecimal(toDecimal(state.totalPower).plus(generated));
  state.stats.totalGenerated = serializeDecimal(toDecimal(state.stats.totalGenerated).plus(generated));
  state.stats.playTime += delta;
  state.stats.bestPps = serializeDecimal(Decimal.max(state.stats.bestPps, pps));
  state.lastUpdate = Date.now();
  uiDirty = true;
}

function maybeAutosave() {
  const now = Date.now();
  if (now - lastSaveAt < SAVE_INTERVAL_MS) {
    return;
  }
  saveGame();
  lastSaveAt = now;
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

function getGeneratorCount(id) {
  return toDecimal(state.generators[id]?.count || 0);
}

function getFirstUnownedGeneratorIndex() {
  return GENERATORS.findIndex((generator) => getGeneratorCount(generator.id).lte(0));
}

function isGeneratorVisible(generatorId) {
  const index = GENERATORS.findIndex((generator) => generator.id === generatorId);
  if (index === -1) {
    return false;
  }

  const firstUnownedIndex = getFirstUnownedGeneratorIndex();
  return firstUnownedIndex === -1 || index <= firstUnownedIndex || getGeneratorCount(generatorId).gt(0);
}

function hasFlag(collection, id) {
  return Boolean(state[collection]?.[id]);
}

function getUpgradeByKind(kind, id) {
  const collectionMap = {
    facility: FACILITY_UPGRADES,
    research: W_RESEARCH,
    gp: GP_UPGRADES,
    gu: GU_UPGRADES
  };
  return collectionMap[kind].find((item) => item.id === id);
}

function getCurrencyAmount(kind) {
  if (kind === "facility" || kind === "research") {
    return toDecimal(state.power);
  }
  if (kind === "gp") {
    return toDecimal(state.gridPoints);
  }
  return toDecimal(state.gridUnification);
}

function setCurrencyAmount(kind, value) {
  if (kind === "facility" || kind === "research") {
    state.power = serializeDecimal(value);
  } else if (kind === "gp") {
    state.gridPoints = serializeDecimal(value);
  } else {
    state.gridUnification = serializeDecimal(value);
  }
}

function getCollectionName(kind) {
  if (kind === "facility") {
    return "facilityUpgrades";
  }
  if (kind === "research") {
    return "research";
  }
  if (kind === "gp") {
    return "gpUpgrades";
  }
  return "guUpgrades";
}

function buySystemUpgrade(kind, id) {
  const upgrade = getUpgradeByKind(kind, id);
  const collection = getCollectionName(kind);
  if (!upgrade || hasFlag(collection, id) || !isSystemUpgradeUnlocked(kind, upgrade)) {
    return;
  }

  const currency = getCurrencyAmount(kind);
  const cost = new Decimal(upgrade.cost);
  if (currency.lt(cost)) {
    return;
  }

  setCurrencyAmount(kind, currency.minus(cost));
  state[collection][id] = true;
  uiDirty = true;
}

function buyResearchNode(id) {
  const node = getUpgradeByKind("research", id);
  if (!node || hasFlag("research", id) || !isResearchUnlocked(node) || isResearchBlockedByChoice(node)) {
    return;
  }

  const power = toDecimal(state.power);
  const cost = toDecimal(node.cost);
  if (power.lt(cost)) {
    return;
  }

  state.power = serializeDecimal(power.minus(cost));
  state.research[id] = true;
  uiDirty = true;
}
function isSystemUpgradeUnlocked(kind, upgrade) {
  if (upgrade.requires?.some((requiredId) => !hasFlag(getCollectionName(kind), requiredId))) {
    return false;
  }
  if (kind === "facility") {
    return getGeneratorCount(upgrade.generatorId).gt(0) && isGeneratorVisible(upgrade.generatorId);
  }
  if (kind === "gp") {
    return state.stats.transmissionCount > 0;
  }
  if (kind === "gu") {
    return state.stats.gridUnificationCount > 0;
  }
  return true;
}

function isResearchUnlocked(node) {
  return !node.requires || node.requires.every((requiredId) => hasFlag("research", requiredId));
}

function isResearchBlockedByChoice(node) {
  if (!node.choiceGroup) {
    return false;
  }
  return W_RESEARCH.some((otherNode) => otherNode.id !== node.id && otherNode.choiceGroup === node.choiceGroup && hasFlag("research", otherNode.id));
}

function getNodeEffects(node) {
  if (Array.isArray(node.effects)) {
    return node.effects;
  }
  if (node.effectType) {
    return [{ type: node.effectType, value: node.effectValue }];
  }
  return [];
}

function getPurchasedResearchEffects() {
  return W_RESEARCH.filter((node) => hasFlag("research", node.id)).flatMap(getNodeEffects);
}

function getFacilityMultiplier(id) {
  const upgrade = FACILITY_UPGRADES.find((item) => item.generatorId === id);
  return upgrade && hasFlag("facilityUpgrades", upgrade.id) ? new Decimal(upgrade.effectValue) : new Decimal(1);
}

function getResearchOutputMultiplier() {
  let multiplier = new Decimal(1);
  for (const effect of getPurchasedResearchEffects()) {
    if (effect.type === "output_mult") {
      multiplier = multiplier.times(effect.value);
    }
  }
  return multiplier;
}

function getCostMultiplier() {
  let multiplier = new Decimal(1);
  for (const effect of getPurchasedResearchEffects()) {
    if (effect.type === "cost_mult") {
      multiplier = multiplier.times(effect.value);
    }
  }
  for (const upgrade of GP_UPGRADES) {
    if (upgrade.effectType === "cost_mult" && hasFlag("gpUpgrades", upgrade.id)) {
      multiplier = multiplier.times(upgrade.effectValue);
    }
  }
  return multiplier;
}

function getTransmissionGainMultiplier() {
  let multiplier = new Decimal(1);
  for (const upgrade of GU_UPGRADES) {
    if (upgrade.effectType === "gp_gain_mult" && hasFlag("guUpgrades", upgrade.id)) {
      multiplier = multiplier.times(upgrade.effectValue);
    }
  }
  return multiplier;
}

function getTransmissionOutputMultiplier() {
  let multiplier = toDecimal(state.gridPoints).div(25).plus(1);
  for (const upgrade of GP_UPGRADES) {
    if (upgrade.effectType === "transmission_mult" && hasFlag("gpUpgrades", upgrade.id)) {
      multiplier = multiplier.times(upgrade.effectValue);
    }
  }
  return multiplier;
}

function getGuOutputMultiplier() {
  let multiplier = toDecimal(state.gridUnification).times(0.5).plus(1);
  for (const upgrade of GU_UPGRADES) {
    if (upgrade.effectType === "global_output_mult" && hasFlag("guUpgrades", upgrade.id)) {
      multiplier = multiplier.times(upgrade.effectValue);
    }
    if (upgrade.effectType === "gu_mult" && hasFlag("guUpgrades", upgrade.id)) {
      multiplier = multiplier.times(upgrade.effectValue);
    }
  }
  return multiplier;
}

function getOfflineMaxSeconds() {
  let total = BASE_OFFLINE_MAX_SECONDS;
  for (const effect of getPurchasedResearchEffects()) {
    if (effect.type === "offline_cap_bonus") {
      total += effect.value;
    }
  }
  if (hasFlag("guUpgrades", "gu_singularity_cache")) {
    total += 7200;
  }
  return total;
}

function getOfflineEfficiency() {
  let total = BASE_OFFLINE_EFFICIENCY;
  for (const effect of getPurchasedResearchEffects()) {
    if (effect.type === "offline_efficiency_bonus") {
      total += effect.value;
    }
  }
  if (hasFlag("gpUpgrades", "gp_offline_router")) {
    total += 0.25;
  }
  if (hasFlag("guUpgrades", "gu_singularity_cache")) {
    total += 0.25;
  }
  return total;
}

function applyOfflineProgress() {
  const lastTimestamp = Number(state.lastUpdate || 0);
  if (!lastTimestamp) {
    return;
  }

  const elapsed = Math.max(0, Math.floor((Date.now() - lastTimestamp) / 1000));
  const capped = Math.min(elapsed, getOfflineMaxSeconds());
  if (capped <= 0) {
    return;
  }

  const gain = getCurrentPps().times(capped * getOfflineEfficiency());
  state.power = serializeDecimal(toDecimal(state.power).plus(gain));
  state.totalPower = serializeDecimal(toDecimal(state.totalPower).plus(gain));
  state.stats.totalGenerated = serializeDecimal(toDecimal(state.stats.totalGenerated).plus(gain));
}

function getCurrentPps() {
  let total = new Decimal(0);
  const researchMultiplier = getResearchOutputMultiplier();
  const transmissionMultiplier = getTransmissionOutputMultiplier();
  const guMultiplier = getGuOutputMultiplier();

  for (const generator of GENERATORS) {
    const count = getGeneratorCount(generator.id);
    if (count.lte(0)) {
      continue;
    }

    total = total.plus(
      toDecimal(generator.baseOutput)
        .times(count)
        .times(getFacilityMultiplier(generator.id))
        .times(researchMultiplier)
        .times(transmissionMultiplier)
        .times(guMultiplier)
    );
  }

  return total;
}

function getGeneratorCost(generator, amount) {
  const owned = getGeneratorCount(generator.id);
  const baseCost = toDecimal(generator.baseCost);
  const rate = new Decimal(BASE_COST_RATE);
  const costMultiplier = getCostMultiplier();

  if (amount <= 0) {
    return new Decimal(0);
  }

  const start = rate.pow(owned);
  const numerator = rate.pow(amount).minus(1);
  return baseCost.times(start).times(numerator).div(rate.minus(1)).times(costMultiplier);
}

function getMaxAffordable(generator) {
  const power = toDecimal(state.power).toNumber();
  const owned = getGeneratorCount(generator.id).toNumber();
  const base = toDecimal(generator.baseCost).toNumber() * getCostMultiplier().toNumber();
  const rate = BASE_COST_RATE;
  const scaled = base * Math.pow(rate, owned);
  const max = Math.floor(Math.log((power * (rate - 1)) / scaled + 1) / Math.log(rate));

  if (!Number.isFinite(max) || max <= 0) {
    return { count: 0, cost: new Decimal(0) };
  }

  return { count: max, cost: getGeneratorCost(generator, max) };
}

function buyGenerator(id) {
  const generator = GENERATORS.find((item) => item.id === id);
  if (!generator) {
    return;
  }

  let count = 0;
  let cost = new Decimal(0);

  if (state.buyMode === "max") {
    const result = getMaxAffordable(generator);
    count = result.count;
    cost = result.cost;
  } else {
    count = Number(state.buyMode);
    cost = getGeneratorCost(generator, count);
  }

  if (count <= 0 || toDecimal(state.power).lt(cost)) {
    return;
  }

  state.generators[id].count = serializeDecimal(getGeneratorCount(id).plus(count));
  state.power = serializeDecimal(toDecimal(state.power).minus(cost));
  state.stats.totalSpent = serializeDecimal(toDecimal(state.stats.totalSpent).plus(cost));
  uiDirty = true;
}

function getTransmissionReward() {
  const threshold = new Decimal(PRESTIGE_LAYERS[0].unlockAtTotalPower);
  if (toDecimal(state.totalPower).lt(threshold)) {
    return new Decimal(0);
  }
  return toDecimal(state.totalPower).div(threshold).sqrt().times(getTransmissionGainMultiplier()).floor();
}

function executeTransmission() {
  const reward = getTransmissionReward();
  if (reward.lte(0)) {
    return;
  }

  state.gridPoints = serializeDecimal(toDecimal(state.gridPoints).plus(reward));
  state.stats.transmissionCount += 1;
  resetRun(false);
  uiDirty = true;
}
function getGridUnificationReward() {
  const threshold = new Decimal(PRESTIGE_LAYERS[1].unlockAtTotalPower);
  if (toDecimal(state.totalPower).lt(threshold)) {
    return new Decimal(0);
  }
  return toDecimal(state.totalPower).div(threshold).pow(0.25).floor();
}

function executeGridUnification() {
  const reward = getGridUnificationReward();
  if (reward.lte(0)) {
    return;
  }

  state.gridUnification = serializeDecimal(toDecimal(state.gridUnification).plus(reward));
  state.stats.gridUnificationCount += 1;
  state.gridPoints = "0";
  for (const upgrade of GP_UPGRADES) {
    state.gpUpgrades[upgrade.id] = false;
  }
  resetRun(true);
  uiDirty = true;
}

function resetRun(fromGU) {
  const gu = state.gridUnification;
  const guUpgrades = { ...state.guUpgrades };
  const gp = fromGU ? "0" : state.gridPoints;
  const gpUpgrades = fromGU ? createDefaultState().gpUpgrades : { ...state.gpUpgrades };
  const stats = { ...state.stats };

  state = createDefaultState();
  state.gridPoints = gp;
  state.gridUnification = gu;
  state.gpUpgrades = gpUpgrades;
  state.guUpgrades = guUpgrades;
  state.stats = stats;

  if (!fromGU && hasFlag("gpUpgrades", "gp_autonomy")) {
    state.generators.solar_panel.count = "1";
  }

  state.lastUpdate = Date.now();
}

function renderAll() {
  renderHeader();
  renderBuyModeButtons();
  renderGenerators();
  renderSystems();
  activateTab(document.querySelector("[data-tab-button].active")?.dataset.tabButton || "upgrades");
}

function renderHeader() {
  dom.power.textContent = `${formatPower(state.power)} W`;
  dom.totalPower.textContent = `${formatPower(state.totalPower)} W`;
  dom.pps.textContent = `${formatPower(getCurrentPps())} W/s`;
  dom.gp.textContent = formatWhole(state.gridPoints);
  dom.gu.textContent = formatWhole(state.gridUnification);
}

function renderBuyModeButtons() {
  dom.buyModeButtons.forEach((button) => {
    button.classList.toggle("active", button.dataset.buyMode === state.buyMode);
  });
}

function renderGenerators() {
  const availablePower = toDecimal(state.power);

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
      .times(getResearchOutputMultiplier())
      .times(getTransmissionOutputMultiplier())
      .times(getGuOutputMultiplier());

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
  renderUpgradeSection("facility", FACILITY_UPGRADES, "facilityUpgrades", "W");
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
    gp.textContent = formatWhole(state.gridPoints);
  }
  if (gu) {
    gu.textContent = formatWhole(state.gridUnification);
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
    card.hidden = !unlocked && !purchased;
    card.classList.toggle("purchased", purchased);

    if (!unlocked && !purchased) {
      continue;
    }

    card.querySelector("[data-role='cost']").textContent = purchased ? "Completed" : `Cost: ${formatPower(item.cost)} ${suffix}`;

    const button = card.querySelector("button");
    button.disabled = purchased || getCurrencyAmount(kind).lt(item.cost);
    button.textContent = purchased ? "Completed" : "Buy";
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
    const blockedByChoice = isResearchBlockedByChoice(node);
    const affordable = toDecimal(state.power).gte(node.cost);
    const button = card.querySelector("button");

    card.classList.toggle("purchased", purchased);
    card.classList.toggle("available", unlocked && !purchased && !blockedByChoice);
    card.classList.toggle("locked", !unlocked && !purchased);
    card.classList.toggle("choice-locked", blockedByChoice && !purchased);

    const costLabel = card.querySelector(".research-cost");
    if (purchased) {
      costLabel.textContent = "Completed";
    } else if (blockedByChoice) {
      costLabel.textContent = "Locked by specialization";
    } else {
      costLabel.textContent = `Cost: ${formatPower(node.cost)} W`;
    }

    button.disabled = purchased || blockedByChoice || !unlocked || !affordable;
    button.textContent = purchased ? "Completed" : blockedByChoice ? "Locked" : "Research";
  }
}

function renderTransmissionTab() {
  const host = document.getElementById("transmission-execute");
  const reward = getTransmissionReward();
  host.innerHTML = `
    <article class="panel-card prestige-execute prestige-gold">
      <div class="panel-card-copy">
        <h3 class="prestige-title prestige-title-gold">Execute Transmission</h3>
        <p>${PRESTIGE_LAYERS[0].description}</p>
        <p>Reward: ${formatWhole(reward)} GP</p>
        <p>Current multiplier: x${formatPower(getTransmissionOutputMultiplier())}</p>
      </div>
      <button class="panel-button prestige-button prestige-button-gold" ${reward.gt(0) ? "" : "disabled"}>Reset for GP</button>
    </article>
  `;
  host.querySelector("button").addEventListener("click", executeTransmission);
}

function renderGridUnificationTab() {
  const host = document.getElementById("gu-execute");
  const reward = getGridUnificationReward();
  host.innerHTML = `
    <article class="panel-card prestige-execute prestige-violet">
      <div class="panel-card-copy">
        <h3 class="prestige-title prestige-title-violet">Execute Grid Unification</h3>
        <p>${PRESTIGE_LAYERS[1].description}</p>
        <p>Reward: ${formatWhole(reward)} UP</p>
        <p>Current multiplier: x${formatPower(getGuOutputMultiplier())}</p>
      </div>
      <button class="panel-button prestige-button prestige-button-violet" ${reward.gt(0) ? "" : "disabled"}>Reset for UP</button>
    </article>
  `;
  host.querySelector("button").addEventListener("click", executeGridUnification);
}
function renderStatsTab() {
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
      </div>
    </section>
  `;

  const achievementCards = ACHIEVEMENTS.map((achievement) => {
    const unlocked = achievement.check(state);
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
      <h3>Achievements</h3>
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

function formatDuration(seconds) {
  const total = Math.floor(seconds);
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const remaining = total % 60;
  return [hours, minutes, remaining].map((item) => String(item).padStart(2, "0")).join(":");
}
