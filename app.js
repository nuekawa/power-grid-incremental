const FACILITY_UPGRADES = GENERATORS.map((generator, index) => ({
  id: `facility_${generator.id}`,
  generatorId: generator.id,
  name: `${generator.name} Retrofit`,
  description: `${generator.name} の出力を2倍にします。`,
  cost: new Decimal(generator.baseCost).times(Math.pow(8, Math.min(index + 1, 6))).toString(),
  effectValue: 2
}));

const FACILITY_UPGRADE_BASE_RATE = 8;
const RESEARCH_TIER_COST_FACTORS = {
  1: 0.45,
  2: 0.42,
  3: 0.38,
  4: 0.34,
  5: 0.3,
  6: 0.26,
  7: 0.22,
  8: 0.18
};
const GP_UPGRADE_COST_FACTOR = 0.75;
const GU_UPGRADE_COST_FACTOR = 0.8;

const FACILITY_UPGRADE_TIERS = [
  {
    key: "retrofit",
    title: "Retrofit",
    description: (name) => `${name}の出力を2倍にします。`,
    costMultiplier: 1,
    effects: [{ type: "generator_output_mult", value: 2 }]
  },
  {
    key: "flux",
    title: "Flux Tuning",
    description: (name) => `${name}の発電効率を最適化し、出力をさらに2.5倍にします。`,
    costMultiplier: 4,
    effects: [{ type: "generator_output_mult", value: 2.5 }]
  },
  {
    key: "maintenance",
    title: "Smart Maintenance",
    description: (name) => `${name}の購入コストを18%低下させます。`,
    costMultiplier: 10,
    effects: [{ type: "generator_cost_mult", value: 0.82 }]
  },
  {
    key: "gridlink",
    title: "Grid Link",
    description: (name) => `${name}を送電網へ最適接続し、出力をさらに1.8倍にします。`,
    costMultiplier: 24,
    effects: [{ type: "generator_output_mult", value: 1.8 }]
  }
];

const FACILITY_UPGRADES_V2 = GENERATORS.flatMap((generator, index) => {
  const baseCost = new Decimal(generator.baseCost).times(Math.pow(FACILITY_UPGRADE_BASE_RATE, Math.min(index + 1, 6)));

  return FACILITY_UPGRADE_TIERS.map((tier, tierIndex) => ({
    id: `facility_${generator.id}_${tier.key}`,
    generatorId: generator.id,
    name: `${generator.name} ${tier.title}`,
    description: tier.description(generator.name),
    cost: baseCost.times(tier.costMultiplier).toString(),
    effects: tier.effects,
    requires: tierIndex > 0 ? [`facility_${generator.id}_${FACILITY_UPGRADE_TIERS[tierIndex - 1].key}`] : undefined
  }));
});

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
    id: "research_transmission_models",
    name: "Transmission Models",
    shortLabel: "Model",
    description: "送電損失モデルを洗練し、Transmissionで得られるGPを50%増加させます。",
    cost: "1000000",
    tier: 3,
    lane: 3,
    requires: ["research_grid_theory"],
    effects: [{ type: "gp_gain_mult", value: 1.5 }]
  },
  {
    id: "research_remote_ops",
    name: "Remote Operations",
    shortLabel: "Remote",
    description: "遠隔運用を確立し、オフライン収益効率を25%上昇させます。",
    cost: "1200000",
    tier: 3,
    lane: 5,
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
    requires: ["research_dispatch_ai", "research_transmission_models"],
    effects: [
      { type: "output_mult", value: 1.25 },
      { type: "cost_mult", value: 0.93 }
    ]
  },
  {
    id: "research_grid_simulation",
    name: "Grid Simulation",
    shortLabel: "Sim",
    description: "大規模シミュレーションで出力を15%上昇させ、設備コストを5%低下させます。",
    cost: "3000000",
    tier: 4,
    lane: 3,
    requires: ["research_load_balancing", "research_storage"],
    effects: [
      { type: "output_mult", value: 1.15 },
      { type: "cost_mult", value: 0.95 }
    ]
  },
  {
    id: "research_harmonic_control",
    name: "Harmonic Control",
    shortLabel: "Wave",
    description: "位相制御でTransmission倍率を1.6倍、GP獲得量を25%上昇させます。",
    cost: "3600000",
    tier: 4,
    lane: 4,
    requires: ["research_transmission_models", "research_remote_ops"],
    effects: [
      { type: "transmission_mult", value: 1.6 },
      { type: "gp_gain_mult", value: 1.25 }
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
    effects: [{ type: "output_mult", value: 1.75 }]
  },
  {
    id: "research_capacitor_mesh",
    name: "Capacitor Mesh",
    shortLabel: "Cap",
    description: "蓄電層を多重化し、オフライン上限を2時間延長しつつ設備コストを5%低下させます。",
    cost: "11000000",
    tier: 5,
    lane: 2,
    requires: ["research_forecasting", "research_grid_simulation"],
    effects: [
      { type: "offline_cap_bonus", value: 7200 },
      { type: "cost_mult", value: 0.95 }
    ]
  },
  {
    id: "research_superconductive_bus",
    name: "Superconductive Bus",
    shortLabel: "Bus",
    description: "超伝導バスで全設備出力を1.5倍、Transmission倍率をさらに1.5倍にします。",
    cost: "14000000",
    tier: 5,
    lane: 3,
    requires: ["research_grid_simulation", "research_harmonic_control"],
    effects: [
      { type: "output_mult", value: 1.5 },
      { type: "transmission_mult", value: 1.5 }
    ]
  },
  {
    id: "research_predictive_maintenance",
    name: "Predictive Maintenance",
    shortLabel: "Fix",
    description: "予兆保全で設備コストを12%低下させ、オフライン効率を15%上昇させます。",
    cost: "12500000",
    tier: 5,
    lane: 4,
    requires: ["research_harmonic_control"],
    effects: [
      { type: "cost_mult", value: 0.88 },
      { type: "offline_efficiency_bonus", value: 0.15 }
    ]
  },
  {
    id: "research_focus_resilience",
    name: "Resilience Doctrine",
    shortLabel: "Resist",
    description: "安定運用特化。オフライン上限+2時間、効率+35%。",
    cost: "9000000",
    tier: 5,
    lane: 5,
    requires: ["research_remote_ops"],
    effects: [
      { type: "offline_cap_bonus", value: 7200 },
      { type: "offline_efficiency_bonus", value: 0.35 }
    ]
  },
  {
    id: "research_continental_dispatch",
    name: "Continental Dispatch",
    shortLabel: "Cont",
    description: "大陸規模の需給制御で全設備出力を1.8倍、GP獲得量を50%増加させます。",
    cost: "35000000",
    tier: 6,
    lane: 1,
    requires: ["research_focus_scaling", "research_superconductive_bus"],
    effects: [
      { type: "output_mult", value: 1.8 },
      { type: "gp_gain_mult", value: 1.5 }
    ]
  },
  {
    id: "research_reserve_orchestration",
    name: "Reserve Orchestration",
    shortLabel: "Resv",
    description: "予備電源の調律により設備コストを15%低下させ、オフライン上限を3時間延長します。",
    cost: "42000000",
    tier: 6,
    lane: 2,
    requires: ["research_capacitor_mesh", "research_predictive_maintenance"],
    effects: [
      { type: "cost_mult", value: 0.85 },
      { type: "offline_cap_bonus", value: 10800 }
    ]
  },
  {
    id: "research_digital_twin",
    name: "Grid Digital Twin",
    shortLabel: "Twin",
    description: "電力網のデジタルツインにより全設備出力を2倍、Transmission倍率を1.75倍にします。",
    cost: "50000000",
    tier: 6,
    lane: 3,
    requires: ["research_superconductive_bus"],
    effects: [
      { type: "output_mult", value: 2 },
      { type: "transmission_mult", value: 1.75 }
    ]
  },
  {
    id: "research_market_automation",
    name: "Market Automation",
    shortLabel: "Market",
    description: "自動取引システムでGP獲得量を2倍にし、設備コストを10%低下させます。",
    cost: "56000000",
    tier: 6,
    lane: 4,
    requires: ["research_predictive_maintenance", "research_harmonic_control"],
    effects: [
      { type: "gp_gain_mult", value: 2 },
      { type: "cost_mult", value: 0.9 }
    ]
  },
  {
    id: "research_chronal_storage",
    name: "Chronal Storage",
    shortLabel: "Time",
    description: "時間同期蓄電によりオフライン上限を4時間延長し、効率を40%上昇させます。",
    cost: "60000000",
    tier: 6,
    lane: 5,
    requires: ["research_focus_resilience"],
    effects: [
      { type: "offline_cap_bonus", value: 14400 },
      { type: "offline_efficiency_bonus", value: 0.4 }
    ]
  },
  {
    id: "research_planetary_interconnect",
    name: "Planetary Interconnect",
    shortLabel: "Planet",
    description: "惑星規模の連系で全設備出力を2.4倍、Transmission倍率を2倍にします。",
    cost: "180000000",
    tier: 7,
    lane: 1,
    requires: ["research_continental_dispatch", "research_digital_twin"],
    effects: [
      { type: "output_mult", value: 2.4 },
      { type: "transmission_mult", value: 2 }
    ]
  },
  {
    id: "research_quantum_contracts",
    name: "Quantum Contracts",
    shortLabel: "Qnt",
    description: "量子的な需給契約で設備コストを20%低下させ、GP獲得量を2倍にします。",
    cost: "200000000",
    tier: 7,
    lane: 2,
    requires: ["research_reserve_orchestration", "research_market_automation"],
    effects: [
      { type: "cost_mult", value: 0.8 },
      { type: "gp_gain_mult", value: 2 }
    ]
  },
  {
    id: "research_singularity_planning",
    name: "Singularity Planning",
    shortLabel: "Sing",
    description: "特異点レベルの計画最適化で出力を2.8倍、設備コストを10%低下させ、オフライン効率を20%上昇させます。",
    cost: "240000000",
    tier: 7,
    lane: 3,
    requires: ["research_digital_twin", "research_chronal_storage"],
    effects: [
      { type: "output_mult", value: 2.8 },
      { type: "cost_mult", value: 0.9 },
      { type: "offline_efficiency_bonus", value: 0.2 }
    ]
  },
  {
    id: "research_self_healing_mesh",
    name: "Self-Healing Mesh",
    shortLabel: "Heal",
    description: "自己修復網で出力を1.9倍、設備コストを14%低下させ、オフライン効率を25%上昇させます。",
    cost: "220000000",
    tier: 7,
    lane: 4,
    requires: ["research_market_automation", "research_predictive_maintenance"],
    effects: [
      { type: "output_mult", value: 1.9 },
      { type: "cost_mult", value: 0.86 },
      { type: "offline_efficiency_bonus", value: 0.25 }
    ]
  },
  {
    id: "research_deep_time_buffer",
    name: "Deep Time Buffer",
    shortLabel: "Ages",
    description: "長時間バッファでオフライン上限を6時間延長し、Transmission倍率を1.5倍にします。",
    cost: "260000000",
    tier: 7,
    lane: 5,
    requires: ["research_chronal_storage"],
    effects: [
      { type: "offline_cap_bonus", value: 21600 },
      { type: "transmission_mult", value: 1.5 }
    ]
  },
  {
    id: "research_stellar_synchronization",
    name: "Stellar Synchronization",
    shortLabel: "Star",
    description: "恒星規模の同期制御で全設備出力を3倍、Transmission倍率を2.5倍にします。",
    cost: "900000000",
    tier: 8,
    lane: 1,
    requires: ["research_planetary_interconnect", "research_singularity_planning"],
    effects: [
      { type: "output_mult", value: 3 },
      { type: "transmission_mult", value: 2.5 }
    ]
  },
  {
    id: "research_universal_ledger",
    name: "Universal Ledger",
    shortLabel: "Ledger",
    description: "宇宙規模の精算台帳によりGP獲得量を3倍、設備コストを22%低下させます。",
    cost: "1000000000",
    tier: 8,
    lane: 2,
    requires: ["research_quantum_contracts", "research_singularity_planning"],
    effects: [
      { type: "gp_gain_mult", value: 3 },
      { type: "cost_mult", value: 0.78 }
    ]
  },
  {
    id: "research_omnigrid_protocol",
    name: "Omnigrid Protocol",
    shortLabel: "Omni",
    description: "究極の電力制御規格。出力3.5倍、GP獲得量2倍、Transmission倍率2倍、オフライン効率+25%。",
    cost: "1200000000",
    tier: 8,
    lane: 3,
    requires: ["research_stellar_synchronization", "research_universal_ledger", "research_deep_time_buffer"],
    effects: [
      { type: "output_mult", value: 3.5 },
      { type: "gp_gain_mult", value: 2 },
      { type: "transmission_mult", value: 2 },
      { type: "offline_efficiency_bonus", value: 0.25 }
    ]
  },
  {
    id: "research_vacuum_demand_model",
    name: "Vacuum Demand Model",
    shortLabel: "Vac",
    description: "真空ゆらぎレベルの需要モデルで出力を2.2倍、GP獲得量を2.5倍、設備コストを18%低下させます。",
    cost: "1050000000",
    tier: 8,
    lane: 4,
    requires: ["research_self_healing_mesh", "research_universal_ledger"],
    effects: [
      { type: "output_mult", value: 2.2 },
      { type: "gp_gain_mult", value: 2.5 },
      { type: "cost_mult", value: 0.82 }
    ]
  },
  {
    id: "research_eternal_reserves",
    name: "Eternal Reserves",
    shortLabel: "Eon",
    description: "永続備蓄システムでオフライン上限を12時間延長し、効率を50%上昇、設備コストを15%低下させます。",
    cost: "1100000000",
    tier: 8,
    lane: 5,
    requires: ["research_deep_time_buffer", "research_singularity_planning"],
    effects: [
      { type: "offline_cap_bonus", value: 43200 },
      { type: "offline_efficiency_bonus", value: 0.5 },
      { type: "cost_mult", value: 0.85 }
    ]
  }
];

