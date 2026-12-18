/* Stranded: everything besides gear that students collect (Phases 2-3)
   - Dyes: colors for the character creator. Teacher's art rules always hold: dyes only change colors,
     never the modest outfit itself (girls: hijab + niqab, loose long clothes, boots; boys: hood up + mask).
   - Decorations for the camp (furniture, banners, lights, plants).
   - Garden seeds, and boss trophies for the trophy shelf.
   All of it is earned by playing: nothing is bought and nothing comes from chance purchases (teacher's guardrails). */
window.MML = window.MML || {};
(function (MML) {
  // Dye slots: "head" = the girl's hijab and niqab, or the boy's mask. "outfit" = the mint parts (girl's trousers and trim,
  // boy's hood, jacket and trousers). "glow" = the bracelet and backpack lights.
  const DYES = [
    { id: "head-sage", slot: "head", name: "Sage", color: "#778c78", rarity: 0, free: true },
    { id: "head-navy", slot: "head", name: "Navy", color: "#5b6b8f", rarity: 0, free: true },
    { id: "head-plum", slot: "head", name: "Plum", color: "#8a6a8e", rarity: 1 },
    { id: "head-charcoal", slot: "head", name: "Charcoal", color: "#66666e", rarity: 0, free: true },
    { id: "head-rose", slot: "head", name: "Dusty rose", color: "#b9808f", rarity: 1 },
    { id: "head-sky", slot: "head", name: "Sky", color: "#6f9cc0", rarity: 1 },
    { id: "head-sand", slot: "head", name: "Sand", color: "#a8916f", rarity: 1 },
    { id: "head-forest", slot: "head", name: "Forest", color: "#557a5a", rarity: 2 },
    { id: "head-lavender", slot: "head", name: "Lavender", color: "#9d8cc0", rarity: 2 },
    { id: "head-teal", slot: "head", name: "Deep teal", color: "#4f8e8a", rarity: 3 },
    { id: "outfit-mint", slot: "outfit", name: "Mint", color: "#a8c697", rarity: 0, free: true },
    { id: "outfit-sky", slot: "outfit", name: "Sky", color: "#a9cbe8", rarity: 0, free: true },
    { id: "outfit-peach", slot: "outfit", name: "Peach", color: "#efb999", rarity: 0, free: true },
    { id: "outfit-lilac", slot: "outfit", name: "Lilac", color: "#c6b4e2", rarity: 1 },
    { id: "outfit-butter", slot: "outfit", name: "Butter", color: "#e6d48a", rarity: 1 },
    { id: "outfit-coral", slot: "outfit", name: "Coral", color: "#efa19d", rarity: 1 },
    { id: "outfit-seafoam", slot: "outfit", name: "Seafoam", color: "#94d3c1", rarity: 2 },
    { id: "outfit-slate", slot: "outfit", name: "Slate", color: "#a3b0c2", rarity: 2 },
    { id: "outfit-berry", slot: "outfit", name: "Berry", color: "#cc8fb0", rarity: 3 },
    { id: "glow-teal", slot: "glow", name: "Teal glow", color: "#5ff0e0", rarity: 0, free: true },
    { id: "glow-gold", slot: "glow", name: "Gold glow", color: "#ffd36b", rarity: 1 },
    { id: "glow-pink", slot: "glow", name: "Pink glow", color: "#ff9fc6", rarity: 1 },
    { id: "glow-violet", slot: "glow", name: "Violet glow", color: "#c7a6ff", rarity: 2 },
    { id: "glow-lime", slot: "glow", name: "Lime glow", color: "#c6f27a", rarity: 2 },
    { id: "glow-sky", slot: "glow", name: "Sky glow", color: "#7fd3ff", rarity: 3 },
  ];
  const DEFAULT_STYLE = { head: "head-sage", outfit: "outfit-mint", glow: "glow-teal" };

  // Camp decorations (drawn with code in js/stranded-camp.js). size = footprint in camp grid cells.
  const DECOR = [
    { id: "bench", name: "Log bench", kind: "Furniture", rarity: 0, size: [2, 1] },
    { id: "stool", name: "Cushion stool", kind: "Furniture", rarity: 0, size: [1, 1] },
    { id: "table", name: "Round table", kind: "Furniture", rarity: 1, size: [2, 2] },
    { id: "hammock", name: "Hammock", kind: "Furniture", rarity: 2, size: [3, 1] },
    { id: "telescope", name: "Telescope", kind: "Furniture", rarity: 3, size: [1, 1] },
    { id: "blanket", name: "Picnic blanket", kind: "Furniture", rarity: 1, size: [2, 2] },
    { id: "banner", name: "Mint banner", kind: "Banner", rarity: 0, size: [1, 1] },
    { id: "pennants", name: "Star pennants", kind: "Banner", rarity: 1, size: [3, 1] },
    { id: "flag", name: "Planet flag", kind: "Banner", rarity: 2, size: [1, 1] },
    { id: "lantern", name: "Lantern post", kind: "Light", rarity: 0, size: [1, 1] },
    { id: "glowshroom", name: "Glow mushroom lamp", kind: "Light", rarity: 1, size: [1, 1] },
    { id: "stringlights", name: "String lights", kind: "Light", rarity: 2, size: [3, 1] },
    { id: "pot", name: "Flower pot", kind: "Plant", rarity: 0, size: [1, 1] },
    { id: "sapling", name: "Potted sapling", kind: "Plant", rarity: 0, size: [1, 1] },
    { id: "sunflowers", name: "Sunflower patch", kind: "Plant", rarity: 1, size: [2, 1] },
    { id: "blossom", name: "Little blossom tree", kind: "Plant", rarity: 3, size: [2, 2] },
  ];
  // Seeds for the garden. grow = minutes of real time until ready (it keeps growing while students are away).
  const SEEDS = [
    { id: "sunpetal", name: "Sunpetal seeds", rarity: 0, grow: 20, yields: "flowers", color: "#ffd36b" },
    { id: "berry", name: "Berry seeds", rarity: 0, grow: 30, yields: "berries", color: "#ff8fa8" },
    { id: "puffbloom", name: "Puffbloom seeds", rarity: 1, grow: 45, yields: "puffs", color: "#cdb6ec" },
    { id: "starfruit", name: "Starfruit seeds", rarity: 2, grow: 90, yields: "stars", color: "#ffe9a8" },
  ];
  const TROPHIES = [
    { id: "tinkerbolt", name: "Tinkerbolt", from: "Landing Meadow", planet: "meadow" },
    { id: "cumulus", name: "Cumulus", from: "Puffcloud Isles", planet: "puffcloud" },
    { id: "snowdrift", name: "Sir Snowdrift", from: "Sugarfrost", planet: "sugarfrost" },
    { id: "clamp", name: "Captain Clamp", from: "Tidepool Cove", planet: "tidepool" },
    { id: "grandbloom", name: "Grandbloom", from: "Petalwood", planet: "petalwood" },
    { id: "prismatica", name: "Prismatica", from: "Prism Canyon", planet: "prism" },
    { id: "home", name: "Homecoming", from: "the trip home", planet: "home" },
  ];
  // Ship parts: one per planet. Each one changes how the ship looks and opens the next planet.
  const SHIP_PARTS = [
    { id: "core", name: "Star Core", planet: "Landing Meadow", next: "Puffcloud Isles" },
    { id: "wings", name: "Cloud Wings", planet: "Puffcloud Isles", next: "Sugarfrost" },
    { id: "heater", name: "Snug Heater", planet: "Sugarfrost", next: "Tidepool Cove" },
    { id: "fins", name: "Tide Fins", planet: "Tidepool Cove", next: "Petalwood" },
    { id: "sail", name: "Petal Sail", planet: "Petalwood", next: "Prism Canyon" },
    { id: "prism", name: "Prism Compass", planet: "Prism Canyon", next: "Home" },
  ];
  const PLANETS = [
    { id: "meadow", name: "Landing Meadow", blurb: "Sunny meadow", ready: true },
    { id: "puffcloud", name: "Puffcloud Isles", blurb: "Sky islands", needs: "core", ready: true },
    { id: "sugarfrost", name: "Sugarfrost", blurb: "Sunny snow", needs: "wings", ready: true },
    { id: "tidepool", name: "Tidepool Cove", blurb: "Beaches", needs: "heater", ready: true },
    { id: "petalwood", name: "Petalwood", blurb: "Blossom forest", needs: "fins", ready: true },
    { id: "prism", name: "Prism Canyon", blurb: "Crystals", needs: "sail", ready: true },
  ];
  // Tinker bits: what gear breaks down into at the workshop
  const SALVAGE = [1, 3, 8, 20];
  const UPGRADE_MAX = 5;
  const upgradeCost = (item) => 4 + 4 * (item.up || 0) + item.rarity * 2;

  const byId = (list) => Object.fromEntries(list.map((x) => [x.id, x]));
  const DYE = byId(DYES), DEC = byId(DECOR), SEED = byId(SEEDS), PART = byId(SHIP_PARTS);
  const freeDyes = () => DYES.filter((d) => d.free).map((d) => d.id);

  // A random treasure the student doesn't have yet (or a seed, which can repeat). minRarity raises the floor.
  function rollTreasure(data, opts = {}) {
    const rar = MML.strandedLoot.rollRarity(opts.minRarity || 0);
    const kinds = opts.kinds || ["dye", "decor", "seed"];
    const pickFrom = (list) => {
      if (!list.length) return null;
      const best = list.filter((x) => x.rarity === rar);
      const pool = best.length ? best : list.filter((x) => x.rarity <= rar).length ? list.filter((x) => x.rarity <= rar) : list;
      return pool[Math.floor(Math.random() * pool.length)];
    };
    for (let tries = 0; tries < 6; tries++) {
      const kind = kinds[Math.floor(Math.random() * kinds.length)];
      if (kind === "dye") { const d = pickFrom(DYES.filter((x) => !data.dyes.includes(x.id))); if (d) return { type: "dye", id: d.id, name: d.name + (d.slot === "head" ? " head scarf dye" : d.slot === "outfit" ? " outfit dye" : ""), rarity: d.rarity, color: d.color }; }
      if (kind === "decor") { const d = pickFrom(DECOR); if (d) return { type: "decor", id: d.id, name: d.name, rarity: d.rarity }; }
      if (kind === "seed") { const d = pickFrom(SEEDS); if (d) return { type: "seed", id: d.id, name: d.name, rarity: d.rarity, color: d.color }; }
    }
    return null;
  }

  MML.strandedItems = { DYES, DYE, DEFAULT_STYLE, DECOR, DEC, SEEDS, SEED, TROPHIES, SHIP_PARTS, PART, PLANETS, SALVAGE, UPGRADE_MAX, upgradeCost, freeDyes, rollTreasure };
})(window.MML);
