/* Stranded: the six planets (Phase 5, Dec 2026)
   Each planet is a floating island with the same journey (so missions stay 5-10 minutes):
     landing site → Zone 1 → bridge → Zone 2 → checkpoint beacon → Zone 3 → Zone 4 → boss arena.
   A planet = layout (clearings and paths), colors, scenery, enemies per fight, a boss that guards the ship part,
   and a faceless companion hiding somewhere that joins you if you help it (a calm math moment, at your MAP tier).
   Landing Meadow's layout is exactly the Phase 1 map, so saved checkpoints still line up.
   Hints use picture-text: [K] draws a key cap, {sword} draws an icon (see stranded-art2.js). */
window.MML = window.MML || {};
(function (MML) {
  const MEADOW_PAL = {
    sky: ["#a6daf6", "#cbeafb"], grass: "#b6dc85", grassShade: "#a2cd72", cliff: "#d9b58f", cliffShade: "#c39d78", cliffDark: "#ad8766",
    path: "#f2e2c0", pathShade: "#e4cfa6", water: "#9fdcf0", waterDeep: "#7ccbe6", flowers: ["#ffffff", "#fbd3df", "#ffe08a", "#cdb6ec", "#ffc6a8"],
    tuft: ["#a2cd72", "#93c163"], pebble: "#cfc5dc", fall: true, bridge: ["#e8c99f", "#d2ae80", "#f4dcb6"], amb: "meadow",
  };
  const pal = (o) => Object.assign({}, MEADOW_PAL, o);

  const PLANETS = [
    {
      id: "meadow", name: "Landing Meadow", short: "Meadow", part: "core", level: 1,
      boss: { id: "tinkerbolt", name: "Tinkerbolt", hp: 900, attacks: ["slam", "orbs", "summon"], attacks2: ["slam", "orbs", "dash", "summon"], minion: "bloblet" },
      companion: { id: "bumble", name: "Bumble", at: ["ledge", 200, 0.45], power: "Grabs loot from far away" },
      pal: MEADOW_PAL, seed: 20261218,
      nodes: { crash: [560, 1720, 300], z1: [1220, 1660, 270], z2: [2130, 1520, 300], cp: [2560, 1130, 190], z3: [2700, 660, 310], z4: [1980, 520, 260], boss: [1090, 640, 420] },
      extras: { ledge: [380, 2000, 150, "crash", 100], nook: [3060, 880, 150, "z3", 96] },
      creek: { x1: 1610, y1: 1290, x2: 1650, y2: 1900, r: 34 }, bridge: { x: 1545, y: 1538, w: 180, h: 118 },
      ship: [520, 1650], start: [640, 1780],
      bushes: [["crash", 150, 0.62], ["z1", 75, 0.62], ["z2", 115, 0.62], ["cp", 200, 0.55], ["nook", 300, 0.5], ["nook", 130, 0.55], ["z4", 215, 0.6], ["boss", 125, 0.72], ["boss", 320, 0.72]],
      crates: [["ledge", 0, 0], ["z1", 250, 0.58], ["z2", 55, 0.6], ["nook", 20, 0.2], ["z4", 275, 0.55], ["crash", 300, 0.6]],
      rings: [["crash", ["treePink", "treeGreen", "rock", "bushBare"], 7, 0.55, 0.92], ["z1", ["treePink", "treeGreen", "rock"], 6, 0.6, 0.92], ["z2", ["treeGreen", "treePink", "rockBig", "rock"], 7, 0.55, 0.92],
        ["cp", ["treePink", "bushBare"], 3, 0.6, 0.9], ["z3", ["treePink", "treePink", "treeGreen", "rock"], 8, 0.5, 0.92], ["z4", ["rockBig", "rock", "rock", "treeGreen"], 7, 0.45, 0.9], ["boss", ["treePink", "treeGreen", "rockBig"], 9, 0.8, 0.96]],
      rocks: [["rock", "z2", -130, -110, 26], ["rock", "z3", -150, 40, 26], ["rockBig", "z4", 40, 120, 40], ["rock", "boss", -230, 200, 26], ["rock", "boss", 260, 40, 26]],
      intro: ["The Star Core rolled away! {star}", "[W][A][S][D] Move", "[J] {sword}   [K] {blaster}   [Space] {roll}"],
      zones: [
        { hint: "[J] {sword} Swing at the critters!", waves: [[["bloblet", 3]]] },
        { hint: "[K] {blaster} It aims for you!", waves: [[["buzzbot", 2], ["bloblet", 2]], [["rollbot", 1], ["buzzbot", 1], ["bloblet", 2]]], waveHints: [null, "Rollbot shakes, then charges: [Space] {roll}"] },
        { hint: "Puffcaps puff pollen: back off or [Space]", waves: [[["puffcap", 2], ["rollbot", 1], ["bloblet", 2]]] },
        { hint: "Big crowd! [1] {well} then [J]", waves: [[["bloblet", 4], ["puffcap", 1], ["buzzbot", 1], ["rollbot", 1]]] },
      ],
    },
    {
      id: "puffcloud", name: "Puffcloud Isles", short: "Puffcloud", part: "wings", level: 2, needs: "core",
      boss: { id: "cumulus", name: "Cumulus", hp: 1050, attacks: ["rain", "orbs", "summon"], attacks2: ["rain", "orbs", "dash", "summon", "rain"], minion: "puffling" },
      companion: { id: "wisp", name: "Wisp", at: ["nook", 150, 0.4], power: "Zaps enemies near you" },
      pal: pal({ sky: ["#bfe4f7", "#eef7ff"], grass: "#eef3fb", grassShade: "#dfe6f4", cliff: "#ffffff", cliffShade: "#e8ecf7", cliffDark: "#d6dcee", path: "#fdf4e0", pathShade: "#f0e2c6",
        water: "#d9f0fc", waterDeep: "#c3e6f8", flowers: ["#ffd6e0", "#e5dbf7", "#ffe8a8", "#bfe4f7", "#ffffff"], tuft: ["#cfe0d8", "#c3d8cf"], pebble: "#dfe3f3", fall: false, bridge: ["#ffffff", "#e3e6f3", "#ffffff"], amb: "sky" }),
      seed: 4401,
      nodes: { crash: [520, 560, 290], z1: [1180, 700, 270], z2: [1900, 560, 300], cp: [2500, 820, 190], z3: [2760, 1380, 310], z4: [2050, 1640, 270], boss: [1080, 1620, 420] },
      extras: { ledge: [360, 300, 150, "crash", 100], nook: [3080, 1720, 150, "z3", 96] },
      creek: { x1: 1520, y1: 380, x2: 1560, y2: 1000, r: 40 }, bridge: { x: 1450, y: 572, w: 180, h: 118 },
      ship: [500, 500], start: [620, 640],
      bushes: [["crash", 120, 0.6], ["z1", 80, 0.6], ["z2", 240, 0.6], ["cp", 30, 0.55], ["nook", 300, 0.5], ["z4", 60, 0.6], ["boss", 230, 0.72], ["boss", 20, 0.72]],
      crates: [["ledge", 0, 0], ["z1", 290, 0.58], ["z2", 100, 0.6], ["nook", 20, 0.2], ["z4", 250, 0.55], ["crash", 40, 0.6]],
      rings: [["crash", ["puffTree", "puffTreeLav", "cloudRock", "chime"], 7, 0.55, 0.92], ["z1", ["puffTree", "cloudRock", "puffTreeLav"], 6, 0.6, 0.92], ["z2", ["puffTreeLav", "puffTree", "cloudRock", "chime"], 7, 0.55, 0.92],
        ["cp", ["puffTree", "chime"], 3, 0.6, 0.9], ["z3", ["puffTree", "puffTreeLav", "cloudRock"], 8, 0.5, 0.92], ["z4", ["cloudRock", "cloudRock", "puffTree"], 7, 0.45, 0.9], ["boss", ["puffTree", "puffTreeLav", "cloudRock"], 9, 0.8, 0.96]],
      rocks: [["cloudRock", "z2", 120, 110, 28], ["cloudRock", "z3", -140, -60, 28], ["cloudRock", "z4", -60, -110, 28], ["cloudRock", "boss", 230, -200, 28], ["cloudRock", "boss", -250, -40, 28]],
      intro: ["Puffcloud Isles {star}", "Find the Cloud Wings!"],
      zones: [
        { hint: "Pufflings split in two! [J] {sword}", waves: [[["puffling", 3]]] },
        { hint: "[2] {gust} Gust pushes and blocks shots", waves: [[["buzzbot", 2], ["puffling", 2]], [["rollbot", 1], ["buzzbot", 2], ["puffling", 1]]] },
        { hint: "Combo! [1] {well} then [2] {gust}", waves: [[["puffcap", 2], ["puffling", 3]]] },
        { hint: "Big crowd! Mix your gadgets", waves: [[["puffling", 3], ["buzzbot", 2], ["rollbot", 1], ["puffcap", 1]]] },
      ],
    },
    {
      id: "sugarfrost", name: "Sugarfrost", short: "Sugarfrost", part: "heater", level: 3, needs: "wings",
      boss: { id: "snowdrift", name: "Sir Snowdrift", hp: 1200, attacks: ["lanes", "slam", "summon"], attacks2: ["lanes", "spiral", "slam", "summon", "lanes"], minion: "flurry" },
      companion: { id: "snowpuff", name: "Snowpuff", at: ["ledge", 160, 0.4], power: "Slows enemies near you" },
      pal: pal({ sky: ["#c9ecff", "#f2fbff"], grass: "#f4fafd", grassShade: "#e1eff6", cliff: "#d7ecf6", cliffShade: "#bfdeee", cliffDark: "#a9d0e4", path: "#ffe9f0", pathShade: "#f8d3df",
        water: "#d4f0fb", waterDeep: "#b6e3f5", flowers: ["#ff9fb8", "#cdeeff", "#ffe8a8", "#ffffff", "#c6f2d9"], tuft: ["#c8e3d6", "#b4d8c6"], pebble: "#d4e6f2", fall: false, bridge: ["#ffd6e0", "#f4b8c9", "#fff0f4"], amb: "snow" }),
      seed: 5502,
      nodes: { crash: [560, 1650, 300], z1: [1220, 1700, 270], z2: [2100, 1650, 300], cp: [2650, 1250, 190], z3: [2650, 640, 310], z4: [1900, 520, 260], boss: [1000, 700, 420] },
      extras: { ledge: [360, 1950, 150, "crash", 100], nook: [3020, 420, 150, "z3", 96] },
      creek: { x1: 1640, y1: 1350, x2: 1680, y2: 2060, r: 36 }, bridge: { x: 1570, y: 1622, w: 180, h: 118 },
      ship: [520, 1580], start: [640, 1710],
      bushes: [["crash", 140, 0.6], ["z1", 70, 0.62], ["z2", 120, 0.6], ["cp", 300, 0.55], ["nook", 120, 0.5], ["z4", 150, 0.6], ["boss", 130, 0.72], ["boss", 330, 0.72]],
      crates: [["ledge", 0, 0], ["z1", 250, 0.58], ["z2", 60, 0.6], ["nook", 20, 0.2], ["z4", 280, 0.55], ["crash", 300, 0.6]],
      rings: [["crash", ["snowPine", "candyCane", "iceRock"], 7, 0.55, 0.92], ["z1", ["snowPine", "iceRock", "candyCane"], 6, 0.6, 0.92], ["z2", ["snowPine", "snowPine", "iceRock", "candyCane"], 7, 0.55, 0.92],
        ["cp", ["snowPine", "candyCane"], 3, 0.6, 0.9], ["z3", ["snowPine", "iceRock", "candyCane"], 8, 0.5, 0.92], ["z4", ["iceRock", "iceRock", "snowPine"], 7, 0.45, 0.9], ["boss", ["snowPine", "candyCane", "iceRock"], 9, 0.8, 0.96]],
      rocks: [["iceRock", "z2", -130, -110, 28], ["iceRock", "z3", -150, 40, 28], ["iceRock", "z4", 40, 120, 28], ["iceRock", "boss", -230, 200, 28], ["iceRock", "boss", 260, 40, 28]],
      intro: ["Sugarfrost {star}", "Find the Snug Heater!"],
      zones: [
        { hint: "Flurries throw snowflakes: [Space] {roll}", waves: [[["flurry", 2], ["bloblet", 2]]] },
        { hint: "[3] {frost} Frost Bloom freezes them!", waves: [[["rollbot", 1], ["flurry", 1], ["bloblet", 2]], [["flurry", 2], ["puffling", 2]]] },
        { hint: "Combo! [3] {frost} then [2] {gust}", waves: [[["rollbot", 2], ["flurry", 2], ["bloblet", 2]]] },
        { hint: "Big crowd! [1] {well} [3] {frost}", waves: [[["bloblet", 3], ["flurry", 2], ["rollbot", 1], ["puffling", 2]]] },
      ],
    },
    {
      id: "tidepool", name: "Tidepool Cove", short: "Tidepool", part: "fins", level: 4, needs: "heater",
      boss: { id: "clamp", name: "Captain Clamp", hp: 1350, attacks: ["dash", "bubbles", "slam"], attacks2: ["dash", "bubbles", "slam", "summon", "dash"], minion: "snapper" },
      companion: { id: "jelly", name: "Jelly", at: ["nook", 200, 0.45], power: "A bubble blocks a hit" },
      pal: pal({ sky: ["#a9e3f5", "#e3f8ff"], grass: "#f6e3bd", grassShade: "#ecd3a3", cliff: "#e9c79c", cliffShade: "#d9b083", cliffDark: "#c59a6e", path: "#fff4dc", pathShade: "#f1dcb4",
        water: "#9fe3ee", waterDeep: "#7ad3e4", flowers: ["#ffb3b3", "#ffffff", "#ffd6a8", "#bfe4f7", "#ffe1cf"], tuft: ["#cfd9a0", "#bfcc8a"], pebble: "#f2d7c2", fall: true, bridge: ["#e8c99f", "#d2ae80", "#f4dcb6"], amb: "sea" }),
      seed: 6603,
      nodes: { crash: [600, 620, 300], z1: [1250, 560, 270], z2: [2100, 700, 300], cp: [2700, 1000, 190], z3: [2750, 1600, 310], z4: [1950, 1750, 270], boss: [950, 1600, 420] },
      extras: { ledge: [380, 330, 150, "crash", 100], nook: [3100, 1870, 150, "z3", 96] },
      creek: { x1: 1650, y1: 300, x2: 1690, y2: 960, r: 36 }, bridge: { x: 1580, y: 571, w: 180, h: 118 },
      ship: [560, 560], start: [680, 690],
      bushes: [["crash", 140, 0.6], ["z1", 70, 0.62], ["z2", 120, 0.6], ["cp", 220, 0.55], ["nook", 300, 0.5], ["z4", 60, 0.6], ["boss", 250, 0.72], ["boss", 20, 0.72]],
      crates: [["ledge", 0, 0], ["z1", 280, 0.58], ["z2", 60, 0.6], ["nook", 20, 0.2], ["z4", 240, 0.55], ["crash", 40, 0.6]],
      rings: [["crash", ["palm", "coral", "shell"], 7, 0.55, 0.92], ["z1", ["palm", "coral", "shell"], 6, 0.6, 0.92], ["z2", ["palm", "palm", "shell", "coral"], 7, 0.55, 0.92],
        ["cp", ["palm", "coral"], 3, 0.6, 0.9], ["z3", ["palm", "coral", "shell"], 8, 0.5, 0.92], ["z4", ["shell", "coral", "palm"], 7, 0.45, 0.9], ["boss", ["palm", "palm", "shell"], 9, 0.8, 0.96]],
      rocks: [["shell", "z2", -130, -110, 28], ["shell", "z3", -150, 40, 28], ["shell", "z4", 40, -120, 28], ["shell", "boss", -230, -200, 28], ["shell", "boss", 260, 40, 28]],
      intro: ["Tidepool Cove {star}", "Find the Tide Fins!"],
      zones: [
        { hint: "Snappers block the front. Hit their side!", waves: [[["snapper", 2], ["bloblet", 2]]] },
        { hint: "[1] {well} pulls them around!", waves: [[["snapper", 2], ["buzzbot", 2]], [["flurry", 2], ["snapper", 1], ["bloblet", 2]]] },
        { hint: "Combo! [3] {frost} then [J] {sword}", waves: [[["snapper", 2], ["puffcap", 2], ["buzzbot", 1]]] },
        { hint: "Big crowd! Mix your gadgets", waves: [[["snapper", 2], ["flurry", 2], ["buzzbot", 1], ["bloblet", 3]]] },
      ],
    },
    {
      id: "petalwood", name: "Petalwood", short: "Petalwood", part: "sail", level: 5, needs: "fins",
      boss: { id: "grandbloom", name: "Grandbloom", hp: 1500, still: true, attacks: ["spiral", "rain", "summon"], attacks2: ["spiral", "rain", "lanes", "summon", "spiral"], minion: "thornsprout" },
      companion: { id: "seedling", name: "Sprout", at: ["ledge", 220, 0.4], power: "Heals you a little" },
      pal: pal({ sky: ["#ffd9e8", "#fff3f8"], grass: "#c9e6a0", grassShade: "#b5d98a", cliff: "#e8bfa8", cliffShade: "#d6a78f", cliffDark: "#c39079", path: "#fde6ec", pathShade: "#f4ccd8",
        water: "#a9e1f2", waterDeep: "#86d2ea", flowers: ["#ffb0cd", "#ffffff", "#ffd6e0", "#d9c6f2", "#ffe08a"], tuft: ["#a8d27e", "#97c56d"], pebble: "#e8d3e6", fall: true, bridge: ["#e8c99f", "#d2ae80", "#f4dcb6"], amb: "meadow" }),
      seed: 7704,
      nodes: { crash: [520, 1150, 300], z1: [1150, 1500, 270], z2: [1950, 1700, 300], cp: [2600, 1500, 190], z3: [2900, 900, 310], z4: [2200, 500, 270], boss: [1150, 560, 420] },
      extras: { ledge: [300, 860, 150, "crash", 100], nook: [3150, 1250, 150, "z3", 96] },
      creek: { x1: 1520, y1: 1250, x2: 1580, y2: 2000, r: 36 }, bridge: { x: 1460, y: 1541, w: 180, h: 118 },
      ship: [480, 1090], start: [600, 1220],
      bushes: [["crash", 140, 0.6], ["z1", 70, 0.62], ["z2", 120, 0.6], ["cp", 60, 0.55], ["nook", 300, 0.5], ["z4", 150, 0.6], ["boss", 130, 0.72], ["boss", 330, 0.72]],
      crates: [["ledge", 0, 0], ["z1", 250, 0.58], ["z2", 60, 0.6], ["nook", 20, 0.2], ["z4", 280, 0.55], ["crash", 300, 0.6]],
      rings: [["crash", ["bigBlossom", "lilacTree", "mushroom", "bush"], 7, 0.55, 0.92], ["z1", ["bigBlossom", "mushroom", "lilacTree"], 6, 0.6, 0.92], ["z2", ["lilacTree", "bigBlossom", "mushroom"], 7, 0.55, 0.92],
        ["cp", ["bigBlossom", "mushroom"], 3, 0.6, 0.9], ["z3", ["bigBlossom", "lilacTree", "mushroom"], 8, 0.5, 0.92], ["z4", ["mushroom", "mushroom", "lilacTree"], 7, 0.45, 0.9], ["boss", ["bigBlossom", "lilacTree", "mushroom"], 9, 0.8, 0.96]],
      rocks: [["mushroom", "z2", -130, -110, 24], ["mushroom", "z3", -150, 40, 24], ["mushroom", "z4", 40, 120, 24], ["rock", "boss", -230, 200, 26], ["rock", "boss", 260, 40, 26]],
      intro: ["Petalwood {star}", "Find the Petal Sail!"],
      zones: [
        { hint: "Thornsprouts pop up. Hit them when they show!", waves: [[["thornsprout", 2], ["bloblet", 2]]] },
        { hint: "Snappers again: hit their side!", waves: [[["snapper", 2], ["puffcap", 2]], [["thornsprout", 2], ["bloblet", 3]]] },
        { hint: "Combo! [1] {well} then [3] {frost}", waves: [[["thornsprout", 2], ["snapper", 1], ["puffcap", 2]]] },
        { hint: "Big crowd! Mix your gadgets", waves: [[["thornsprout", 2], ["snapper", 2], ["puffcap", 1], ["bloblet", 3]]] },
      ],
    },
    {
      id: "prism", name: "Prism Canyon", short: "Prism", part: "prism", level: 6, needs: "sail",
      boss: { id: "prismatica", name: "Prismatica", hp: 1650, attacks: ["blink", "lanes", "orbs"], attacks2: ["blink", "lanes", "orbs", "summon", "spiral"], minion: "prismite" },
      companion: { id: "glint", name: "Glint", at: ["nook", 160, 0.4], power: "Makes your hits stronger" },
      pal: pal({ sky: ["#d9d0ff", "#fdf0ff"], grass: "#fbe0c8", grassShade: "#f3cdae", cliff: "#f0b896", cliffShade: "#e0a07f", cliffDark: "#cc8c6c", path: "#fff4ea", pathShade: "#f6dcc8",
        water: "#e0d4ff", waterDeep: "#cbbcfb", flowers: ["#d7c8ff", "#c8ecff", "#ffd0e6", "#fff2b8", "#ffffff"], tuft: ["#e8c6a4", "#dcb796"], pebble: "#e6d6f6", fall: true, bridge: ["#e6dcff", "#cbbcfb", "#f3eeff"], amb: "canyon" }),
      seed: 8805,
      nodes: { crash: [560, 1700, 300], z1: [1250, 1500, 270], z2: [2050, 1650, 300], cp: [2450, 1150, 190], z3: [2950, 800, 310], z4: [2150, 480, 270], boss: [1050, 700, 420] },
      extras: { ledge: [380, 1990, 150, "crash", 100], nook: [3180, 1100, 150, "z3", 96] },
      creek: { x1: 1620, y1: 1300, x2: 1680, y2: 1960, r: 36 }, bridge: { x: 1560, y: 1517, w: 180, h: 118 },
      ship: [520, 1630], start: [640, 1760],
      bushes: [["crash", 140, 0.6], ["z1", 70, 0.62], ["z2", 120, 0.6], ["cp", 220, 0.55], ["nook", 300, 0.5], ["z4", 150, 0.6], ["boss", 130, 0.72], ["boss", 330, 0.72]],
      crates: [["ledge", 0, 0], ["z1", 250, 0.58], ["z2", 60, 0.6], ["nook", 20, 0.2], ["z4", 280, 0.55], ["crash", 300, 0.6]],
      rings: [["crash", ["crystal", "mesa", "crystalBig"], 7, 0.55, 0.92], ["z1", ["crystal", "mesa", "crystal"], 6, 0.6, 0.92], ["z2", ["crystalBig", "crystal", "mesa"], 7, 0.55, 0.92],
        ["cp", ["crystal", "mesa"], 3, 0.6, 0.9], ["z3", ["crystal", "crystalBig", "mesa"], 8, 0.5, 0.92], ["z4", ["mesa", "mesa", "crystal"], 7, 0.45, 0.9], ["boss", ["crystalBig", "crystal", "mesa"], 9, 0.8, 0.96]],
      rocks: [["crystal", "z2", -130, -110, 26], ["crystal", "z3", -150, 40, 26], ["mesa", "z4", 40, 120, 36], ["crystal", "boss", -230, 200, 26], ["crystal", "boss", 260, 40, 26]],
      intro: ["Prism Canyon {star}", "Find the Prism Compass!"],
      zones: [
        { hint: "Prismites blink next to you: [Space] {roll}", waves: [[["prismite", 2], ["bloblet", 2]]] },
        { hint: "Watch for the shimmer!", waves: [[["prismite", 2], ["rollbot", 1], ["flurry", 1]], [["thornsprout", 2], ["prismite", 1], ["bloblet", 2]]] },
        { hint: "Combo! Two gadgets on one crowd", waves: [[["prismite", 2], ["flurry", 2], ["snapper", 1]]] },
        { hint: "The last crowd! Use everything", waves: [[["prismite", 2], ["rollbot", 1], ["flurry", 2], ["thornsprout", 1], ["bloblet", 2]]] },
      ],
    },
  ];
  const BY = Object.fromEntries(PLANETS.map((p) => [p.id, p]));
  // Gadgets: unlocked by ship parts (Gravity Well from the start)
  const GADGETS = [
    { id: "well", key: "1", name: "Gravity Well", cd: 12, needs: null },
    { id: "gust", key: "2", name: "Gust Burst", cd: 8, needs: "core" },
    { id: "frost", key: "3", name: "Frost Bloom", cd: 13, needs: "wings" },
  ];
  const COMPANIONS = PLANETS.map((p) => Object.assign({ planet: p.id, planetName: p.name }, p.companion));
  const COMPANION = Object.fromEntries(COMPANIONS.map((c) => [c.id, c]));
  MML.strandedPlanets = { PLANETS, BY, GADGETS, COMPANIONS, COMPANION };
})(window.MML);