for (const node of W_RESEARCH) {
  const factor = RESEARCH_TIER_COST_FACTORS[node.tier] ?? 0.25;
  node.cost = Decimal.max(new Decimal(node.cost).times(factor).floor(), 1).toString();
}

const GP_UPGRADES = [
  {
    id: "gp_overclock",
    name: "Transmission Overclock",
    description: "Transmission由来の全体倍率を2倍にします。",
    cost: 2,
    effects: [{ type: "transmission_mult", value: 2 }]
  },
  {
    id: "gp_cost_curve",
    name: "Cost Curve Flattening",
    description: "全設備の購入コストを15%低下させます。",
    cost: 4,
    effects: [{ type: "cost_mult", value: 0.85 }]
  },
  {
    id: "gp_offline_router",
    name: "Offline Router",
    description: "オフライン収益効率を25%上昇させます。",
    cost: 6,
    effects: [{ type: "offline_efficiency_bonus", value: 0.25 }]
  },
  {
    id: "gp_substation_ai",
    name: "Substation AI",
    description: "需要分配AIにより全設備の出力を1.5倍にします。",
    cost: 8,
    requires: ["gp_overclock"],
    effects: [{ type: "global_output_mult", value: 1.5 }]
  },
  {
    id: "gp_buffer_banks",
    name: "Buffer Banks",
    description: "オフライン上限時間を1時間延長します。",
    cost: 10,
    requires: ["gp_offline_router"],
    effects: [{ type: "offline_cap_bonus", value: 3600 }]
  },
  {
    id: "gp_autonomy",
    name: "Autonomous Grid",
    description: "Transmission後もSolar Panelを1台確保します。",
    cost: 12,
    requires: ["gp_cost_curve"],
    generatorId: "solar_panel",
    effects: [{ type: "starter_bonus", value: 1 }]
  },
  {
    id: "gp_phase_sync",
    name: "Phase Sync",
    description: "Transmission由来の全体倍率をさらに2倍にします。",
    cost: 18,
    requires: ["gp_substation_ai"],
    effects: [{ type: "transmission_mult", value: 2 }]
  },
  {
    id: "gp_bulk_procurement",
    name: "Bulk Procurement",
    description: "全設備の購入コストをさらに25%低下させます。",
    cost: 24,
    requires: ["gp_cost_curve"],
    effects: [{ type: "cost_mult", value: 0.75 }]
  },
  {
    id: "gp_load_forecast",
    name: "Load Forecast Engine",
    description: "需要予測により全設備の出力をさらに1.75倍にします。",
    cost: 32,
    requires: ["gp_substation_ai"],
    effects: [{ type: "global_output_mult", value: 1.75 }]
  },
  {
    id: "gp_deep_archive",
    name: "Deep Archive",
    description: "オフライン上限+2時間、効率+35%。",
    cost: 40,
    requires: ["gp_buffer_banks"],
    effects: [
      { type: "offline_cap_bonus", value: 7200 },
      { type: "offline_efficiency_bonus", value: 0.35 }
    ]
  },
  {
    id: "gp_peak_shaving",
    name: "Peak Shaving",
    description: "全設備の出力を1.6倍にし、購入コストをさらに10%低下させます。",
    cost: 55,
    requires: ["gp_bulk_procurement", "gp_load_forecast"],
    effects: [
      { type: "global_output_mult", value: 1.6 },
      { type: "cost_mult", value: 0.9 }
    ]
  },
  {
    id: "gp_grid_foresight",
    name: "Grid Foresight",
    description: "Transmission由来の全体倍率をさらに2.5倍にします。",
    cost: 75,
    requires: ["gp_phase_sync", "gp_peak_shaving"],
    effects: [{ type: "transmission_mult", value: 2.5 }]
  }
];

