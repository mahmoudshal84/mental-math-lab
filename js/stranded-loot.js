/* Stranded: gear and loot (Phase 1)
   Guardrails (teacher, Dec 2026): loot only drops from playing. Nothing is bought, and there are no loot boxes,
   spin wheels or anything like gambling.
   Every item is { id, slot: "melee" | "ranged" | "armor", name, rarity 0-3, power, perks: [ids], up: workshop upgrades 0-5 }.
   Rarity: 0 Common, 1 Rare, 2 Epic, 3 Legendary. Each has its own glow color, sparkle and drop sound. */
window.MML = window.MML || {};
(function (MML) {
  const NAMES = {
    melee: ["Sprout Sword", "Breeze Blade", "Petal Saber", "Comet Cutlass"],
    ranged: ["Pop Blaster", "Dewdrop Zapper", "Sunbeam Shooter", "Starlight Caster"],
    armor: ["Meadow Vest", "Cloudweave Coat", "Petal Guard", "Aurora Mantle"],
  };
  const PERKS = {
    sweep: { slot: "melee", name: "Sweeping", text: "Wider sword swings" },
    swift: { slot: "melee", name: "Swift", text: "Swings 15% faster" },
    mighty: { slot: "melee", name: "Mighty", text: "+15% sword damage" },
    rapid: { slot: "ranged", name: "Rapid", text: "Blaster recharges faster" },
    pierce: { slot: "ranged", name: "Piercing", text: "Shots go through 1 enemy" },
    twin: { slot: "ranged", name: "Twin shot", text: "Fires two shots at once" },
    sturdy: { slot: "armor", name: "Sturdy", text: "Take 10% less damage" },
    roll: { slot: "armor", name: "Quick roll", text: "Dodge comes back 25% sooner" },
    berry: { slot: "armor", name: "Berry lover", text: "Berries heal 40% more" },
  };
  const RARITY_BONUS = [0, 2, 4, 7];
  const SLOTS = ["melee", "ranged", "armor"];
  const newId = () => Math.random().toString(36).slice(2, 9);

  function starter() {
    return {
      melee: { id: "s-melee", slot: "melee", name: NAMES.melee[0], rarity: 0, power: 5, perks: [] },
      ranged: { id: "s-ranged", slot: "ranged", name: NAMES.ranged[0], rarity: 0, power: 5, perks: [] },
      armor: { id: "s-armor", slot: "armor", name: NAMES.armor[0], rarity: 0, power: 5, perks: [] },
    };
  }
  // Drop chances by rarity (common, rare, epic, legendary). minRarity guarantees a floor (crates, the boss).
  function rollRarity(minRarity = 0) {
    const r = Math.random();
    let rar = r < 0.02 ? 3 : r < 0.12 ? 2 : r < 0.4 ? 1 : 0;
    return Math.max(rar, minRarity);
  }
  // A new item. level = the mission's gear level (Landing Meadow = 1).
  function make(opts = {}) {
    const slot = opts.slot || SLOTS[Math.floor(Math.random() * 3)];
    const rarity = opts.rarity != null ? opts.rarity : rollRarity(opts.minRarity || 0);
    const level = opts.level || 1;
    const power = 4 + level * 2 + Math.floor(Math.random() * 4) + RARITY_BONUS[rarity];
    const pool = Object.keys(PERKS).filter((k) => PERKS[k].slot === slot);
    const nPerks = rarity === 3 ? 2 : rarity >= 1 ? 1 : 0;
    const perks = [];
    while (perks.length < nPerks) { const p = pool[Math.floor(Math.random() * pool.length)]; if (!perks.includes(p)) perks.push(p); }
    return { id: newId(), slot, name: NAMES[slot][rarity], rarity, power, perks };
  }
  // Clean an item loaded from a save (anything odd is dropped)
  function clean(it) {
    if (!it || typeof it !== "object" || !SLOTS.includes(it.slot)) return null;
    const rarity = Math.min(3, Math.max(0, Math.floor(it.rarity) || 0));
    return {
      id: String(it.id || newId()).slice(0, 12), slot: it.slot, name: String(it.name || NAMES[it.slot][rarity]).slice(0, 40),
      rarity, power: Math.min(99, Math.max(1, Math.floor(it.power) || 1)), up: Math.min(5, Math.max(0, Math.floor(it.up) || 0)),
      perks: Array.isArray(it.perks) ? it.perks.filter((p) => PERKS[p] && PERKS[p].slot === it.slot).slice(0, 2) : [],
    };
  }
  // What the gear does in a fight
  function stats(gear) {
    const has = (p) => SLOTS.some((s) => gear[s] && gear[s].perks.includes(p));
    const m = gear.melee.power, r = gear.ranged.power, a = gear.armor.power;
    return {
      melee: (6 + m * 0.9) * (has("mighty") ? 1.15 : 1),
      meleeArc: has("sweep") ? 2.6 : 1.95,          // radians
      meleeSpeed: has("swift") ? 0.85 : 1,         // multiplies the cooldown
      ranged: 3 + r * 0.6,
      recharge: has("rapid") ? 0.38 : 0.55,
      pierce: has("pierce") ? 1 : 0, twin: has("twin"),
      maxHp: 100 + a * 2,
      reduce: Math.min(0.5, a * 0.018 + (has("sturdy") ? 0.1 : 0)),
      rollCd: has("roll") ? 0.56 : 0.75,
      berry: has("berry") ? 1.4 : 1,
    };
  }

  // "Petal Saber +2" after two workshop upgrades
  const label = (it) => it.name + (it.up ? " +" + it.up : "");
  MML.strandedLoot = { label, NAMES, PERKS, SLOTS, starter, make, clean, stats, rollRarity, BAG_MAX: 40 };
})(window.MML);
