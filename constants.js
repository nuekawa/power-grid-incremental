const SAVE_VERSION = 1;
const GAME_TITLE = "Power Grid Incremental";
const TICK_RATE = 60;
const SAVE_INTERVAL_MS = 5000;
const OFFLINE_MAX_SECONDS = 2 * 60 * 60;
const OFFLINE_EFFICIENCY = 0.5;
const COST_RATE = 1.15;

const BUY_MODES = ["1", "10", "max"];
const TAB_IDS = ["upgrades", "research", "stats", "settings"];

const GENERATORS = [
  { id: "hand_crank", name: "Hand Crank", baseCost: "10", baseOutput: "1", unlockAt: "0", blurb: "最小規模の発電設備です。序盤の立ち上がりを支えます。" },
  { id: "solar_panel", name: "Solar Panel", baseCost: "150", baseOutput: "8", unlockAt: "40", blurb: "安定して拡張しやすい、初期の再生可能エネルギー源です。" },
  { id: "wind_turbine", name: "Wind Turbine", baseCost: "2500", baseOutput: "50", unlockAt: "800", blurb: "広い土地と風況を活かして出力を積み上げます。" },
  { id: "coal_plant", name: "Coal Plant", baseCost: "40000", baseOutput: "350", unlockAt: "15000", blurb: "高出力ですが、重工業らしい力押しの設備です。" },
  { id: "nuclear_fission", name: "Nuclear Fission", baseCost: "750000", baseOutput: "3500", unlockAt: "250000", blurb: "高密度なベースロード電源として安定した成長を担います。" },
  { id: "geothermal_well", name: "Geothermal Well", baseCost: "12000000", baseOutput: "25000", unlockAt: "4000000", blurb: "惑星内部の熱を直接引き出して継続的に発電します。" },
  { id: "nuclear_fusion", name: "Nuclear Fusion", baseCost: "250000000", baseOutput: "200000", unlockAt: "80000000", blurb: "恒星級技術への入口となる次世代発電です。" },
  { id: "tidal_harvester", name: "Tidal Harvester", baseCost: "4000000000", baseOutput: "1800000", unlockAt: "1000000000", blurb: "潮汐エネルギーを大規模に回収し、海洋全体を資源化します。" },
  { id: "orbital_solar", name: "Orbital Solar", baseCost: "85000000000", baseOutput: "15000000", unlockAt: "18000000000", blurb: "大気圏外で恒常的に太陽光を受け取り、地上へ送電します。" },
  { id: "lunar_he3_mine", name: "Lunar He-3 Mine", baseCost: "1500000000000", baseOutput: "120000000", unlockAt: "300000000000", blurb: "月面資源を採掘し、宇宙産業の燃料基盤を築きます。" },
  { id: "dyson_swarm", name: "Dyson Swarm", baseCost: "200000000000000", baseOutput: "1500000000", unlockAt: "50000000000000", blurb: "恒星を取り巻く無数の集光機で文明規模の出力を得ます。" },
  { id: "dyson_sphere", name: "Dyson Sphere", baseCost: "35000000000000000", baseOutput: "20000000000", unlockAt: "9000000000000000", blurb: "恒星そのものを包み込み、桁違いの電力を確保します。" },
  { id: "antimatter_reactor", name: "Antimatter Reactor", baseCost: "6e18", baseOutput: "350000000000", unlockAt: "1e18", blurb: "物質と反物質の対消滅を制御し、極限効率で発電します。" },
  { id: "black_hole_penrose", name: "Black Hole Penrose", baseCost: "1.2e21", baseOutput: "4000000000000", unlockAt: "2e20", blurb: "回転ブラックホールからエネルギーを引き出す危険な設備です。" },
  { id: "vacuum_decay", name: "Vacuum Decay", baseCost: "2.5e24", baseOutput: "50000000000000", unlockAt: "4e23", blurb: "真空そのものを資源として扱う、現実改変級の発電方式です。" },
  { id: "multiverse_tap", name: "Multiverse Tap", baseCost: "5e27", baseOutput: "1e15", unlockAt: "8e26", blurb: "隣接宇宙から出力を引き込み、マルチバース規模へ到達します。" }
];

const PRESTIGE_LAYERS = [
  {
    id: "transmission",
    name: "Transmission",
    resourceName: "Grid Points",
    shortName: "GP",
    unlockAtTotalPower: "1000000",
    description: "積み上げた総発電量を送電網へ還元し、恒久的な効率補正を得ます。",
    formulaDescription: "GP = floor((totalPower / 1 MW) ^ 0.5)"
  },
  {
    id: "grid_unification",
    name: "Grid Unification",
    resourceName: "Union Points",
    shortName: "UP",
    unlockAtTotalPower: "1e15",
    description: "複数の電力圏を統合し、指数的な伸びを生む次段階システムです。",
    formulaDescription: "UPは次のマイルストーンで実装予定です。"
  }
];

const STARTING_STATE = {
  power: "0",
  totalPower: "0",
  gridPoints: "0",
  unifiedPower: "0",
  buyMode: "1",
  lastUpdate: 0,
  stats: {
    playTime: 0,
    totalSpent: "0",
    totalGenerated: "0"
  },
  generators: GENERATORS.reduce((acc, generator) => {
    acc[generator.id] = {
      count: generator.id === "hand_crank" ? "1" : "0",
      purchased: generator.id === "hand_crank" ? "1" : "0"
    };
    return acc;
  }, {})
};