const GU_UPGRADES = [
  {
    id: "gu_resonance",
    name: "Unified Resonance",
    description: "全設備出力を3倍にします。",
    cost: 1,
    effects: [{ type: "global_output_mult", value: 3 }]
  },
  {
    id: "gu_gp_flux",
    name: "GP Flux",
    description: "Transmissionで得られるGPを2倍にします。",
    cost: 2,
    effects: [{ type: "gp_gain_mult", value: 2 }]
  },
  {
    id: "gu_singularity_cache",
    name: "Singularity Cache",
    description: "オフライン上限+2時間、効率+25%。",
    cost: 3,
    effects: [
      { type: "offline_cap_bonus", value: 7200 },
      { type: "offline_efficiency_bonus", value: 0.25 }
    ]
  },
  {
    id: "gu_hyper_grid",
    name: "Hyper Grid",
    description: "Union Point由来の倍率を2倍にします。",
    cost: 5,
    effects: [{ type: "gu_mult", value: 2 }]
  },
  {
    id: "gu_superconductor",
    name: "Superconductor Spine",
    description: "全設備出力をさらに4倍にします。",
    cost: 8,
    requires: ["gu_resonance"],
    effects: [{ type: "global_output_mult", value: 4 }]
  },
  {
    id: "gu_relay_manifold",
    name: "Relay Manifold",
    description: "Transmissionで得られるGPをさらに2.5倍にします。",
    cost: 12,
    requires: ["gu_gp_flux"],
    effects: [{ type: "gp_gain_mult", value: 2.5 }]
  },
  {
    id: "gu_time_bank",
    name: "Time Bank",
    description: "全設備コストを30%低下させ、オフライン上限をさらに4時間延長します。",
    cost: 16,
    requires: ["gu_singularity_cache"],
    effects: [
      { type: "cost_mult", value: 0.7 },
      { type: "offline_cap_bonus", value: 14400 }
    ]
  },
  {
    id: "gu_fractal_mesh",
    name: "Fractal Mesh",
    description: "Union Point由来の倍率をさらに2.5倍にします。",
    cost: 22,
    requires: ["gu_hyper_grid"],
    effects: [{ type: "gu_mult", value: 2.5 }]
  },
  {
    id: "gu_universal_dispatch",
    name: "Universal Dispatch",
    description: "全設備出力をさらに5倍にし、Transmission由来の倍率も2倍にします。",
    cost: 30,
    requires: ["gu_superconductor", "gu_fractal_mesh"],
    effects: [
      { type: "global_output_mult", value: 5 },
      { type: "transmission_mult", value: 2 }
    ]
  },
  {
    id: "gu_omega_protocol",
    name: "Omega Protocol",
    description: "Transmissionで得られるGPを3倍、Union Point由来の倍率をさらに2倍にします。",
    cost: 45,
    requires: ["gu_relay_manifold", "gu_universal_dispatch"],
    effects: [
      { type: "gp_gain_mult", value: 3 },
      { type: "gu_mult", value: 2 }
    ]
  }
];

const EXTRA_FACILITY_UPGRADES = GENERATORS.flatMap((generator, index) => {
  const baseCost = new Decimal(generator.baseCost).times(Math.pow(FACILITY_UPGRADE_BASE_RATE, Math.min(index + 1, 6)));
  const neighborGenerator = GENERATORS[index + 1] || GENERATORS[index - 1] || generator;

  return [
    {
      id: `facility_${generator.id}_bulk`,
      generatorId: generator.id,
      name: `${generator.name} Bulk Fabrication`,
      description: `${generator.name}をBuy x10 / Buy Maxでまとめ買いするときのコストを22%低下させます。`,
      cost: baseCost.times(70).toString(),
      requires: [`facility_${generator.id}_gridlink`],
      effects: [{ type: "generator_bulk_buy_cost_mult", value: 0.78 }]
    },
    {
      id: `facility_${generator.id}_threshold25`,
      generatorId: generator.id,
      name: `${generator.name} Threshold Boost I`,
      description: `${generator.name}を25台以上保有すると出力が2.2倍になります。`,
      cost: baseCost.times(105).toString(),
      requires: [`facility_${generator.id}_bulk`],
      effects: [{ type: "generator_threshold_output_mult", threshold: 25, value: 2.2 }]
    },
    {
      id: `facility_${generator.id}_prime`,
      generatorId: generator.id,
      name: `${generator.name} Prime Start`,
      description: `${generator.name}を1台以上保有している間、全設備出力が1.12倍になります。`,
      cost: baseCost.times(150).toString(),
      requires: [`facility_${generator.id}_threshold25`],
      effects: [{ type: "owned_global_output_mult", minCount: 1, value: 1.12 }]
    },
    {
      id: `facility_${generator.id}_neighbor`,
      generatorId: generator.id,
      name: `${generator.name} Neighbor Synergy`,
      description: `${neighborGenerator.name}の出力を1.9倍にします。`,
      cost: baseCost.times(210).toString(),
      requires: [`facility_${generator.id}_prime`],
      effects: [{ type: "neighbor_output_mult", targetGeneratorId: neighborGenerator.id, value: 1.9 }]
    },
    {
      id: `facility_${generator.id}_fleet`,
      generatorId: generator.id,
      name: `${generator.name} Fleet Efficiency`,
      description: `${generator.name}を25台ごとに全設備出力が1.12倍になります。`,
      cost: baseCost.times(290).toString(),
      requires: [`facility_${generator.id}_neighbor`],
      effects: [{ type: "generator_owned_global_mult", step: 25, value: 1.12 }]
    },
    {
      id: `facility_${generator.id}_threshold100`,
      generatorId: generator.id,
      name: `${generator.name} Threshold Boost II`,
      description: `${generator.name}を100台以上保有すると出力が3倍になります。`,
      cost: baseCost.times(400).toString(),
      requires: [`facility_${generator.id}_fleet`],
      effects: [{ type: "generator_threshold_output_mult", threshold: 100, value: 3 }]
    },
    {
      id: `facility_${generator.id}_anchor`,
      generatorId: generator.id,
      name: `${generator.name} Grid Anchor`,
      description: `${generator.name}を1台以上保有している間、Transmission由来の倍率が1.18倍になります。`,
      cost: baseCost.times(550).toString(),
      requires: [`facility_${generator.id}_threshold100`],
      effects: [{ type: "transmission_mult_if_owned", minCount: 1, value: 1.18 }]
    }
  ];
});

