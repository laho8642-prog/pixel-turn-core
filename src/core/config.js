export const CONFIG = Object.freeze({
  build: "t5.c2",

  display: Object.freeze({
    logicalWidth: 480,
    logicalHeight: 270,
    targetFps: 60,
    maxDt: 0.05,
  }),

  battle: Object.freeze({
    actionValueBase: 10000,
    maxSkillPoints: 5,
    startSkillPoints: 3,
    ultMaxEnergy: 100,
    minWeaknessMatchBonus: 1,
    defFormulaConstant: 100,
  }),

  breakSystem: Object.freeze({
    minBars: 3,
    maxBars: 5,
    toughnessPerBar: 30,
    brokenDmgMult: 1.5,
    defaultPushbackRatio: 0.85,
    recoverControlImmuneTurns: 1,
  }),

  supportCharge: Object.freeze({
    maxCharge: 100,
    baseTurnGain: 12,
    onMainBasic: 22,
    onMainSkill: 32,
    onMainBreak: 18,
  }),

  dev: Object.freeze({
    enableErrorOverlay: true,
    showDebugInfo: true,
  }),
});