FACILITY_UPGRADES_V2.push(...EXTRA_FACILITY_UPGRADES);

GP_UPGRADES.push(
  {
    id: "gp_partial_retention",
    name: "Partial Retention",
    description: "Transmission後に現在Powerの10%を保持します。",
    cost: 14,
    requires: ["gp_buffer_banks"],
    effects: [{ type: "power_keep_ratio", layer: "transmission", value: 0.1 }]
  },
  {
    id: "gp_wind_seed",
    name: "Wind Seed",
    description: "Transmission後もWind Turbineを1台確保します。",
    cost: 16,
    requires: ["gp_autonomy"],
    generatorId: "wind_turbine",
    effects: [{ type: "starter_bonus", value: 1 }]
  },
  {
    id: "gp_research_cache",
    name: "Research Cache",
    description: "Transmission後も基礎研究を保持します。",
    cost: 20,
    requires: ["gp_substation_ai"],
    effects: [{
      type: "research_preserve_ids",
      ids: ["research_grid_theory", "research_load_balancing", "research_storage"]
    }]
  },
  {
    id: "gp_launch_window",
    name: "Launch Window",
    description: "Transmission後の5分間、全設備出力が3倍になります。",
    cost: 22,
    requires: ["gp_phase_sync"],
    effects: [{ type: "startup_output_mult", value: 3, duration: 300 }]
  },
  {
    id: "gp_market_broker",
    name: "Market Broker",
    description: "Researchコストを15%低下させます。",
    cost: 28,
    requires: ["gp_bulk_procurement"],
    effects: [{ type: "research_cost_mult", value: 0.85 }]
  },
  {
    id: "gp_mass_driver",
    name: "Mass Driver",
    description: "Buy Max時の設備コストを25%低下させます。",
    cost: 30,
    requires: ["gp_bulk_procurement"],
    effects: [{ type: "max_buy_cost_mult", value: 0.75 }]
  },
  {
    id: "gp_upgrade_broker",
    name: "Upgrade Broker",
    description: "Facility Upgradeコストを20%、Researchコストを10%低下させます。",
    cost: 36,
    requires: ["gp_market_broker"],
    effects: [
      { type: "facility_upgrade_cost_mult", value: 0.8 },
      { type: "research_cost_mult", value: 0.9 }
    ]
  },
  {
    id: "gp_prime_wave",
    name: "Prime Wave",
    description: "Transmission後の10分間、全設備出力が2.5倍になり、Powerをさらに15%保持します。",
    cost: 44,
    requires: ["gp_launch_window", "gp_partial_retention"],
    effects: [
      { type: "startup_output_mult", value: 2.5, duration: 600 },
      { type: "power_keep_ratio", layer: "transmission", value: 0.15 }
    ]
  },
  {
    id: "gp_research_grants",
    name: "Research Grants",
    description: "Transmission後に中盤研究も保持します。",
    cost: 48,
    requires: ["gp_research_cache"],
    effects: [{
      type: "research_preserve_ids",
      ids: [
        "research_dispatch_ai",
        "research_transmission_models",
        "research_remote_ops",
        "research_forecasting",
        "research_grid_simulation"
      ]
    }]
  },
  {
    id: "gp_coal_seed",
    name: "Coal Seed",
    description: "Transmission後もCoal Plantを1台確保します。",
    cost: 52,
    requires: ["gp_wind_seed"],
    generatorId: "coal_plant",
    effects: [{ type: "starter_bonus", value: 1 }]
  },
  {
    id: "gp_historical_dividend",
    name: "Historical Dividend",
    description: "Transmission回数1回ごとに全設備出力が8%上昇します。",
    cost: 90,
    requires: ["gp_grid_foresight"],
    effects: [{ type: "transmission_count_output_mult", value: 0.08 }]
  },
  {
    id: "gp_chain_transmission",
    name: "Chain Transmission",
    description: "現在のGP量に応じてTransmission倍率がさらに上昇します。",
    cost: 95,
    requires: ["gp_grid_foresight"],
    effects: [{ type: "gp_based_transmission_mult", divisor: 50, scale: 0.04, cap: 4 }]
  }
);

GU_UPGRADES.push(
  {
    id: "gu_memory_lattice",
    name: "Memory Lattice",
    description: "Grid Unification後も主要Researchを保持します。",
    cost: 18,
    requires: ["gu_time_bank"],
    effects: [{
      type: "research_preserve_ids",
      ids: [
        "research_grid_theory",
        "research_load_balancing",
        "research_storage",
        "research_dispatch_ai",
        "research_transmission_models",
        "research_remote_ops",
        "research_forecasting",
        "research_grid_simulation"
      ]
    }]
  },
  {
    id: "gu_gp_memory",
    name: "GP Memory",
    description: "Grid Unification後も主要GP Upgradeを保持します。",
    cost: 20,
    requires: ["gu_relay_manifold"],
    effects: [{
      type: "persist_gp_upgrades",
      ids: [
        "gp_overclock",
        "gp_cost_curve",
        "gp_offline_router",
        "gp_substation_ai",
        "gp_buffer_banks",
        "gp_autonomy"
      ]
    }]
  },
  {
    id: "gu_meta_collapse",
    name: "Meta Collapse",
    description: "Facility・Research・GP・UP Upgradeのコストを大幅に低下させます。",
    cost: 26,
    requires: ["gu_time_bank"],
    effects: [
      { type: "facility_upgrade_cost_mult", value: 0.6 },
      { type: "research_cost_mult", value: 0.75 },
      { type: "gp_upgrade_cost_mult", value: 0.7 },
      { type: "gu_upgrade_cost_mult", value: 0.85 }
    ]
  },
  {
    id: "gu_fractal_boot",
    name: "Fractal Boot",
    description: "Grid Unification後にPowerの25%を保持し、10分間全設備出力が6倍になります。",
    cost: 28,
    requires: ["gu_fractal_mesh"],
    effects: [
      { type: "power_keep_ratio", layer: "gu", value: 0.25 },
      { type: "startup_output_mult", value: 6, duration: 600 }
    ]
  },
  {
    id: "gu_eternal_labs",
    name: "Eternal Labs",
    description: "Grid Unification後もResearchをすべて保持します。",
    cost: 32,
    requires: ["gu_memory_lattice"],
    effects: [{ type: "research_preserve_all", value: true }]
  },
  {
    id: "gu_total_recall",
    name: "Total Recall",
    description: "Grid Unification後もGP Upgradeをすべて保持します。",
    cost: 34,
    requires: ["gu_gp_memory"],
    effects: [{ type: "persist_gp_upgrades", all: true }]
  },
  {
    id: "gu_dawn_protocol",
    name: "Dawn Protocol",
    description: "Grid Unification後の20分間、全設備出力が10倍になります。",
    cost: 36,
    requires: ["gu_fractal_boot"],
    effects: [{ type: "startup_output_mult", value: 10, duration: 1200 }]
  },
  {
    id: "gu_cross_layer_fusion",
    name: "Cross-Layer Fusion",
    description: "現在のGP量が全設備出力とUP倍率の両方に影響します。",
    cost: 60,
    requires: ["gu_omega_protocol"],
    effects: [
      { type: "gp_to_output_mult", divisor: 100, scale: 0.03, cap: 6 },
      { type: "gp_to_gu_mult", divisor: 200, scale: 0.02, cap: 4 }
    ]
  },
  {
    id: "gu_unity_chronicle",
    name: "Unity Chronicle",
    description: "Grid Unification回数とTransmission回数に応じて全設備出力が上昇します。",
    cost: 70,
    requires: ["gu_omega_protocol"],
    effects: [
      { type: "grid_unification_count_output_mult", value: 0.4 },
      { type: "transmission_count_output_mult", value: 0.1 }
    ]
  },
  {
    id: "gu_anchor_relay",
    name: "Anchor Relay",
    description: "Transmission倍率とGP獲得量をさらに2倍にします。",
    cost: 75,
    requires: ["gu_cross_layer_fusion"],
    effects: [
      { type: "transmission_mult", value: 2 },
      { type: "gp_gain_mult", value: 2 }
    ]
  }
);

for (const upgrade of GP_UPGRADES) {
  upgrade.cost = Math.max(1, Math.floor(upgrade.cost * GP_UPGRADE_COST_FACTOR));
}

for (const upgrade of GU_UPGRADES) {
  upgrade.cost = Math.max(1, Math.floor(upgrade.cost * GU_UPGRADE_COST_FACTOR));
}

const TOTAL_GENERATED_ACHIEVEMENTS = [
  { id: "generated_1e3", name: "First Kilowatt", description: "総発電量1e3 W到達", value: "1e3" },
  { id: "generated_1e6", name: "Regional Grid", description: "総発電量1e6 W到達", value: "1e6" },
  { id: "generated_1e9", name: "Nation Grid", description: "総発電量1e9 W到達", value: "1e9" },
  { id: "generated_1e12", name: "Planet Grid", description: "総発電量1e12 W到達", value: "1e12" },
  { id: "generated_1e15", name: "Solar Century", description: "総発電量1e15 W到達", value: "1e15" },
  { id: "generated_1e18", name: "Star Grid", description: "総発電量1e18 W到達", value: "1e18" },
  { id: "generated_1e21", name: "Penrose Budget", description: "総発電量1e21 W到達", value: "1e21" },
  { id: "generated_1e24", name: "Type I Dream", description: "総発電量1e24 W到達", value: "1e24" },
  { id: "generated_1e30", name: "Type II Dream", description: "総発電量1e30 W到達", value: "1e30" },
  { id: "generated_1e36", name: "Type III Dream", description: "総発電量1e36 W到達", value: "1e36" },
  { id: "generated_1e42", name: "Galactic Utility", description: "総発電量1e42 W到達", value: "1e42" },
  { id: "generated_1e48", name: "Omega Current", description: "総発電量1e48 W到達", value: "1e48" }
];

const BEST_PPS_ACHIEVEMENTS = [
  { id: "pps_1e2", name: "Steady Hands", description: "Best PPSが1e2 W/s到達", value: "1e2" },
  { id: "pps_1e4", name: "Local Grid", description: "Best PPSが1e4 W/s到達", value: "1e4" },
  { id: "pps_1e6", name: "Regional Surge", description: "Best PPSが1e6 W/s到達", value: "1e6" },
  { id: "pps_1e9", name: "Industrial Tide", description: "Best PPSが1e9 W/s到達", value: "1e9" },
  { id: "pps_1e12", name: "Planetary Tempo", description: "Best PPSが1e12 W/s到達", value: "1e12" },
  { id: "pps_1e15", name: "Solar Torrent", description: "Best PPSが1e15 W/s到達", value: "1e15" },
  { id: "pps_1e18", name: "Fusion Storm", description: "Best PPSが1e18 W/s到達", value: "1e18" },
  { id: "pps_1e21", name: "Antimatter Pulse", description: "Best PPSが1e21 W/s到達", value: "1e21" },
  { id: "pps_1e24", name: "Dark Horizon", description: "Best PPSが1e24 W/s到達", value: "1e24" },
  { id: "pps_1e30", name: "Universal Rhythm", description: "Best PPSが1e30 W/s到達", value: "1e30" }
];

const GENERATOR_OWNERSHIP_ACHIEVEMENTS = GENERATORS.flatMap((generator) => [
  { id: `${generator.id}_own_1`, name: `${generator.name} Online`, description: `${generator.name}を1台所持`, count: 1 },
  { id: `${generator.id}_own_10`, name: `${generator.name} Fleet`, description: `${generator.name}を10台所持`, count: 10 },
  { id: `${generator.id}_own_25`, name: `${generator.name} Wing`, description: `${generator.name}を25台所持`, count: 25 },
  { id: `${generator.id}_own_50`, name: `${generator.name} Sector`, description: `${generator.name}を50台所持`, count: 50 },
  { id: `${generator.id}_own_100`, name: `${generator.name} Dominion`, description: `${generator.name}を100台所持`, count: 100 }
].map((entry) => ({
  id: entry.id,
  name: entry.name,
  description: entry.description,
  check: (inputState) => toDecimal(inputState.generators?.[generator.id]?.count || 0).gte(entry.count)
})));

const COLLECTION_ACHIEVEMENTS = [
  { id: "facility_10", name: "Retrofit Crew", description: "Facility Upgradeを10個購入", count: 10, key: "facilityUpgrades" },
  { id: "facility_25", name: "Grid Modernizer", description: "Facility Upgradeを25個購入", count: 25, key: "facilityUpgrades" },
  { id: "facility_50", name: "Infrastructure Wave", description: "Facility Upgradeを50個購入", count: 50, key: "facilityUpgrades" },
  { id: "facility_100", name: "Facility Empire", description: "Facility Upgradeを100個購入", count: 100, key: "facilityUpgrades" },
  { id: "facility_150", name: "Mechanical Heaven", description: "Facility Upgradeを150個購入", count: 150, key: "facilityUpgrades" },
  { id: "research_1", name: "First Theory", description: "Researchを1個購入", count: 1, key: "research" },
  { id: "research_5", name: "Lab Team", description: "Researchを5個購入", count: 5, key: "research" },
  { id: "research_10", name: "Research Division", description: "Researchを10個購入", count: 10, key: "research" },
  { id: "research_20", name: "Think Tank", description: "Researchを20個購入", count: 20, key: "research" },
  { id: "research_all", name: "Complete Doctrine", description: "Researchをすべて購入", count: W_RESEARCH.length, key: "research" },
  { id: "gp_up_1", name: "Signal Primer", description: "GP Upgradeを1個購入", count: 1, key: "gpUpgrades" },
  { id: "gp_up_5", name: "Signal Engineer", description: "GP Upgradeを5個購入", count: 5, key: "gpUpgrades" },
  { id: "gp_up_10", name: "Golden Route", description: "GP Upgradeを10個購入", count: 10, key: "gpUpgrades" },
  { id: "gp_up_20", name: "Transmission Palace", description: "GP Upgradeを20個購入", count: 20, key: "gpUpgrades" },
  { id: "gu_up_1", name: "Union Primer", description: "UP Upgradeを1個購入", count: 1, key: "guUpgrades" },
  { id: "gu_up_5", name: "Union Engineer", description: "UP Upgradeを5個購入", count: 5, key: "guUpgrades" },
  { id: "gu_up_10", name: "Violet Route", description: "UP Upgradeを10個購入", count: 10, key: "guUpgrades" },
  { id: "gu_up_15", name: "Unified Palace", description: "UP Upgradeを15個購入", count: 15, key: "guUpgrades" }
].map((entry) => ({
  id: entry.id,
  name: entry.name,
  description: entry.description,
  check: (inputState) => Object.values(inputState[entry.key] || {}).filter(Boolean).length >= entry.count
}));

const RESOURCE_ACHIEVEMENTS = [
  { id: "gp_10", name: "Grid Architect", description: "GPを10所持", value: "10", key: "gridPoints" },
  { id: "gp_100", name: "Signal Reserve", description: "GPを100所持", value: "100", key: "gridPoints" },
  { id: "gp_1e3", name: "Signal Empire", description: "GPを1e3所持", value: "1e3", key: "gridPoints" },
  { id: "gp_1e4", name: "Signal Ocean", description: "GPを1e4所持", value: "1e4", key: "gridPoints" },
  { id: "gp_1e5", name: "Signal Galaxy", description: "GPを1e5所持", value: "1e5", key: "gridPoints" },
  { id: "up_1", name: "Unifier", description: "UPを1所持", value: "1", key: "gridUnification" },
  { id: "up_10", name: "Federal Mesh", description: "UPを10所持", value: "10", key: "gridUnification" },
  { id: "up_50", name: "Planetary Union", description: "UPを50所持", value: "50", key: "gridUnification" },
  { id: "up_100", name: "Unified Forever", description: "UPを100所持", value: "100", key: "gridUnification" },
  { id: "up_500", name: "Union Sea", description: "UPを500所持", value: "500", key: "gridUnification" }
].map((entry) => ({
  id: entry.id,
  name: entry.name,
  description: entry.description,
  check: (inputState) => toDecimal(inputState[entry.key] || 0).gte(entry.value)
}));

const PRESTIGE_ACHIEVEMENTS = [
  { id: "tx_1", name: "First Transmission", description: "Transmissionを1回実行", count: 1, key: "transmissionCount" },
  { id: "tx_5", name: "Relay Worker", description: "Transmissionを5回実行", count: 5, key: "transmissionCount" },
  { id: "tx_10", name: "Frequent Operator", description: "Transmissionを10回実行", count: 10, key: "transmissionCount" },
  { id: "tx_25", name: "Grid Veteran", description: "Transmissionを25回実行", count: 25, key: "transmissionCount" },
  { id: "tx_50", name: "Relay Marshal", description: "Transmissionを50回実行", count: 50, key: "transmissionCount" },
  { id: "tx_100", name: "Signal Emperor", description: "Transmissionを100回実行", count: 100, key: "transmissionCount" },
  { id: "gu_1", name: "First Unification", description: "Grid Unificationを1回実行", count: 1, key: "gridUnificationCount" },
  { id: "gu_5", name: "Mesh Binder", description: "Grid Unificationを5回実行", count: 5, key: "gridUnificationCount" },
  { id: "gu_10", name: "Unity Minister", description: "Grid Unificationを10回実行", count: 10, key: "gridUnificationCount" },
  { id: "gu_25", name: "Union Sovereign", description: "Grid Unificationを25回実行", count: 25, key: "gridUnificationCount" },
  { id: "gu_50", name: "Violet Eternity", description: "Grid Unificationを50回実行", count: 50, key: "gridUnificationCount" }
].map((entry) => ({
  id: entry.id,
  name: entry.name,
  description: entry.description,
  check: (inputState) => (inputState.stats?.[entry.key] || 0) >= entry.count
}));

const SPECIAL_ACHIEVEMENTS = [
  {
    id: "all_generators_seen",
    name: "Full Catalog",
    description: "すべてのGeneratorを1台以上所持",
    check: (inputState) => GENERATORS.every((generator) => toDecimal(inputState.generators?.[generator.id]?.count || 0).gte(1))
  },
  {
    id: "all_facility_complete",
    name: "Full Retrofit",
    description: "Facility Upgradeをすべて購入",
    check: (inputState) => Object.values(inputState.facilityUpgrades || {}).every(Boolean)
  },
  {
    id: "all_gp_complete",
    name: "Golden Crown",
    description: "GP Upgradeをすべて購入",
    check: (inputState) => Object.values(inputState.gpUpgrades || {}).every(Boolean)
  },
  {
    id: "all_gu_complete",
    name: "Violet Crown",
    description: "UP Upgradeをすべて購入",
    check: (inputState) => Object.values(inputState.guUpgrades || {}).every(Boolean)
  }
];

const ACHIEVEMENTS = [
  ...TOTAL_GENERATED_ACHIEVEMENTS.map((entry) => ({
    id: entry.id,
    name: entry.name,
    description: entry.description,
    check: (inputState) => toDecimal(inputState.stats?.totalGenerated || 0).gte(entry.value)
  })),
  ...BEST_PPS_ACHIEVEMENTS.map((entry) => ({
    id: entry.id,
    name: entry.name,
    description: entry.description,
    check: (inputState) => toDecimal(inputState.stats?.bestPps || 0).gte(entry.value)
  })),
  ...GENERATOR_OWNERSHIP_ACHIEVEMENTS,
  ...COLLECTION_ACHIEVEMENTS,
  ...RESOURCE_ACHIEVEMENTS,
  ...PRESTIGE_ACHIEVEMENTS,
  ...SPECIAL_ACHIEVEMENTS
];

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
  enabled: false,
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
  document.body.dataset.activeTab = id;
  dom.tabs.forEach((button) => button.classList.toggle("active", button.dataset.tabButton === id));
  dom.tabPanels.forEach((panel) => {
    panel.hidden = panel.dataset.tabPanel !== id;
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

function tick(delta) {
  const pps = getCurrentPps();
  const generated = pps.times(delta);
  state.power = serializeDecimal(toDecimal(state.power).plus(generated));
  state.totalPower = serializeDecimal(toDecimal(state.totalPower).plus(generated));
  state.runTime += delta;
  state.stats.totalGenerated = serializeDecimal(toDecimal(state.stats.totalGenerated).plus(generated));
  state.stats.playTime += delta;
  state.stats.bestPps = serializeDecimal(Decimal.max(state.stats.bestPps, pps));
  updateAchievements();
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
    facility: FACILITY_UPGRADES_V2,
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
  const cost = getSystemUpgradeCost(kind, upgrade);
  if (currency.lt(cost)) {
    return;
  }

  setCurrencyAmount(kind, currency.minus(cost));
  state[collection][id] = true;
  updateAchievements();
  uiDirty = true;
}

function buyResearchNode(id) {
  const node = getUpgradeByKind("research", id);
  if (!node || hasFlag("research", id) || !isResearchUnlocked(node)) {
    return;
  }

  const power = toDecimal(state.power);
  const cost = getResearchCost(node);
  if (power.lt(cost)) {
    return;
  }

  state.power = serializeDecimal(power.minus(cost));
  state.research[id] = true;
  updateAchievements();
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

function getUnlockedAchievementCount() {
  return Object.values(state?.achievements || {}).filter(Boolean).length;
}

function getAchievementPpsMultiplier() {
  return new Decimal(1).plus(getUnlockedAchievementCount() * 0.01);
}

function updateAchievements() {
  let changed = false;

  for (const achievement of ACHIEVEMENTS) {
    if (!state.achievements[achievement.id] && achievement.check(state)) {
      state.achievements[achievement.id] = true;
      changed = true;
    }
  }

  if (changed) {
    uiDirty = true;
  }
}

function getPurchasedUpgradeEffects(upgrades, collection) {
  return upgrades.flatMap((upgrade) => {
    if (!hasFlag(collection, upgrade.id)) {
      return [];
    }

    return getNodeEffects(upgrade).map((effect) => ({ effect, upgrade }));
  });
}

function getPurchasedLayerUpgradeEffects() {
  return [
    ...getPurchasedUpgradeEffects(GP_UPGRADES, "gpUpgrades"),
    ...getPurchasedUpgradeEffects(GU_UPGRADES, "guUpgrades")
  ];
}

function getFacilityMultiplier(id) {
  let multiplier = new Decimal(1);
  const count = getGeneratorCount(id);

  for (const { effect, upgrade } of getPurchasedUpgradeEffects(FACILITY_UPGRADES_V2, "facilityUpgrades")) {
    if (upgrade.generatorId === id && effect.type === "generator_output_mult") {
      multiplier = multiplier.times(effect.value);
    }
    if (upgrade.generatorId === id && effect.type === "generator_threshold_output_mult" && count.gte(effect.threshold)) {
      multiplier = multiplier.times(effect.value);
    }
    if (effect.type === "neighbor_output_mult" && effect.targetGeneratorId === id && getGeneratorCount(upgrade.generatorId).gte(1)) {
      multiplier = multiplier.times(effect.value);
    }
  }

  return multiplier;
}

function getGeneratorCostMultiplier(id) {
  let multiplier = new Decimal(1);
  for (const { effect, upgrade } of getPurchasedUpgradeEffects(FACILITY_UPGRADES_V2, "facilityUpgrades")) {
    if (upgrade.generatorId === id && effect.type === "generator_cost_mult") {
      multiplier = multiplier.times(effect.value);
    }
    if (state.buyMode !== "1" && upgrade.generatorId === id && effect.type === "generator_bulk_buy_cost_mult") {
      multiplier = multiplier.times(effect.value);
    }
  }
  return multiplier;
}

function getStartupOutputMultiplier(runTimeSeconds = state.runTime) {
  let multiplier = new Decimal(1);
  for (const { effect } of getPurchasedLayerUpgradeEffects()) {
    if (effect.type === "startup_output_mult" && runTimeSeconds <= effect.duration) {
      multiplier = multiplier.times(effect.value);
    }
  }
  return multiplier;
}

function getGlobalUpgradeOutputMultiplier(runTimeSeconds = state.runTime) {
  let multiplier = new Decimal(1);

  for (const { effect } of getPurchasedUpgradeEffects(GP_UPGRADES, "gpUpgrades")) {
    if (effect.type === "global_output_mult") {
      multiplier = multiplier.times(effect.value);
    }
  }
  for (const { effect } of getPurchasedUpgradeEffects(GU_UPGRADES, "guUpgrades")) {
    if (effect.type === "global_output_mult") {
      multiplier = multiplier.times(effect.value);
    }
  }
  for (const { effect, upgrade } of getPurchasedUpgradeEffects(FACILITY_UPGRADES_V2, "facilityUpgrades")) {
    if (effect.type === "owned_global_output_mult" && getGeneratorCount(upgrade.generatorId).gte(effect.minCount || 1)) {
      multiplier = multiplier.times(effect.value);
    }
    if (effect.type === "generator_owned_global_mult") {
      const steps = Math.floor(getGeneratorCount(upgrade.generatorId).toNumber() / (effect.step || 1));
      if (steps > 0) {
        multiplier = multiplier.times(new Decimal(effect.value).pow(steps));
      }
    }
  }
  for (const { effect } of getPurchasedLayerUpgradeEffects()) {
    if (effect.type === "transmission_count_output_mult") {
      multiplier = multiplier.times(new Decimal(1).plus(new Decimal(effect.value).times(state.stats.transmissionCount)));
    }
    if (effect.type === "grid_unification_count_output_mult") {
      multiplier = multiplier.times(new Decimal(1).plus(new Decimal(effect.value).times(state.stats.gridUnificationCount)));
    }
    if (effect.type === "gp_to_output_mult") {
      const bonus = Math.min(
        toDecimal(state.gridPoints).div(effect.divisor || 1).times(effect.scale || 0).toNumber(),
        effect.cap ?? Number.POSITIVE_INFINITY
      );
      multiplier = multiplier.times(new Decimal(1 + Math.max(0, bonus)));
    }
  }

  return multiplier.times(getStartupOutputMultiplier(runTimeSeconds));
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
  for (const { effect } of getPurchasedUpgradeEffects(GP_UPGRADES, "gpUpgrades")) {
    if (effect.type === "cost_mult") {
      multiplier = multiplier.times(effect.value);
    }
  }
  for (const { effect } of getPurchasedUpgradeEffects(GU_UPGRADES, "guUpgrades")) {
    if (effect.type === "cost_mult") {
      multiplier = multiplier.times(effect.value);
    }
  }
  if (state.buyMode === "max") {
    for (const { effect } of getPurchasedLayerUpgradeEffects()) {
      if (effect.type === "max_buy_cost_mult") {
        multiplier = multiplier.times(effect.value);
      }
    }
  }
  return multiplier;
}

function getResearchCostMultiplier() {
  let multiplier = new Decimal(1);
  for (const effect of getPurchasedResearchEffects()) {
    if (effect.type === "research_cost_mult") {
      multiplier = multiplier.times(effect.value);
    }
  }
  for (const { effect } of getPurchasedLayerUpgradeEffects()) {
    if (effect.type === "research_cost_mult") {
      multiplier = multiplier.times(effect.value);
    }
  }
  return multiplier;
}

function getSystemUpgradeCostMultiplier(kind) {
  let multiplier = new Decimal(1);
  for (const { effect } of getPurchasedLayerUpgradeEffects()) {
    if (kind === "facility" && effect.type === "facility_upgrade_cost_mult") {
      multiplier = multiplier.times(effect.value);
    }
    if (kind === "gp" && effect.type === "gp_upgrade_cost_mult") {
      multiplier = multiplier.times(effect.value);
    }
    if (kind === "gu" && effect.type === "gu_upgrade_cost_mult") {
      multiplier = multiplier.times(effect.value);
    }
  }
  return multiplier;
}

function getResearchCost(node) {
  return toDecimal(node.cost).times(getResearchCostMultiplier());
}

function getSystemUpgradeCost(kind, upgrade) {
  return toDecimal(upgrade.cost).times(getSystemUpgradeCostMultiplier(kind));
}

function getTransmissionGainMultiplier() {
  let multiplier = new Decimal(1);
  for (const effect of getPurchasedResearchEffects()) {
    if (effect.type === "gp_gain_mult") {
      multiplier = multiplier.times(effect.value);
    }
  }
  for (const { effect } of getPurchasedUpgradeEffects(GP_UPGRADES, "gpUpgrades")) {
    if (effect.type === "gp_gain_mult") {
      multiplier = multiplier.times(effect.value);
    }
  }
  for (const { effect } of getPurchasedUpgradeEffects(GU_UPGRADES, "guUpgrades")) {
    if (effect.type === "gp_gain_mult") {
      multiplier = multiplier.times(effect.value);
    }
  }
  return multiplier;
}

function getTransmissionOutputMultiplier() {
  let multiplier = toDecimal(state.gridPoints).div(25).plus(1);
  for (const effect of getPurchasedResearchEffects()) {
    if (effect.type === "transmission_mult") {
      multiplier = multiplier.times(effect.value);
    }
  }
  for (const { effect } of getPurchasedUpgradeEffects(GP_UPGRADES, "gpUpgrades")) {
    if (effect.type === "transmission_mult") {
      multiplier = multiplier.times(effect.value);
    }
  }
  for (const { effect } of getPurchasedUpgradeEffects(GU_UPGRADES, "guUpgrades")) {
    if (effect.type === "transmission_mult") {
      multiplier = multiplier.times(effect.value);
    }
  }
  for (const { effect, upgrade } of getPurchasedUpgradeEffects(FACILITY_UPGRADES_V2, "facilityUpgrades")) {
    if (effect.type === "transmission_mult_if_owned" && getGeneratorCount(upgrade.generatorId).gte(effect.minCount || 1)) {
      multiplier = multiplier.times(effect.value);
    }
  }
  for (const { effect } of getPurchasedLayerUpgradeEffects()) {
    if (effect.type === "gp_based_transmission_mult") {
      const bonus = Math.min(
        toDecimal(state.gridPoints).div(effect.divisor || 1).times(effect.scale || 0).toNumber(),
        effect.cap ?? Number.POSITIVE_INFINITY
      );
      multiplier = multiplier.times(new Decimal(1 + Math.max(0, bonus)));
    }
  }
  return multiplier;
}

function getGuOutputMultiplier() {
  let multiplier = toDecimal(state.gridUnification).times(0.5).plus(1);
  for (const { effect } of getPurchasedUpgradeEffects(GU_UPGRADES, "guUpgrades")) {
    if (effect.type === "gu_mult") {
      multiplier = multiplier.times(effect.value);
    }
    if (effect.type === "gp_to_gu_mult") {
      const bonus = Math.min(
        toDecimal(state.gridPoints).div(effect.divisor || 1).times(effect.scale || 0).toNumber(),
        effect.cap ?? Number.POSITIVE_INFINITY
      );
      multiplier = multiplier.times(new Decimal(1 + Math.max(0, bonus)));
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
  for (const { effect } of getPurchasedUpgradeEffects(GP_UPGRADES, "gpUpgrades")) {
    if (effect.type === "offline_cap_bonus") {
      total += effect.value;
    }
  }
  for (const { effect } of getPurchasedUpgradeEffects(GU_UPGRADES, "guUpgrades")) {
    if (effect.type === "offline_cap_bonus") {
      total += effect.value;
    }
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
  for (const { effect } of getPurchasedUpgradeEffects(GP_UPGRADES, "gpUpgrades")) {
    if (effect.type === "offline_efficiency_bonus") {
      total += effect.value;
    }
  }
  for (const { effect } of getPurchasedUpgradeEffects(GU_UPGRADES, "guUpgrades")) {
    if (effect.type === "offline_efficiency_bonus") {
      total += effect.value;
    }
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

  const offlineEfficiency = getOfflineEfficiency();
  const breakpoints = new Set([0, capped]);
  const currentRunTime = state.runTime;

  for (const { effect } of getPurchasedLayerUpgradeEffects()) {
    if (effect.type !== "startup_output_mult") {
      continue;
    }

    const remaining = effect.duration - currentRunTime;
    if (remaining > 0 && remaining < capped) {
      breakpoints.add(remaining);
    }
  }

  const sortedBreakpoints = Array.from(breakpoints).sort((left, right) => left - right);
  let gain = new Decimal(0);

  for (let index = 0; index < sortedBreakpoints.length - 1; index += 1) {
    const segmentStart = sortedBreakpoints[index];
    const segmentEnd = sortedBreakpoints[index + 1];
    const duration = segmentEnd - segmentStart;

    if (duration <= 0) {
      continue;
    }

    gain = gain.plus(getCurrentPps(currentRunTime + segmentStart).times(new Decimal(duration).times(offlineEfficiency)));
  }

  state.power = serializeDecimal(toDecimal(state.power).plus(gain));
  state.totalPower = serializeDecimal(toDecimal(state.totalPower).plus(gain));
  state.stats.totalGenerated = serializeDecimal(toDecimal(state.stats.totalGenerated).plus(gain));
  state.runTime += capped;
}

function getCurrentPps(runTimeSeconds = state.runTime) {
  let total = new Decimal(0);
  const researchMultiplier = getResearchOutputMultiplier();
  const globalUpgradeMultiplier = getGlobalUpgradeOutputMultiplier(runTimeSeconds);
  const transmissionMultiplier = getTransmissionOutputMultiplier();
  const guMultiplier = getGuOutputMultiplier();
  const achievementMultiplier = getAchievementPpsMultiplier();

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
        .times(globalUpgradeMultiplier)
        .times(transmissionMultiplier)
        .times(guMultiplier)
    );
  }

  return total.times(achievementMultiplier);
}

function getGeneratorCost(generator, amount) {
  const owned = getGeneratorCount(generator.id);
  const baseCost = toDecimal(generator.baseCost);
  const rate = new Decimal(BASE_COST_RATE);
  const costMultiplier = getCostMultiplier().times(getGeneratorCostMultiplier(generator.id));

  if (amount <= 0) {
    return new Decimal(0);
  }

  if (rate.eq(1)) {
    return baseCost.times(amount).times(costMultiplier);
  }

  const start = rate.pow(owned);
  const numerator = rate.pow(amount).minus(1);
  return baseCost.times(start).times(numerator).div(rate.minus(1)).times(costMultiplier);
}

function getMaxAffordable(generator) {
  const power = toDecimal(state.power).toNumber();
  const owned = getGeneratorCount(generator.id).toNumber();
  const base = toDecimal(generator.baseCost).toNumber()
    * getCostMultiplier().toNumber()
    * getGeneratorCostMultiplier(generator.id).toNumber();
  const rate = BASE_COST_RATE;
  const scaled = base * Math.pow(rate, owned);

  if (power <= 0 || scaled <= 0) {
    return { count: 0, cost: new Decimal(0) };
  }

  let max;
  if (rate <= 1) {
    max = Math.floor(power / scaled);
  } else {
    max = Math.floor(Math.log((power * (rate - 1)) / scaled + 1) / Math.log(rate));
  }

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
  updateAchievements();
  uiDirty = true;
}

function getTransmissionReward() {
  const threshold = new Decimal(PRESTIGE_LAYERS[0].unlockAtTotalPower);
  if (toDecimal(state.totalPower).lt(threshold)) {
    return new Decimal(0);
  }
  return toDecimal(state.totalPower).div(threshold).pow(0.6).times(1.5).times(getTransmissionGainMultiplier()).floor();
}

function executeTransmission() {
  const reward = getTransmissionReward();
  if (reward.lte(0)) {
    return;
  }

  state.gridPoints = serializeDecimal(toDecimal(state.gridPoints).plus(reward));
  state.stats.transmissionCount += 1;
  resetRun(false);
  updateAchievements();
  uiDirty = true;
}

function getGridUnificationReward() {
  const threshold = new Decimal(PRESTIGE_LAYERS[1].unlockAtTotalPower);
  if (toDecimal(state.totalPower).lt(threshold)) {
    return new Decimal(0);
  }
  return toDecimal(state.totalPower).div(threshold).pow(0.35).times(1.2).floor();
}

function executeGridUnification() {
  const reward = getGridUnificationReward();
  if (reward.lte(0)) {
    return;
  }

  state.gridUnification = serializeDecimal(toDecimal(state.gridUnification).plus(reward));
  state.stats.gridUnificationCount += 1;
  resetRun(true);
  updateAchievements();
  uiDirty = true;
}

function getPowerKeepRatio(layer) {
  let ratio = 0;
  for (const { effect } of getPurchasedLayerUpgradeEffects()) {
    if (effect.type === "power_keep_ratio" && (!effect.layer || effect.layer === layer || effect.layer === "both")) {
      ratio += effect.value;
    }
  }
  return Math.min(ratio, 0.95);
}

function getPreservedResearchIds() {
  const preserved = new Set();
  let preserveAll = false;

  for (const { effect } of getPurchasedLayerUpgradeEffects()) {
    if (effect.type === "research_preserve_all" && effect.value) {
      preserveAll = true;
    }
    if (effect.type === "research_preserve_ids") {
      for (const id of effect.ids || []) {
        preserved.add(id);
      }
    }
  }

  if (preserveAll) {
    for (const node of W_RESEARCH) {
      preserved.add(node.id);
    }
  }

  return preserved;
}

function getPreservedGpUpgradeIds() {
  const preserved = new Set();
  let preserveAll = false;

  for (const { effect } of getPurchasedUpgradeEffects(GU_UPGRADES, "guUpgrades")) {
    if (effect.type === "persist_gp_upgrades" && effect.all) {
      preserveAll = true;
    }
    if (effect.type === "persist_gp_upgrades") {
      for (const id of effect.ids || []) {
        preserved.add(id);
      }
    }
  }

  if (preserveAll) {
    for (const upgrade of GP_UPGRADES) {
      preserved.add(upgrade.id);
    }
  }

  return preserved;
}

function resetRun(fromGU) {
  const gu = state.gridUnification;
  const guUpgrades = { ...state.guUpgrades };
  const powerRetention = getPowerKeepRatio(fromGU ? "gu" : "transmission");
  const preservedPower = toDecimal(state.power).times(powerRetention);
  const preservedResearchIds = getPreservedResearchIds();
  const previousResearch = { ...state.research };
  const preservedGpIds = fromGU ? getPreservedGpUpgradeIds() : new Set();
  const achievements = { ...state.achievements };
  const gp = fromGU ? "0" : state.gridPoints;
  const gpUpgrades = fromGU
    ? GP_UPGRADES.reduce((accumulator, upgrade) => {
      accumulator[upgrade.id] = preservedGpIds.has(upgrade.id) ? state.gpUpgrades[upgrade.id] : false;
      return accumulator;
    }, {})
    : { ...state.gpUpgrades };
  const stats = { ...state.stats };

  state = createDefaultState();
  state.power = serializeDecimal(preservedPower);
  state.totalPower = serializeDecimal(preservedPower);
  state.gridPoints = gp;
  state.gridUnification = gu;
  state.gpUpgrades = gpUpgrades;
  state.guUpgrades = guUpgrades;
  state.achievements = achievements;
  state.stats = stats;
  state.runTime = 0;

  for (const researchId of preservedResearchIds) {
    if (previousResearch[researchId]) {
      state.research[researchId] = true;
    }
  }

  for (const upgrade of GP_UPGRADES) {
    if (!hasFlag("gpUpgrades", upgrade.id) || !upgrade.generatorId) {
      continue;
    }

    for (const effect of getNodeEffects(upgrade)) {
      if (effect.type === "starter_bonus") {
        state.generators[upgrade.generatorId].count = serializeDecimal(
          Decimal.max(state.generators[upgrade.generatorId].count, effect.value)
        );
      }
    }
  }

  state.lastUpdate = Date.now();
}
