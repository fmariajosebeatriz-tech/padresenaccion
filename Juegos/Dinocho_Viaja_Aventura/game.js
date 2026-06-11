const WIDTH = 1280;
const HEIGHT = 720;
const WORLD_WIDTH = 4200;
const FLOOR_Y = 632;
const CANVAS_SCALE = 1.5;
const CANVAS_WIDTH = Math.round(WIDTH * CANVAS_SCALE);
const CANVAS_HEIGHT = Math.round(HEIGHT * CANVAS_SCALE);
const FIXED_CAMERA_OFFSET_X = (WIDTH * (CANVAS_SCALE - 1)) / 2;
const FIXED_CAMERA_OFFSET_Y = (HEIGHT * (CANVAS_SCALE - 1)) / 2;
const RENDER_RESOLUTION = Math.min(2, Math.max(1.5, window.devicePixelRatio || 1));
const RUN_ACCELERATION = 1700;
const MAX_RUN_SPEED = 470;
const AUTO_RUN_ACCELERATION = 950;
const AUTO_MAX_RUN_SPEED = 285;
const AUTO_START_DELAY = 1100;
const AUTO_FLIGHT_CRUISE_SPEED = 265;
const AUTO_FLIGHT_BOOST_SPEED = 380;
const AUTO_FLIGHT_TURN_SPEED = 60;
const STEP_ASSIST_VELOCITY = -310;
const AI_SCENE_FILES = [
  "01_airport_runway",
  "02_cloud_sky",
  "03_waterfall_valley",
  "04_desert_canyon",
  "05_mountain_meadow",
  "06_great_wall_hills",
  "07_jungle_temple",
  "08_andes_terraces",
  "09_sandstone_doorway",
  "10_coral_lagoon",
];
const WORLD_TRIP_ASSETS = [
  { key: "worldMapMagicPanelA", file: "world_map_magic_panel_a_v1.png" },
  { key: "worldMapMagicPanelB", file: "world_map_magic_panel_b_v1.png" },
  { key: "tripIguazu", file: "iguazu_bg.png" },
  { key: "tripWall", file: "muralla_bg.png" },
  { key: "tripMachu", file: "machu_bg.png" },
  { key: "tripReef", file: "arrecife_bg.png" },
];
const DINO_POSE_SCALE = 0.82;
const DINO_POSE_BODY = { width: 94, height: 182 };
const DINO_POSE_ASSETS = [
  { key: "dinoPoseIdle", file: "dinocho_idle_v1.png" },
  { key: "dinoPoseRunA", file: "dinocho_run_a_v1.png" },
  { key: "dinoPoseRunB", file: "dinocho_run_b_v1.png" },
  { key: "dinoPoseJump", file: "dinocho_jump_v1.png" },
  { key: "dinoPoseWave", file: "dinocho_wave_v1.png" },
  { key: "dinoPoseCheer", file: "dinocho_cheer_flag_v1.png" },
  { key: "dinoPoseMap", file: "dinocho_map_v1.png" },
  { key: "dinoPlanePilot", file: "dinocho_plane_pilot_v1.png" },
];
const CHARACTER_ASSETS = [
  { key: "friendUma", file: "uma.png", name: "Uma" },
  { key: "friendPapa", file: "papa_dino.png", name: "Papá Dino" },
  { key: "friendMama", file: "mama_dino.png", name: "Mamá Dino" },
  { key: "friendMaestra", file: "maestra.png", name: "Maestra" },
  { key: "friendAmarillo", file: "amigo_amarillo.png", name: "Amigo amarillo" },
];
const CHARACTER_STOPS = [
  { key: "friendMaestra", name: "Maestra", x: 320, height: 170 },
  { key: "friendUma", name: "Uma", x: 940, height: 152 },
  { key: "friendAmarillo", name: "Amigo", x: 1660, height: 158 },
  { key: "friendMama", name: "Mamá Dino", x: 2480, height: 160 },
  { key: "friendPapa", name: "Papá Dino", x: 3350, height: 172 },
];
const FLAG_ITEMS = [
  { kind: "flag", key: "flagArgentina", file: "argentina.png", label: "Argentina", x: 360, y: 518 },
  { kind: "flag", key: "flagMexico", file: "mexico.png", label: "México", x: 585, y: 428 },
  { kind: "flag", key: "flagBrasil", file: "brasil.png", label: "Brasil", x: 990, y: 338 },
  { kind: "flag", key: "flagCanada", file: "canada.png", label: "Canadá", x: 1360, y: 452 },
  { kind: "flag", key: "flagEspana", file: "espana.png", label: "España", x: 1760, y: 358 },
  { kind: "flag", key: "flagJapon", file: "japon.png", label: "Japón", x: 2220, y: 458 },
  { kind: "flag", key: "flagIndia", file: "india.png", label: "India", x: 2600, y: 348 },
  { kind: "flag", key: "flagSudafrica", file: "sudafrica.png", label: "Sudáfrica", x: 3060, y: 444 },
  { kind: "flag", key: "flagAustralia", file: "australia.png", label: "Australia", x: 3520, y: 350 },
];
const WORLD_MAP_ITEMS = [
  { ...FLAG_ITEMS[0], x: 430, y: 446, mapCue: "Sur de América" },
  { ...FLAG_ITEMS[1], x: 800, y: 330, mapCue: "Norte de América" },
  { ...FLAG_ITEMS[2], x: 1180, y: 418, mapCue: "América del Sur" },
  { ...FLAG_ITEMS[3], x: 1580, y: 256, mapCue: "Norte de América" },
  { ...FLAG_ITEMS[4], x: 2020, y: 304, mapCue: "Europa" },
  { ...FLAG_ITEMS[5], x: 2460, y: 334, mapCue: "Asia" },
  { ...FLAG_ITEMS[6], x: 2880, y: 430, mapCue: "Asia" },
  { ...FLAG_ITEMS[7], x: 3300, y: 492, mapCue: "África" },
  { ...FLAG_ITEMS[8], x: 3740, y: 468, mapCue: "Oceanía" },
];
const FRIEND_TOKEN_ITEMS = [
  { kind: "friend", key: "friendMaestra", label: "Maestra", x: 500, y: 432 },
  { kind: "friend", key: "friendUma", label: "Uma", x: 990, y: 338 },
  { kind: "friend", key: "friendAmarillo", label: "Amigo", x: 1760, y: 358 },
  { kind: "friend", key: "friendMama", label: "Mamá Dino", x: 2600, y: 348 },
  { kind: "friend", key: "friendPapa", label: "Papá Dino", x: 3520, y: 350 },
];
const STAR_ITEMS = [
  { kind: "star", key: "star", label: "Estrella", x: 360, y: 520 },
  { kind: "star", key: "star", label: "Estrella", x: 580, y: 430 },
  { kind: "star", key: "star", label: "Estrella", x: 990, y: 340 },
  { kind: "star", key: "star", label: "Estrella", x: 1360, y: 450 },
  { kind: "star", key: "star", label: "Estrella", x: 1760, y: 360 },
  { kind: "star", key: "star", label: "Estrella", x: 2220, y: 460 },
  { kind: "star", key: "star", label: "Estrella", x: 3060, y: 445 },
];
const LEVELS = [
  {
    id: 1,
    shortTitle: "Banderas",
    title: "Banderas del Mundo",
    itemSingular: "Bandera",
    itemPlural: "Banderas",
    items: FLAG_ITEMS,
    introTitle: "Nivel 1: Banderas",
    introSubtitle: "Miro, pregunto y saludo",
    collectTitle: "Bandera del mundo",
    missingTitle: "Faltan banderas",
    missingSubtitle: "Busca las del video",
    readyTitle: "¡Todas las banderas!",
    readySubtitle: "Ahora ve a la avioneta",
    completeTitle: "¡Nivel 1 completo!",
    completeSubtitle: "Dinocho saluda al mundo",
  },
  {
    id: 2,
    shortTitle: "Mapa",
    title: "Vuelta al Mundo",
    itemSingular: "País",
    itemPlural: "Países",
    items: WORLD_MAP_ITEMS,
    mode: "flight",
    introTitle: "Nivel 2: Vuelta al Mundo",
    introSubtitle: "Vuela y saluda cada país",
    collectTitle: "¡Hola, país!",
    missingTitle: "Faltan países",
    missingSubtitle: "Sigue la ruta del mapa",
    readyTitle: "¡Mapa completo!",
    readySubtitle: "Da la vuelta final",
    completeTitle: "¡Vuelta al mundo!",
    completeSubtitle: "Dinocho miró, preguntó y saludó",
  },
  {
    id: 3,
    shortTitle: "Amigos",
    title: "Amigos del Viaje",
    itemSingular: "Saludo",
    itemPlural: "Saludos",
    items: FRIEND_TOKEN_ITEMS,
    introTitle: "Nivel 3: Amigos",
    introSubtitle: "Saluda a los personajes",
    collectTitle: "¡Hola, amigo!",
    missingTitle: "Faltan saludos",
    missingSubtitle: "Busca a los amigos",
    readyTitle: "¡Todos saludaron!",
    readySubtitle: "La avioneta espera",
    completeTitle: "¡Nivel 2 completo!",
    completeSubtitle: "Dinocho viaja acompañado",
  },
  {
    id: 4,
    shortTitle: "Estrellas",
    title: "Estrellas Viajeras",
    itemSingular: "Estrella",
    itemPlural: "Estrellas",
    items: STAR_ITEMS,
    introTitle: "Nivel 4: Estrellas",
    introSubtitle: "Respira 1 2 3 y salta",
    collectTitle: "¡Estrellita!",
    missingTitle: "Faltan estrellas",
    missingSubtitle: "Salta y junta las que brillan",
    readyTitle: "¡Camino brillante!",
    readySubtitle: "Listo para despegar",
    completeTitle: "¡Viaje completo!",
    completeSubtitle: "Dinocho despega hacia otra aventura",
  },
];

class DinochoViajaScene extends Phaser.Scene {
  constructor() {
    super("DinochoViajaScene");
    this.score = 0;
    this.checkpointX = 130;
    this.finished = false;
    this.breathReady = true;
    this.lastGrounded = false;
    this.autoMode = false;
    this.autoNextJumpAt = 0;
    this.autoNextBoostAt = 0;
    this.autoLastX = 130;
    this.autoLastProgressAt = 0;
    this.autoStartedAt = 0;
    this.startAutoMode = false;
    this.currentLevelIndex = 0;
    this.level = LEVELS[0];
  }

  init(data = {}) {
    if (Number.isInteger(data.levelIndex)) {
      this.currentLevelIndex = Phaser.Math.Clamp(data.levelIndex, 0, LEVELS.length - 1);
    } else {
      const queryLevelIndex = this.getQueryLevelIndex();
      if (queryLevelIndex !== null) {
        this.currentLevelIndex = queryLevelIndex;
      }
    }
    if (typeof data.autoMode === "boolean") {
      this.startAutoMode = data.autoMode;
    } else {
      this.startAutoMode = Boolean(this.autoMode);
    }
    this.level = LEVELS[this.currentLevelIndex] || LEVELS[0];
  }

  getQueryLevelIndex() {
    try {
      const rawLevel = new URLSearchParams(window.location.search).get("level");
      if (!rawLevel) return null;
      const requestedLevel = Number(rawLevel);
      if (!Number.isFinite(requestedLevel)) return null;
      return Phaser.Math.Clamp(Math.round(requestedLevel) - 1, 0, LEVELS.length - 1);
    } catch {
      return null;
    }
  }

  preload() {
    this.load.image("dinocho", "./assets/dinocho.png");
    CHARACTER_ASSETS.forEach((asset) => {
      this.load.image(asset.key, `./assets/characters/${asset.file}`);
    });
    WORLD_TRIP_ASSETS.forEach((asset) => {
      this.load.image(asset.key, `./assets/world_trip/${asset.file}`);
    });
    DINO_POSE_ASSETS.forEach((asset) => {
      this.load.image(asset.key, `./assets/poses/${asset.file}`);
    });
    FLAG_ITEMS.forEach((flag) => {
      this.load.image(flag.key, `./assets/flags/${flag.file}`);
    });
    AI_SCENE_FILES.forEach((fileName, index) => {
      const key = `sceneAi${String(index + 1).padStart(2, "0")}`;
      this.load.image(key, `./assets/scenario_ai/soft/${fileName}_soft.png`);
    });
  }

  create() {
    this.score = 0;
    this.finished = false;
    this.breathReady = true;
    this.level = LEVELS[this.currentLevelIndex] || LEVELS[0];
    this.checkpointX = 130;
    this.autoNextJumpAt = 0;
    this.autoNextBoostAt = 0;
    this.autoLastX = 130;
    this.autoLastProgressAt = this.time.now;
    this.autoMode = Boolean(this.startAutoMode);
    this.autoStartedAt = this.autoMode ? this.time.now : 0;

    this.physics.world.setBounds(0, 0, WORLD_WIDTH, HEIGHT);
    this.cameras.main.setBounds(0, 0, WORLD_WIDTH, HEIGHT);
    this.cameras.main.setZoom(CANVAS_SCALE);
    this.cameras.main.setBackgroundColor("#9ee8ff");

    this.createTextures();
    this.applySmoothTextureFilters();
    if (this.isFlightLevel()) {
      this.createFlightLevel();
      return;
    }

    this.createBackground();
    this.createPlatforms();
    this.createCollectibles();
    this.createCharacters();
    this.createTravelBoosts();
    this.createGoal();
    this.createPlayer();
    this.createUi();
    this.createInput();
    this.debugNode = document.querySelector("#game-root");
    this.updateDebugState();

    this.physics.add.collider(this.player, this.platforms, this.onGroundTouch, undefined, this);
    this.physics.add.overlap(this.player, this.collectibles, this.collectItem, undefined, this);
    this.physics.add.overlap(this.player, this.boosts, this.useTravelBoost, undefined, this);
    this.physics.add.overlap(this.player, this.goalZone, this.finishLevel, undefined, this);

    this.cameras.main.startFollow(this.player, true, 0.09, 0.09, -90, 90);
    this.emitAutoState();
    this.showBanner(this.level.introTitle, this.level.introSubtitle);
    this.emitSceneReady();
  }

  isFlightLevel() {
    return this.level?.mode === "flight";
  }

  createFlightLevel() {
    this.movingPlatforms = this.physics.add.group({ allowGravity: false, immovable: true });
    this.platforms = this.physics.add.staticGroup();
    this.cameras.main.setZoom(CANVAS_SCALE);

    this.createFlightBackground();
    this.createFlightRoute();
    this.createCollectibles();
    this.createFlightBoosts();
    this.createFlightGoal();
    this.createFlightPlayer();
    this.createUi();
    this.createInput();
    this.debugNode = document.querySelector("#game-root");
    this.updateDebugState();

    this.physics.add.overlap(this.player, this.collectibles, this.collectItem, undefined, this);
    this.physics.add.overlap(this.player, this.boosts, this.useTravelBoost, undefined, this);
    this.physics.add.overlap(this.player, this.goalZone, this.finishLevel, undefined, this);

    this.cameras.main.startFollow(this.player, true, 0.08, 0.08, -120, 0);
    this.emitAutoState();
    this.showBanner(this.level.introTitle, this.level.introSubtitle);
    this.emitSceneReady();
  }

  createFlightBackground() {
    this.add.rectangle(0, 0, WORLD_WIDTH, HEIGHT, 0x7bd8ff).setOrigin(0).setDepth(-60);
    this.worldMapPanels = [
      this.add.image(1050, HEIGHT / 2, "worldMapMagicPanelA"),
      this.add.image(3150, HEIGHT / 2, "worldMapMagicPanelB"),
    ];
    this.worldMapPanels.forEach((panel) => {
      panel.setDisplaySize(2100, HEIGHT);
      panel.setAlpha(0.98);
      panel.setDepth(-52);
    });

    this.add.rectangle(0, 0, WORLD_WIDTH, 96, 0xffffff, 0.16).setOrigin(0).setDepth(-44);
    this.add.rectangle(0, HEIGHT - 104, WORLD_WIDTH, 104, 0x16344a, 0.18).setOrigin(0).setDepth(-3);

    const postcards = [
      { key: "tripIguazu", x: 660, y: 628, width: 320, height: 180 },
      { key: "tripWall", x: 1510, y: 122, width: 330, height: 186 },
      { key: "tripMachu", x: 2520, y: 628, width: 320, height: 180 },
      { key: "tripReef", x: 3520, y: 122, width: 340, height: 191 },
    ];

    this.flightPostcards = postcards.map((postcard) => {
      const image = this.add.image(postcard.x, postcard.y, postcard.key);
      image.setDisplaySize(postcard.width, postcard.height);
      image.setAlpha(0.09);
      image.setDepth(-34);
      return image;
    });

    for (let x = -160; x < WORLD_WIDTH + 280; x += 520) {
      const cloud = this.add.image(x, 105 + (x % 3) * 32, "cloud");
      cloud.setAlpha(0.74);
      cloud.setScale(0.95 + (x % 2) * 0.18);
      cloud.setScrollFactor(0.62);
      cloud.setDepth(-18);
      this.tweens.add({
        targets: cloud,
        x: x + 34,
        yoyo: true,
        repeat: -1,
        duration: 2600,
        ease: "Sine.easeInOut",
      });
    }
  }

  createFlightRoute() {
    this.flightRouteGlow = this.add.graphics();
    this.flightRouteGlow.setDepth(3);
    this.flightRouteGlow.lineStyle(16, 0xffd65a, 0.16);

    this.flightRoute = this.add.graphics();
    this.flightRoute.setDepth(4);
    this.flightRoute.lineStyle(5, 0xffffff, 0.58);

    this.flightRouteDots = this.add.graphics();
    this.flightRouteDots.setDepth(5);

    for (let index = 0; index < this.level.items.length - 1; index += 1) {
      const from = this.level.items[index];
      const to = this.level.items[index + 1];
      this.flightRouteGlow.lineBetween(from.x, from.y, to.x, to.y);
      this.flightRoute.lineBetween(from.x, from.y, to.x, to.y);

      const distance = Phaser.Math.Distance.Between(from.x, from.y, to.x, to.y);
      const dots = Math.max(2, Math.floor(distance / 64));
      for (let dot = 1; dot < dots; dot += 1) {
        const t = dot / dots;
        const x = Phaser.Math.Linear(from.x, to.x, t);
        const y = Phaser.Math.Linear(from.y, to.y, t);
        const radius = dot % 3 === 0 ? 5 : 3.5;
        this.flightRouteDots.fillStyle(0xfff2a8, dot % 3 === 0 ? 0.84 : 0.52);
        this.flightRouteDots.fillCircle(x, y, radius);
      }
    }

    this.flightRouteSparkles = [];
    this.level.items.forEach((item, index) => {
      const pin = this.add.image(item.x, item.y, "countryPin");
      pin.setDepth(6);
      pin.setScale(0.82);
      pin.setAlpha(0.72);
      const sparkle = this.add.image(item.x, item.y - 48, "star").setScale(0.28).setDepth(7);
      sparkle.setAlpha(0.76);
      this.flightRouteSparkles.push(sparkle);
      this.tweens.add({
        targets: pin,
        scale: 0.95,
        alpha: 0.92,
        yoyo: true,
        repeat: -1,
        duration: 900 + index * 70,
        ease: "Sine.easeInOut",
      });
      this.tweens.add({
        targets: sparkle,
        scale: 0.34,
        alpha: 1,
        yoyo: true,
        repeat: -1,
        duration: 720 + index * 70,
        ease: "Sine.easeInOut",
      });
    });
  }

  createFlightBoosts() {
    this.boosts = this.physics.add.group({ allowGravity: false, immovable: true });
    [
      [980, 514],
      [1860, 210],
      [2700, 548],
      [3560, 290],
    ].forEach(([x, y], index) => {
      const boost = this.boosts.create(x, y, "boost");
      boost.setCircle(28);
      boost.setDepth(12);
      boost.setAlpha(0.72);
      this.tweens.add({
        targets: boost,
        scale: 1.18,
        alpha: 0.48,
        yoyo: true,
        repeat: -1,
        duration: 760 + index * 80,
        ease: "Sine.easeInOut",
      });
    });
  }

  createFlightGoal() {
    this.flightHangar = this.createHangar(3940, 486, { scale: 0.72, depth: 9 });
    this.flightFinishRing = this.add.image(3860, 376, "finishRing");
    this.flightFinishRing.setDepth(8);
    this.flightFinishRing.setScale(0.96);
    this.tweens.add({
      targets: this.flightFinishRing,
      angle: 360,
      repeat: -1,
      duration: 3200,
      ease: "Linear",
    });

    this.goalZone = this.physics.add.staticImage(3940, 396, "finishRing").setScale(1.6).setAlpha(0.01);
    this.goalZone.body.setSize(250, 210);
  }

  createFlightPlayer() {
    this.player = this.physics.add.image(132, 360, "spark");
    this.player.setAlpha(0.01);
    this.player.setCollideWorldBounds(true);
    this.player.setMaxVelocity(560, 360);
    this.player.setDrag(420, 360);
    this.player.body.setAllowGravity(false);
    this.player.body.setCircle(30);
    this.player.setDepth(30);
    this.motionState = "flight";
    this.lastDirection = 1;
    this.boostUntil = 0;

    this.flightPlaneGroup = this.add.container(this.player.x, this.player.y).setDepth(32);
    this.flightTrail = this.add.particles(this.player.x - 128, this.player.y + 34, "spark", {
      lifespan: 650,
      speedX: { min: -130, max: -60 },
      speedY: { min: -18, max: 28 },
      scale: { start: 0.46, end: 0 },
      alpha: { start: 0.58, end: 0 },
      quantity: 3,
      frequency: 42,
      emitting: true,
    });
    this.flightTrail.setDepth(27);

    const aura = this.add.ellipse(0, 34, 250, 70, 0xffffff, 0.24);
    const body = this.add.image(0, 0, "dinoPlanePilot").setScale(0.86);
    body.setFlipX(true);
    const propeller = this.add.image(104, 26, "propeller").setScale(0.88);
    const propellerGlow = this.add.image(104, 26, "propeller").setScale(1.22).setAlpha(0.28);
    const sparkle = this.add.image(-92, -56, "star").setScale(0.34).setAlpha(0.88);
    const wingFlash = this.add.ellipse(-28, 52, 92, 24, 0xffffff, 0.2);
    this.flightPlaneGroup.add([aura, body, propellerGlow, propeller, wingFlash, sparkle]);
    this.flightPlaneAura = aura;
    this.flightPlaneBody = body;
    this.flightPropellerGlow = propellerGlow;
    this.flightPropeller = propeller;
    this.flightSparkle = sparkle;
    this.flightWingFlash = wingFlash;

    this.sparkBurst = this.add.particles(0, 0, "spark", {
      lifespan: 620,
      speed: { min: 90, max: 240 },
      scale: { start: 0.72, end: 0 },
      alpha: { start: 0.88, end: 0 },
      quantity: 14,
      frequency: -1,
      emitting: false,
    });
    this.sparkBurst.setDepth(40);
  }

  createTextures() {
    const g = this.add.graphics();

    g.clear();
    g.fillStyle(0xffd65a, 1);
    this.drawStar(g, 28, 28, 24, 11, 5);
    g.fillStyle(0xffffff, 0.95);
    this.drawStar(g, 21, 17, 6, 3, 5);
    g.generateTexture("star", 56, 56);

    g.clear();
    g.fillStyle(0xffd65a, 1);
    g.fillRoundedRect(0, 0, 68, 68, 12);
    g.fillStyle(0xffa64f, 0.78);
    g.fillRoundedRect(0, 52, 68, 16, 10);
    g.fillStyle(0xffffff, 0.9);
    this.drawStar(g, 34, 30, 19, 8, 5);
    g.lineStyle(4, 0x7e5a24, 0.18);
    g.strokeRoundedRect(2, 2, 64, 64, 12);
    g.generateTexture("magicBlock", 68, 68);

    g.clear();
    g.fillStyle(0xffffff, 1);
    g.fillCircle(12, 12, 12);
    g.fillStyle(0xffd65a, 0.85);
    g.fillCircle(12, 12, 5);
    g.generateTexture("spark", 24, 24);

    g.clear();
    g.fillStyle(0x46c96b, 1);
    g.fillRoundedRect(28, 4, 30, 54, 15);
    g.fillStyle(0x2b9d56, 0.5);
    g.fillRoundedRect(40, 6, 10, 48, 5);
    g.fillStyle(0xffe7a6, 1);
    g.fillEllipse(52, 62, 76, 30);
    g.fillStyle(0xfff5cf, 1);
    g.fillCircle(27, 60, 7);
    g.fillCircle(44, 70, 7);
    g.fillCircle(62, 68, 6);
    g.lineStyle(5, 0x1f3c47, 0.14);
    g.strokeRoundedRect(28, 4, 30, 54, 15);
    g.strokeEllipse(52, 62, 76, 30);
    g.generateTexture("runFoot", 104, 90);

    g.clear();
    g.fillStyle(0x4d80d8, 0.95);
    g.fillEllipse(35, 35, 14, 58);
    g.fillEllipse(35, 35, 58, 14);
    g.fillStyle(0xfff7d9, 1);
    g.fillCircle(35, 35, 9);
    g.lineStyle(3, 0x1f3c47, 0.16);
    g.strokeCircle(35, 35, 11);
    g.generateTexture("propeller", 70, 70);

    g.clear();
    g.fillStyle(0x58b7f0, 1);
    g.fillTriangle(52, 55, 115, 18, 196, 58);
    g.fillStyle(0x2d8b65, 0.95);
    g.fillTriangle(68, 72, 132, 110, 198, 66);
    g.fillStyle(0xfff7d9, 1);
    g.fillRoundedRect(26, 40, 168, 42, 22);
    g.fillEllipse(190, 61, 54, 42);
    g.fillStyle(0xffa45d, 1);
    g.fillTriangle(28, 54, 0, 34, 0, 82);
    g.fillStyle(0x58b7f0, 1);
    g.fillTriangle(58, 42, 21, 14, 22, 49);
    g.fillStyle(0x2d8b65, 1);
    g.fillTriangle(60, 78, 20, 106, 24, 68);
    g.fillStyle(0xa7e8ff, 1);
    g.fillRoundedRect(130, 43, 42, 25, 12);
    g.fillStyle(0xffffff, 0.68);
    g.fillRoundedRect(138, 46, 16, 8, 4);
    g.fillStyle(0x384f5a, 0.22);
    g.fillCircle(72, 90, 11);
    g.fillCircle(160, 91, 11);
    g.fillStyle(0xffffff, 0.95);
    g.fillCircle(72, 88, 6);
    g.fillCircle(160, 89, 6);
    g.lineStyle(5, 0x1f3c47, 0.18);
    g.strokeRoundedRect(26, 40, 168, 42, 22);
    g.lineStyle(4, 0xffffff, 0.45);
    g.lineBetween(72, 51, 118, 36);
    g.generateTexture("plane", 230, 124);

    g.clear();
    g.fillStyle(0x68d9f6, 1);
    g.fillRoundedRect(0, 0, 1800, 720, 0);
    g.fillStyle(0xb3efff, 0.34);
    g.fillEllipse(900, 360, 1680, 620);
    g.fillStyle(0x67c96b, 0.94);
    g.fillEllipse(250, 310, 340, 190);
    g.fillEllipse(420, 410, 245, 250);
    g.fillEllipse(590, 260, 220, 135);
    g.fillEllipse(860, 300, 290, 170);
    g.fillEllipse(1040, 360, 420, 225);
    g.fillEllipse(1220, 462, 300, 225);
    g.fillEllipse(1450, 432, 260, 160);
    g.fillStyle(0x40b76a, 0.78);
    g.fillEllipse(300, 330, 210, 110);
    g.fillEllipse(1010, 330, 270, 120);
    g.fillEllipse(1320, 450, 150, 95);
    g.fillStyle(0xffe9a8, 0.48);
    g.fillEllipse(1090, 420, 170, 80);
    g.fillEllipse(700, 275, 120, 52);
    g.lineStyle(6, 0xffffff, 0.2);
    g.strokeEllipse(900, 360, 1620, 580);
    g.generateTexture("worldMapPanorama", 1800, 720);

    g.clear();
    g.fillStyle(0xfff7d9, 1);
    g.fillRoundedRect(36, 42, 260, 74, 34);
    g.fillEllipse(298, 78, 76, 58);
    g.fillStyle(0xff9b57, 1);
    g.fillTriangle(42, 61, 0, 38, 0, 116);
    g.fillStyle(0x58b7f0, 1);
    g.fillTriangle(104, 42, 42, 4, 50, 58);
    g.fillStyle(0x2d8b65, 1);
    g.fillTriangle(108, 116, 44, 162, 52, 98);
    g.fillStyle(0xa7e8ff, 1);
    g.fillRoundedRect(176, 51, 64, 42, 18);
    g.fillStyle(0xffffff, 0.74);
    g.fillRoundedRect(188, 56, 22, 11, 6);
    g.fillStyle(0x384f5a, 0.2);
    g.fillCircle(104, 132, 14);
    g.fillCircle(244, 132, 14);
    g.fillStyle(0xffffff, 0.95);
    g.fillCircle(104, 130, 7);
    g.fillCircle(244, 130, 7);
    g.lineStyle(6, 0x1f3c47, 0.18);
    g.strokeRoundedRect(36, 42, 260, 74, 34);
    g.lineStyle(5, 0xffffff, 0.42);
    g.lineBetween(106, 62, 165, 42);
    g.generateTexture("flightPlaneBody", 360, 174);

    g.clear();
    g.fillStyle(0xffffff, 0.6);
    g.fillCircle(44, 44, 42);
    g.lineStyle(5, 0xffd65a, 0.92);
    g.strokeCircle(44, 44, 36);
    g.fillStyle(0xffd65a, 1);
    g.fillCircle(44, 44, 9);
    g.generateTexture("countryPin", 88, 88);

    g.clear();
    g.lineStyle(7, 0xffffff, 0.85);
    g.strokeCircle(62, 62, 54);
    g.lineStyle(5, 0xffd65a, 0.9);
    g.strokeCircle(62, 62, 42);
    this.drawStar(g, 62, 62, 18, 8, 5);
    g.generateTexture("finishRing", 124, 124);

    g.clear();
    g.fillStyle(0x72d8ff, 0.42);
    g.fillCircle(36, 36, 28);
    g.lineStyle(5, 0xffffff, 0.78);
    g.strokeCircle(36, 36, 26);
    g.generateTexture("boost", 72, 72);

    g.clear();
    g.fillStyle(0x6ed370, 1);
    g.fillRoundedRect(0, 0, 260, 40, 18);
    g.fillStyle(0x45a65c, 1);
    g.fillRect(0, 28, 260, 12);
    g.generateTexture("platform", 260, 40);

    g.clear();
    g.fillStyle(0xffffff, 0.9);
    g.fillEllipse(48, 34, 76, 38);
    g.fillEllipse(86, 30, 82, 46);
    g.fillEllipse(126, 38, 88, 40);
    g.generateTexture("cloud", 170, 76);

    g.clear();
    g.fillStyle(0x4aa75c, 1);
    g.fillRoundedRect(22, 36, 16, 46, 8);
    g.fillStyle(0x63ce6f, 1);
    g.fillCircle(30, 30, 30);
    g.fillStyle(0x9be66b, 0.9);
    g.fillCircle(18, 20, 13);
    g.fillStyle(0x2c8e52, 0.42);
    g.fillCircle(43, 39, 14);
    g.generateTexture("tree", 70, 92);

    g.clear();
    g.fillStyle(0x4fc36a, 1);
    g.fillEllipse(42, 34, 82, 42);
    g.fillStyle(0x94e56f, 0.9);
    g.fillEllipse(26, 26, 34, 28);
    g.fillStyle(0x2f9c58, 0.35);
    g.fillEllipse(58, 38, 32, 22);
    g.generateTexture("bush", 84, 58);

    g.clear();
    g.fillStyle(0xffd65a, 1);
    this.drawStar(g, 18, 18, 16, 7, 5);
    g.fillStyle(0x4fc36a, 1);
    g.fillRoundedRect(16, 30, 5, 26, 3);
    g.fillEllipse(10, 42, 18, 8);
    g.fillEllipse(28, 42, 18, 8);
    g.generateTexture("flower", 40, 62);

    g.destroy();
  }

  applySmoothTextureFilters() {
    const filter = Phaser.Textures?.FilterMode?.LINEAR ?? Phaser.Textures?.LINEAR ?? 0;
    const textureKeys = [
      "dinocho",
      ...CHARACTER_ASSETS.map((asset) => asset.key),
      ...DINO_POSE_ASSETS.map((asset) => asset.key),
      ...FLAG_ITEMS.map((item) => item.key),
      ...WORLD_TRIP_ASSETS.map((asset) => asset.key),
      "plane",
      "flightPlaneBody",
      "worldMapPanorama",
      "countryPin",
      "finishRing",
      "boost",
      "platform",
      "cloud",
      "tree",
      "bush",
      "flower",
      "spark",
      "runFoot",
    ];

    textureKeys.forEach((key) => {
      if (this.textures.exists(key)) {
        this.textures.get(key).setFilter(filter);
      }
    });
  }

  drawStar(graphics, x, y, outer, inner, points) {
    const path = [];
    const step = Math.PI / points;
    for (let i = 0; i < points * 2; i += 1) {
      const radius = i % 2 === 0 ? outer : inner;
      const angle = -Math.PI / 2 + i * step;
      path.push(new Phaser.Math.Vector2(x + Math.cos(angle) * radius, y + Math.sin(angle) * radius));
    }
    graphics.fillPoints(path, true);
  }

  createBackground() {
    this.add.rectangle(0, 0, WORLD_WIDTH, HEIGHT, 0x9ee8ff).setOrigin(0).setScrollFactor(0.15).setDepth(-40);
    this.add.rectangle(0, 450, WORLD_WIDTH, 270, 0xcaf3bb).setOrigin(0).setScrollFactor(0.35).setDepth(-35);

    this.createAiScenery();
    this.createSun();
    this.createClouds();
    // AI scenery replaces the earlier placeholder mountains/landmarks.
    this.createStartAirport();

    for (let x = -120; x < WORLD_WIDTH + 220; x += 420) {
      const hill = this.add.ellipse(x, 660, 620, 210, 0x58c965, 0.92);
      hill.setScrollFactor(0.6);
      hill.setDepth(-8);
    }
    this.createForegroundDecor();
  }

  createAiScenery() {
    const scenes = [
      { key: "sceneAi01", x: 220, y: 336, width: 700, height: 394, alpha: 0.82 },
      { key: "sceneAi02", x: 640, y: 270, width: 700, height: 394, alpha: 0.72 },
      { key: "sceneAi03", x: 1060, y: 328, width: 740, height: 416, alpha: 0.84 },
      { key: "sceneAi04", x: 1480, y: 334, width: 720, height: 405, alpha: 0.82 },
      { key: "sceneAi05", x: 1900, y: 316, width: 730, height: 411, alpha: 0.82 },
      { key: "sceneAi06", x: 2320, y: 330, width: 730, height: 411, alpha: 0.83 },
      { key: "sceneAi07", x: 2740, y: 334, width: 730, height: 411, alpha: 0.84 },
      { key: "sceneAi08", x: 3160, y: 324, width: 735, height: 414, alpha: 0.84 },
      { key: "sceneAi09", x: 3580, y: 334, width: 720, height: 405, alpha: 0.82 },
      { key: "sceneAi10", x: 3990, y: 334, width: 720, height: 405, alpha: 0.82 },
    ];

    this.aiScenePanels = scenes.map((scene) => {
      const image = this.add.image(scene.x, scene.y, scene.key);
      image.setDisplaySize(scene.width, scene.height);
      image.setAlpha(0.98);
      image.setScrollFactor(0.98);
      image.setDepth(-31);

      return image;
    });
  }

  createSun() {
    const sun = this.add.circle(1080, 120, 52, 0xffd65a, 0.9);
    sun.setScrollFactor(0.08).setDepth(-20);
    this.tweens.add({
      targets: sun,
      scale: 1.08,
      yoyo: true,
      repeat: -1,
      duration: 1600,
      ease: "Sine.easeInOut",
    });
  }

  createClouds() {
    const clouds = [
      [230, 120, 0.45],
      [680, 92, 0.38],
      [1280, 150, 0.5],
      [1980, 86, 0.42],
      [2700, 128, 0.48],
      [3520, 92, 0.42],
    ];

    clouds.forEach(([x, y, factor], index) => {
      const cloud = this.add.image(x, y, "cloud").setScrollFactor(factor).setDepth(-16);
      cloud.setAlpha(0.78);
      this.tweens.add({
        targets: cloud,
        x: x + 24,
        yoyo: true,
        repeat: -1,
        duration: 2600 + index * 340,
        ease: "Sine.easeInOut",
      });
    });
  }

  createDistantScenery() {
    const g = this.add.graphics();
    g.setScrollFactor(0.26).setDepth(-28);

    for (let x = -220; x < WORLD_WIDTH + 700; x += 720) {
      g.fillStyle(0x8bc7df, 0.52);
      g.fillTriangle(x, 500, x + 260, 220, x + 560, 500);
      g.fillStyle(0xffffff, 0.72);
      g.fillTriangle(x + 200, 285, x + 260, 220, x + 328, 286);

      g.fillStyle(0x79d0a0, 0.42);
      g.fillTriangle(x + 390, 505, x + 650, 250, x + 900, 505);
      g.fillStyle(0xffffff, 0.45);
      g.fillTriangle(x + 590, 308, x + 650, 250, x + 720, 308);
    }

    const river = this.add.graphics();
    river.setScrollFactor(0.5).setDepth(-6);
    river.fillStyle(0x6ed8ef, 0.32);
    for (let x = -200; x < WORLD_WIDTH + 300; x += 560) {
      river.fillEllipse(x + 220, 600, 420, 70);
    }
  }

  createForegroundDecor() {
    const flowerXs = [240, 740, 1180, 1600, 2050, 2480, 2920, 3380, 3820];
    flowerXs.forEach((x, index) => {
      const flower = this.add.image(x, 604 + (index % 2) * 10, "flower");
      flower.setDepth(5).setScale(0.72 + (index % 3) * 0.08);
      this.tweens.add({
        targets: flower,
        angle: index % 2 === 0 ? 4 : -4,
        yoyo: true,
        repeat: -1,
        duration: 900 + index * 90,
        ease: "Sine.easeInOut",
      });
    });

    [420, 1280, 1830, 2320, 3140, 3720].forEach((x, index) => {
      this.add.image(x, 594, "bush").setDepth(4).setScale(0.9 + (index % 2) * 0.18);
    });

    [980, 1510, 2660, 3300].forEach((x, index) => {
      this.add.image(x, 548, "tree").setDepth(3).setScale(1 + (index % 2) * 0.16);
    });
  }

  createStartAirport() {
    const g = this.add.graphics();
    g.setDepth(1);
    g.fillStyle(0x7bd2d5, 0.45);
    g.fillRoundedRect(66, 510, 260, 86, 24);
    g.fillStyle(0xffffff, 0.82);
    g.fillRoundedRect(92, 532, 64, 34, 10);
    g.fillRoundedRect(170, 532, 64, 34, 10);
    g.fillStyle(0x2d8b65, 0.9);
    g.fillRoundedRect(78, 585, 236, 16, 8);

    g.fillStyle(0xffd65a, 0.95);
    g.fillRoundedRect(360, 505, 150, 70, 18);
    g.fillStyle(0x1f3c47, 0.16);
    g.fillRoundedRect(372, 518, 126, 12, 6);
    g.fillRoundedRect(372, 540, 92, 12, 6);

    g.lineStyle(7, 0xffffff, 0.72);
    for (let x = 40; x < 520; x += 92) {
      g.lineBetween(x, 616, x + 44, 616);
    }

    const sockPole = this.add.rectangle(545, 504, 8, 132, 0x55767a).setDepth(1);
    const sock = this.add.triangle(575, 452, 0, 0, 108, 28, 0, 56, 0xff8f5a).setDepth(1);
    const sockStripe = this.add.triangle(560, 452, 0, 0, 48, 16, 0, 34, 0xffffff).setDepth(2);
    this.tweens.add({
      targets: [sock, sockStripe],
      scaleX: 1.08,
      x: "+=10",
      yoyo: true,
      repeat: -1,
      duration: 650,
      ease: "Sine.easeInOut",
    });
    sockPole.setScrollFactor(1);
  }

  createLandmark(x, kind) {
    const g = this.add.graphics();
    g.setScrollFactor(0.42).setDepth(-12);

    if (kind === "catarata") {
      g.fillStyle(0x57a6bd, 0.55);
      g.fillRoundedRect(x, 252, 150, 230, 18);
      g.fillStyle(0xffffff, 0.6);
      g.fillRoundedRect(x + 48, 260, 42, 220, 18);
      g.fillStyle(0x6fc46b, 0.8);
      g.fillEllipse(x + 74, 482, 260, 72);
    }

    if (kind === "canon") {
      g.fillStyle(0xd99359, 0.75);
      g.fillTriangle(x, 500, x + 220, 500, x + 130, 270);
      g.fillStyle(0xf0b36d, 0.7);
      g.fillTriangle(x + 170, 500, x + 400, 500, x + 250, 310);
    }

    if (kind === "muralla") {
      g.fillStyle(0x7f9a78, 0.72);
      for (let i = 0; i < 5; i += 1) {
        g.fillRoundedRect(x + i * 100, 384 - i * 18, 120, 34, 10);
      }
      g.fillStyle(0x698467, 0.74);
      g.fillRoundedRect(x + 110, 312, 54, 84, 8);
      g.fillRoundedRect(x + 360, 262, 62, 112, 8);
    }

    if (kind === "montana") {
      g.fillStyle(0x7fb6d9, 0.66);
      g.fillTriangle(x, 500, x + 260, 168, x + 540, 500);
      g.fillStyle(0xffffff, 0.82);
      g.fillTriangle(x + 190, 255, x + 260, 168, x + 336, 255);
    }

    if (kind === "templo") {
      g.fillStyle(0xd7ad62, 0.76);
      g.fillTriangle(x, 496, x + 210, 278, x + 420, 496);
      g.fillStyle(0xb98449, 0.65);
      g.fillRect(x + 80, 445, 260, 50);
    }
  }

  createPlatforms() {
    this.platforms = this.physics.add.staticGroup();
    this.movingPlatforms = this.physics.add.group({ allowGravity: false, immovable: true });

    this.addPlatform(0, FLOOR_Y, WORLD_WIDTH, 120, 0x60c96b, true);
    this.addPlatform(500, 500, 280, 38, 0x61c96b, false);
    this.addPlatform(900, 410, 250, 38, 0x61c96b, false);
    this.addPlatform(1320, 520, 300, 38, 0x61c96b, false);
    this.addPlatform(1720, 430, 260, 38, 0x61c96b, false);
    this.addPlatform(2140, 530, 310, 38, 0x61c96b, false);
    this.addPlatform(2560, 430, 260, 38, 0x61c96b, false);
    this.addPlatform(3020, 515, 300, 38, 0x61c96b, false);
    this.addPlatform(3460, 420, 290, 38, 0x61c96b, false);
    this.addMagicBlock(620, 440);
    this.addMagicBlock(695, 440);
    this.addMagicBlock(1880, 355);
    this.addMagicBlock(1955, 355);
    this.addMagicBlock(3340, 345);

    const movingA = this.add.image(1160, 560, "platform").setDisplaySize(230, 34);
    this.physics.add.existing(movingA);
    movingA.body.setAllowGravity(false).setImmovable(true).setVelocityX(80);
    movingA.body.setSize(230, 34);
    movingA.minX = 1040;
    movingA.maxX = 1340;
    this.movingPlatforms.add(movingA);

    const movingB = this.add.image(2740, 555, "platform").setDisplaySize(230, 34);
    this.physics.add.existing(movingB);
    movingB.body.setAllowGravity(false).setImmovable(true).setVelocityY(-60);
    movingB.body.setSize(230, 34);
    movingB.minY = 455;
    movingB.maxY = 570;
    this.movingPlatforms.add(movingB);
  }

  addPlatform(x, y, width, height, color = 0x61c96b, solid = true) {
    const platform = this.add.rectangle(x + width / 2, y + height / 2, width, height, color);
    platform.setStrokeStyle(0, color);
    if (solid) {
      this.physics.add.existing(platform, true);
      this.platforms.add(platform);
    }

    const top = this.add.rectangle(x + width / 2, y + 4, width, 8, 0xa7ed7a, 0.86);
    top.setDepth(2);
    return platform;
  }

  addMagicBlock(x, y) {
    const block = this.add.image(x, y, "magicBlock").setDepth(4);
    block.setAlpha(0.88);
    return block;
  }

  createCollectibles() {
    this.collectibles = this.physics.add.group({ allowGravity: false, immovable: true });
    this.collectibleDecor = [];

    this.level.items.forEach((item, index) => {
      const collectible = this.collectibles.create(item.x, item.y, item.key);
      collectible.setData("index", index + 1);
      collectible.setData("item", item);
      collectible.setData("label", item.label);
      collectible.baseY = item.y;
      collectible.setDepth(14);
      this.styleCollectible(collectible, item);

      const decor = this.createCollectibleDecor(collectible, item);
      collectible.setData("decor", decor);
      this.collectibleDecor.push(...decor);

      this.tweens.add({
        targets: [collectible, ...decor],
        y: "-=12",
        yoyo: true,
        repeat: -1,
        duration: 850 + index * 90,
        ease: "Sine.easeInOut",
      });
    });
  }

  styleCollectible(collectible, item) {
    if (item.kind === "flag") {
      this.fitImageToHeight(collectible, 58);
      collectible.body.setSize(collectible.width, collectible.height, true);
      return;
    }

    if (item.kind === "friend") {
      this.fitImageToHeight(collectible, 74);
      collectible.body.setCircle(Math.min(collectible.width, collectible.height) * 0.32);
      return;
    }

    collectible.setCircle(22);
  }

  createCollectibleDecor(collectible, item) {
    if (item.kind === "star") return [];

    const cardWidth = Math.max(128, collectible.displayWidth + 24);
    const cardHeight = collectible.displayHeight + 40;
    const shadow = this.add.rectangle(collectible.x + 7, collectible.y + 14, cardWidth + 8, cardHeight + 8, 0x143247, 0.16);
    shadow.setDepth(collectible.depth - 3);

    const card = this.add.rectangle(collectible.x, collectible.y + 8, cardWidth, cardHeight, 0xffffff, 0.78);
    card.setStrokeStyle(3, item.kind === "flag" ? 0xffd65a : 0x72d8ff, 0.82);
    card.setDepth(collectible.depth - 1);

    const gloss = this.add.rectangle(collectible.x - cardWidth * 0.16, collectible.y - collectible.displayHeight * 0.18, cardWidth * 0.46, 8, 0xffffff, 0.34);
    gloss.setAngle(-10);
    gloss.setDepth(collectible.depth);

    const label = this.add.text(collectible.x, collectible.y + collectible.displayHeight / 2 + 21, item.label, {
      fontFamily: "Trebuchet MS, Arial",
      fontSize: item.label.length > 10 ? "14px" : "16px",
      color: "#1f3c47",
      fontStyle: "bold",
      backgroundColor: "rgba(255,247,217,0.84)",
      padding: { left: 8, right: 8, top: 3, bottom: 4 },
    }).setOrigin(0.5).setDepth(collectible.depth + 1);

    return [shadow, card, gloss, label];
  }

  fitImageToHeight(image, displayHeight) {
    const ratio = image.width > 0 && image.height > 0 ? image.width / image.height : 1;
    image.setDisplaySize(displayHeight * ratio, displayHeight);
  }

  createCharacters() {
    const levelPhrases = [
      ["Mira", "Pregunta", "Saluda", "Respeta", "Hola mundo"],
      ["Hola", "Juego amable", "Te acompaño", "Buen viaje", "Vamos juntos"],
      ["1 2 3", "Respira", "Salta", "Sigue", "Despega"],
    ];
    const phrases = levelPhrases[this.currentLevelIndex] || levelPhrases[0];

    CHARACTER_STOPS.forEach((stop, index) => {
      const friend = this.add.image(stop.x, FLOOR_Y, stop.key);
      this.fitImageToHeight(friend, stop.height);
      friend.setY(FLOOR_Y - friend.displayHeight / 2 + 4);
      friend.setDepth(6);

      const shadow = this.add.ellipse(stop.x, FLOOR_Y + 3, friend.displayWidth * 0.56, 20, 0x1f3c47, 0.12);
      shadow.setDepth(5);

      const bubbleY = friend.y - friend.displayHeight / 2 - 28;
      const bubble = this.add.rectangle(stop.x, bubbleY, 116, 34, 0xffffff, 0.78);
      bubble.setStrokeStyle(2, 0xffd65a, 0.76).setDepth(12);
      const text = this.add.text(stop.x, bubbleY, phrases[index], {
        fontFamily: "Trebuchet MS, Arial",
        fontSize: phrases[index].length > 10 ? "13px" : "15px",
        color: "#1f3c47",
        fontStyle: "bold",
      }).setOrigin(0.5).setDepth(13);

      this.tweens.add({
        targets: [friend, bubble, text],
        y: "-=7",
        yoyo: true,
        repeat: -1,
        duration: 1200 + index * 180,
        ease: "Sine.easeInOut",
      });
    });
  }

  createTravelBoosts() {
    this.boosts = this.physics.add.group({ allowGravity: false, immovable: true });
    [
      [720, 545],
      [1540, 470],
      [2380, 555],
      [3240, 465],
    ].forEach(([x, y]) => {
      const boost = this.boosts.create(x, y, "boost");
      boost.setCircle(28);
      this.tweens.add({
        targets: boost,
        scale: 1.12,
        alpha: 0.66,
        yoyo: true,
        repeat: -1,
        duration: 720,
        ease: "Sine.easeInOut",
      });
    });
  }

  createGoal() {
    this.takeoffHangar = this.createHangar(3860, FLOOR_Y - 4, { scale: 0.9, depth: 7 });
    this.goalZone = this.physics.add.staticImage(3860, FLOOR_Y - 86, "spark").setScale(7.2).setAlpha(0.01);
    this.goalZone.body.setSize(520, 260);
  }

  createHangar(x, groundY, options = {}) {
    const scale = options.scale ?? 1;
    const depth = options.depth ?? 7;
    const group = this.add.container(x, groundY).setDepth(depth).setScale(scale);

    const shadow = this.add.ellipse(0, 16, 340, 30, 0x143247, 0.15);
    const runway = this.add.rectangle(0, 8, 370, 16, 0x61c96b, 0.72);
    const wall = this.add.rectangle(0, -54, 300, 122, 0xdbe8e8, 0.9);
    wall.setStrokeStyle(2, 0x356f86, 0.18);

    const roof = this.add.graphics();
    const outerRoof = [];
    const innerRoof = [];
    for (let i = 0; i <= 28; i += 1) {
      const t = i / 28;
      const x = -172 + t * 344;
      const y = -82 - Math.sin(t * Math.PI) * 104;
      outerRoof.push(new Phaser.Math.Vector2(x, y));
    }
    for (let i = 28; i >= 0; i -= 1) {
      const t = i / 28;
      const x = -154 + t * 308;
      const y = -54 - Math.sin(t * Math.PI) * 72;
      innerRoof.push(new Phaser.Math.Vector2(x, y));
    }
    roof.fillStyle(0xc8dde5, 0.96);
    roof.fillPoints([...outerRoof, ...innerRoof], true);
    roof.lineStyle(5, 0x2f6f8e, 0.82);
    for (let i = 0; i < outerRoof.length - 1; i += 1) {
      roof.lineBetween(outerRoof[i].x, outerRoof[i].y, outerRoof[i + 1].x, outerRoof[i + 1].y);
    }
    roof.lineStyle(2, 0xffffff, 0.28);
    for (let i = 4; i < outerRoof.length - 5; i += 1) {
      if (i % 2 !== 0) continue;
      const t = i / 28;
      const x = -122 + t * 244;
      const y = -72 - Math.sin(t * Math.PI) * 70;
      roof.fillCircle(x, y, 1.6);
    }
    roof.lineStyle(1, 0x2f6f8e, 0.12);
    [-108, -72, -36, 0, 36, 72, 108].forEach((ribX) => {
      roof.lineBetween(ribX, -70 - (1 - Math.abs(ribX) / 130) * 38, ribX * 0.86, -56);
    });

    const roofLip = this.add.rectangle(0, -56, 308, 10, 0x2f6f8e, 0.28);
    const sideLeft = this.add.rectangle(-126, -46, 36, 96, 0x82c9d6, 0.7);
    const sideRight = this.add.rectangle(126, -46, 36, 96, 0x82c9d6, 0.7);
    const sideWindowLeft = this.add.rectangle(-126, -82, 24, 8, 0x24566b, 0.42);
    const sideWindowRight = this.add.rectangle(126, -82, 24, 8, 0x24566b, 0.42);
    const doorBack = this.add.rectangle(0, -44, 154, 96, 0x203d47, 0.7);
    const doorGlow = this.add.ellipse(0, -44, 120, 76, 0xffffff, 0.1);
    const doorLeft = this.add.rectangle(-77, -44, 74, 96, 0x69d0df, 0.76);
    const doorRight = this.add.rectangle(77, -44, 74, 96, 0x69d0df, 0.76);
    const leftStripe = this.add.rectangle(-77, -44, 8, 90, 0xffffff, 0.18);
    const rightStripe = this.add.rectangle(77, -44, 8, 90, 0xffffff, 0.18);

    group.add([
      shadow,
      runway,
      wall,
      roof,
      roofLip,
      sideLeft,
      sideRight,
      sideWindowLeft,
      sideWindowRight,
      doorBack,
      doorGlow,
      doorLeft,
      doorRight,
      leftStripe,
      rightStripe,
    ]);

    return {
      group,
      doorLeft,
      doorRight,
      leftStripe,
      rightStripe,
      doorGlow,
      openLeftX: -77,
      openRightX: 77,
      closedLeftX: -35,
      closedRightX: 35,
      doorOffsetY: -44,
    };
  }

  animateHangarDoors(hangar, open, duration = 360, onComplete = undefined) {
    if (!hangar) {
      onComplete?.();
      return;
    }

    const targets = [
      { node: hangar.doorLeft, x: open ? hangar.openLeftX : hangar.closedLeftX },
      { node: hangar.leftStripe, x: open ? hangar.openLeftX : hangar.closedLeftX },
      { node: hangar.doorRight, x: open ? hangar.openRightX : hangar.closedRightX },
      { node: hangar.rightStripe, x: open ? hangar.openRightX : hangar.closedRightX },
    ];

    let completed = 0;
    targets.forEach(({ node, x }) => {
      this.tweens.add({
        targets: node,
        x,
        duration,
        ease: "Sine.easeInOut",
        onComplete: () => {
          completed += 1;
          if (completed === targets.length) onComplete?.();
        },
      });
    });

    this.tweens.add({
      targets: hangar.doorGlow,
      alpha: open ? 0.22 : 0.08,
      duration,
      ease: "Sine.easeInOut",
    });
  }

  getHangarDoorWorldY(hangar) {
    return hangar.group.y + (hangar.doorOffsetY ?? -44) * hangar.group.scaleY;
  }

  createPilotPlaneVisual(x, y, scale = 0.9, depth = 24) {
    const plane = this.add.container(x, y).setDepth(depth).setScale(scale);
    const aura = this.add.ellipse(0, 34, 250, 70, 0xffffff, 0.22);
    const body = this.add.image(0, 0, "dinoPlanePilot").setFlipX(true);
    const propellerGlow = this.add.image(104, 26, "propeller").setScale(1.22).setAlpha(0.3);
    const propeller = this.add.image(104, 26, "propeller").setScale(0.88);
    const sparkle = this.add.image(-88, -52, "star").setScale(0.32).setAlpha(0.86);
    plane.add([aura, body, propellerGlow, propeller, sparkle]);
    plane.propeller = propeller;
    plane.propellerGlow = propellerGlow;
    plane.aura = aura;
    plane.sparkle = sparkle;

    this.tweens.add({
      targets: propeller,
      angle: 360,
      repeat: -1,
      duration: 64,
      ease: "Linear",
    });
    this.tweens.add({
      targets: propellerGlow,
      angle: -360,
      repeat: -1,
      duration: 92,
      ease: "Linear",
    });
    this.tweens.add({
      targets: sparkle,
      alpha: 0.48,
      scale: 0.42,
      yoyo: true,
      repeat: -1,
      duration: 520,
      ease: "Sine.easeInOut",
    });

    return plane;
  }

  createPlayer() {
    this.player = this.physics.add.image(130, 360, "dinoPoseIdle");
    this.player.setScale(DINO_POSE_SCALE);
    this.player.setCollideWorldBounds(true);
    this.player.setDragX(1450);
    this.player.setMaxVelocity(MAX_RUN_SPEED, 780);
    this.player.body.setGravityY(1280);
    this.player.body.setSize(DINO_POSE_BODY.width, DINO_POSE_BODY.height, true);
    this.player.setDepth(9);
    this.currentDinoPose = "dinoPoseIdle";
    this.motionState = "idle";
    this.lastDirection = 1;
    this.runPhase = 0;
    this.boostUntil = 0;
    this.celebrateUntil = 0;
    this.createRunRig();

    this.dust = this.add.particles(0, 0, "spark", {
      lifespan: 360,
      speed: { min: 28, max: 92 },
      scale: { start: 0.32, end: 0 },
      alpha: { start: 0.5, end: 0 },
      quantity: 1,
      frequency: 80,
      emitting: false,
    });
    this.dust.setDepth(8);

    this.sparkBurst = this.add.particles(0, 0, "spark", {
      lifespan: 520,
      speed: { min: 90, max: 220 },
      scale: { start: 0.75, end: 0 },
      alpha: { start: 0.9, end: 0 },
      quantity: 12,
      frequency: -1,
      emitting: false,
    });
    this.sparkBurst.setDepth(11);
  }

  setDinoPose(textureKey) {
    if (!this.player || this.currentDinoPose === textureKey) return;
    this.currentDinoPose = textureKey;
    this.player.setTexture(textureKey);
    this.player.body.setSize(DINO_POSE_BODY.width, DINO_POSE_BODY.height, true);
  }

  createRunRig() {
    this.runShadow = this.add.ellipse(this.player.x, this.player.y + 112, 116, 24, 0x1f3c47, 0.13);
    this.runShadow.setDepth(7);

    this.leftFoot = this.add.image(this.player.x - 20, this.player.y + 104, "runFoot");
    this.rightFoot = this.add.image(this.player.x + 20, this.player.y + 104, "runFoot");
    [this.leftFoot, this.rightFoot].forEach((foot) => {
      foot.setDepth(13);
      foot.setScale(0.72);
      foot.setVisible(false);
      foot.setAlpha(0);
    });

    this.runLines = this.add.graphics();
    this.runLines.setDepth(12);
  }

  createUi() {
    this.ui = {};
    this.ui.score = this.add.text(FIXED_CAMERA_OFFSET_X + 28, FIXED_CAMERA_OFFSET_Y + 24, "", {
      fontFamily: "Trebuchet MS, Arial",
      fontSize: "28px",
      color: "#1f3c47",
      backgroundColor: "rgba(255,247,217,0.82)",
      padding: { left: 16, right: 16, top: 8, bottom: 8 },
    }).setScrollFactor(0).setDepth(30);

    this.ui.tip = this.add.text(FIXED_CAMERA_OFFSET_X + 28, FIXED_CAMERA_OFFSET_Y + 82, "", {
      fontFamily: "Trebuchet MS, Arial",
      fontSize: "19px",
      color: "#24404b",
      backgroundColor: "rgba(255,255,255,0.72)",
      padding: { left: 14, right: 14, top: 8, bottom: 8 },
    }).setScrollFactor(0).setDepth(30);

    this.ui.level = this.add.text(FIXED_CAMERA_OFFSET_X + WIDTH - 28, FIXED_CAMERA_OFFSET_Y + 24, "", {
      fontFamily: "Trebuchet MS, Arial",
      fontSize: "18px",
      color: "#1f3c47",
      align: "right",
      backgroundColor: "rgba(255,255,255,0.76)",
      padding: { left: 14, right: 14, top: 8, bottom: 8 },
    }).setOrigin(1, 0).setScrollFactor(0).setDepth(30);
    this.updateScoreText();

    this.ui.bannerRestY = FIXED_CAMERA_OFFSET_Y + 145;
    this.ui.bannerExitY = FIXED_CAMERA_OFFSET_Y + 128;
    this.ui.banner = this.add.container(FIXED_CAMERA_OFFSET_X + WIDTH / 2, this.ui.bannerRestY).setScrollFactor(0).setDepth(40);
    const bannerBg = this.add.rectangle(0, 0, 620, 118, 0xffffff, 0.82).setStrokeStyle(0);
    const bannerTitle = this.add.text(0, -23, "", {
      fontFamily: "Trebuchet MS, Arial",
      fontSize: "34px",
      color: "#1d5d3a",
      fontStyle: "bold",
    }).setOrigin(0.5);
    const bannerSub = this.add.text(0, 22, "", {
      fontFamily: "Trebuchet MS, Arial",
      fontSize: "21px",
      color: "#2d5662",
      fontStyle: "bold",
    }).setOrigin(0.5);
    this.ui.banner.add([bannerBg, bannerTitle, bannerSub]);
    this.ui.bannerTitle = bannerTitle;
    this.ui.bannerSub = bannerSub;
    this.ui.banner.setAlpha(0);
  }

  updateScoreText() {
    if (!this.ui?.score) return;
    this.ui.score.setText(`${this.level.itemPlural} ${this.score}/${this.level.items.length}`);
    this.ui.tip.setText(this.level.title);
    this.ui.level.setText(`Nivel ${this.level.id}/${LEVELS.length}\n${this.level.shortTitle}`);
  }

  createInput() {
    this.cursors = this.input.keyboard.createCursorKeys();
    this.keys = this.input.keyboard.addKeys({
      left: Phaser.Input.Keyboard.KeyCodes.A,
      right: Phaser.Input.Keyboard.KeyCodes.D,
      jump: Phaser.Input.Keyboard.KeyCodes.W,
      one: Phaser.Input.Keyboard.KeyCodes.ONE,
      two: Phaser.Input.Keyboard.KeyCodes.TWO,
      three: Phaser.Input.Keyboard.KeyCodes.THREE,
      auto: Phaser.Input.Keyboard.KeyCodes.T,
      restart: Phaser.Input.Keyboard.KeyCodes.R,
    });

    this.breathSequence = [];
  }

  update(time, delta) {
    if (!this.player || this.finished) {
      this.animateMovingPlatforms();
      this.animateFlightLevel(time, delta);
      return;
    }

    if (this.isFlightLevel()) {
      this.handleFlightMovement(time, delta);
      this.handleBreathPower();
      this.animateFlightLevel(time, delta);
      this.updateCollectibleMagnet();
      this.updateDebugState();

      if (Phaser.Input.Keyboard.JustDown(this.keys.restart)) {
        this.scene.restart({ levelIndex: 0 });
      }

      if (Phaser.Input.Keyboard.JustDown(this.keys.auto)) {
        this.toggleAutoMode();
      }
      return;
    }

    this.animateMovingPlatforms();
    this.handleMovement();
    this.handleBreathPower();
    this.animateDinocho(time, delta);
    this.updateCollectibleMagnet();
    this.updateParticles();
    this.updateDebugState();

    if (this.player.y > HEIGHT + 140) {
      this.rescuePlayer();
    }

    if (Phaser.Input.Keyboard.JustDown(this.keys.restart)) {
      this.scene.restart({ levelIndex: 0 });
    }

    if (Phaser.Input.Keyboard.JustDown(this.keys.auto)) {
      this.toggleAutoMode();
    }
  }

  animateMovingPlatforms() {
    this.movingPlatforms.children.iterate((platform) => {
      if (!platform) return;

      if (platform.body.velocity.x > 0 && platform.x > platform.maxX) {
        platform.body.setVelocityX(-80);
      } else if (platform.body.velocity.x < 0 && platform.x < platform.minX) {
        platform.body.setVelocityX(80);
      }

      if (platform.body.velocity.y > 0 && platform.y > platform.maxY) {
        platform.body.setVelocityY(-60);
      } else if (platform.body.velocity.y < 0 && platform.y < platform.minY) {
        platform.body.setVelocityY(60);
      }
    });
  }

  isRecordingCameraMode() {
    return document.querySelector(".shell")?.classList.contains("is-recording") ||
      new URLSearchParams(window.location.search).has("hd-render");
  }

  getAutoSpeedScale() {
    if (this.isFlightLevel()) {
      return this.isRecordingCameraMode() ? 0.92 : 1.14;
    }

    return this.isRecordingCameraMode() ? 0.56 : 0.86;
  }

  scaleAutoSpeed(value, minimum = 0) {
    return Math.max(minimum, Math.round(value * this.getAutoSpeedScale()));
  }

  handleMovement() {
    const onGround = this.player.body.blocked.down || this.player.body.touching.down;
    let left = this.cursors.left.isDown || this.keys.left.isDown;
    let right = this.cursors.right.isDown || this.keys.right.isDown;
    let jump = Phaser.Input.Keyboard.JustDown(this.cursors.up) ||
      Phaser.Input.Keyboard.JustDown(this.cursors.space) ||
      Phaser.Input.Keyboard.JustDown(this.keys.jump);

    if (this.autoMode) {
      this.player.setMaxVelocity(this.scaleAutoSpeed(AUTO_MAX_RUN_SPEED, 155), 780);
      const auto = this.getAutoIntent(onGround);
      left = auto.left;
      right = auto.right;
      jump = auto.jump;
    } else {
      this.player.setMaxVelocity(MAX_RUN_SPEED, 780);
    }

    const acceleration = this.autoMode ? this.scaleAutoSpeed(AUTO_RUN_ACCELERATION, 520) : RUN_ACCELERATION;
    if (left) {
      this.player.setAccelerationX(-acceleration);
      this.player.setFlipX(true);
    } else if (right) {
      this.player.setAccelerationX(acceleration);
      this.player.setFlipX(false);
    } else {
      this.player.setAccelerationX(0);
    }

    if (jump && onGround) {
      this.player.setVelocityY(-620);
      this.motionState = "jump";
      this.sparkBurst.explode(8, this.player.x, this.player.y + 96);
      this.soundJump();
    }

    this.assistPlatformStep(onGround, left, right);

    if (onGround && !this.lastGrounded) {
      this.sparkBurst.explode(5, this.player.x, this.player.y + 105);
    }
    this.lastGrounded = onGround;
  }

  handleFlightMovement(time, delta) {
    let left = this.cursors.left.isDown || this.keys.left.isDown;
    let right = this.cursors.right.isDown || this.keys.right.isDown;
    let up = this.cursors.up.isDown || this.keys.jump.isDown || this.cursors.space.isDown;
    let down = this.cursors.down.isDown;

    if (this.autoMode) {
      const auto = this.getFlightAutoIntent();
      left = auto.left;
      right = auto.right;
      up = auto.up;
      down = auto.down;
    }

    const boosted = time < this.boostUntil;
    const cruiseSpeed = this.autoMode ? this.scaleAutoSpeed(AUTO_FLIGHT_CRUISE_SPEED, 145) : 430;
    const boostSpeed = this.autoMode ? this.scaleAutoSpeed(AUTO_FLIGHT_BOOST_SPEED, 210) : 540;
    const turnSpeed = this.autoMode ? this.scaleAutoSpeed(AUTO_FLIGHT_TURN_SPEED, 36) : 80;
    const driftSpeed = this.autoMode ? this.scaleAutoSpeed(135, 82) : 190;
    const verticalSpeed = this.autoMode ? this.scaleAutoSpeed(178, 115) : 245;
    const targetVx = boosted ? boostSpeed : right ? cruiseSpeed : left ? turnSpeed : driftSpeed;
    const targetVy = up ? -verticalSpeed : down ? verticalSpeed : 0;
    const currentVx = this.player.body.velocity.x;
    const currentVy = this.player.body.velocity.y;
    this.player.setVelocityX(Phaser.Math.Linear(currentVx, targetVx, this.autoMode ? 0.055 : 0.08));
    this.player.setVelocityY(Phaser.Math.Linear(currentVy, targetVy, this.autoMode ? 0.09 : 0.12));

    this.player.y = Phaser.Math.Clamp(this.player.y, 130, 590);
    this.motionState = boosted ? "flightBoost" : "flight";
  }

  getFlightAutoIntent() {
    if (this.time.now - this.autoStartedAt < AUTO_START_DELAY) {
      return { left: false, right: false, up: false, down: false };
    }

    const target = this.getNextFlightTarget();
    if (!target) return { left: false, right: true, up: false, down: false };

    const dy = target.y - this.player.y;
    const dx = target.x - this.player.x;
    const right = dx > -80;
    const up = dy < -30;
    const down = dy > 30;

    if (dx < -180) {
      return { left: true, right: false, up, down };
    }

    return { left: false, right, up, down };
  }

  getNextFlightTarget() {
    let best = null;
    let bestDx = Number.POSITIVE_INFINITY;

    this.collectibles.children.iterate((collectible) => {
      if (!collectible || !collectible.active || !collectible.body?.enable) return;
      const dx = collectible.x - this.player.x;
      if (dx < -240) return;
      if (dx < bestDx) {
        bestDx = dx;
        best = collectible;
      }
    });

    return best;
  }

  animateFlightLevel(time, delta) {
    if (!this.isFlightLevel()) return;

    if (this.worldMapPanels) {
      const mapAlpha = 0.96 + Math.sin(time * 0.0012) * 0.025;
      this.worldMapPanels.forEach((panel) => panel.setAlpha(mapAlpha));
    }

    if (!this.flightPlaneGroup || !this.player) return;

    if (this.finished) {
      if (this.flightPropeller) {
        this.flightPropeller.angle += delta * 1.8;
      }
      if (this.flightPropellerGlow) {
        this.flightPropellerGlow.angle -= delta * 1.3;
      }
      return;
    }

    const vx = this.player.body?.velocity?.x || 0;
    const vy = this.player.body?.velocity?.y || 0;
    const targetAngle = Phaser.Math.Clamp(vy / 18, -13, 13);
    const bob = Math.sin(time * 0.006) * 5;
    this.flightPlaneGroup.setPosition(this.player.x, this.player.y + bob);
    this.flightPlaneGroup.setAngle(Phaser.Math.Linear(this.flightPlaneGroup.angle, targetAngle, 0.12));
    this.flightPlaneGroup.setScale(time < this.boostUntil ? 1.08 : 1);

    if (this.flightPropeller) {
      this.flightPropeller.angle += delta * (time < this.boostUntil ? 1.9 : 1.35);
      this.flightPropeller.setAlpha(0.84 + Math.sin(time * 0.04) * 0.12);
    }

    if (this.flightPropellerGlow) {
      this.flightPropellerGlow.angle -= delta * (time < this.boostUntil ? 1.55 : 1.05);
      this.flightPropellerGlow.setAlpha(0.2 + Math.sin(time * 0.036) * 0.08);
    }

    if (this.flightPlaneBody) {
      this.flightPlaneBody.y = Math.sin(time * 0.008) * 2;
      this.flightPlaneBody.angle = Math.sin(time * 0.006) * 1.4;
    }

    if (this.flightPlaneAura) {
      this.flightPlaneAura.setAlpha(time < this.boostUntil ? 0.36 : 0.2 + Math.sin(time * 0.008) * 0.06);
      this.flightPlaneAura.setScale(time < this.boostUntil ? 1.12 : 1);
    }

    if (this.flightWingFlash) {
      this.flightWingFlash.setAlpha(time < this.boostUntil ? 0.38 : 0.16 + Math.sin(time * 0.012) * 0.08);
    }

    if (this.flightSparkle) {
      this.flightSparkle.angle -= delta * 0.09;
      this.flightSparkle.setAlpha(0.74 + Math.sin(time * 0.01) * 0.18);
    }

    if (this.flightTrail) {
      this.flightTrail.setPosition(this.player.x - 124, this.player.y + 34);
      this.flightTrail.setConfig({
        emitting: vx > 120,
        speedX: { min: time < this.boostUntil ? -220 : -130, max: -64 },
      });
    }
  }

  assistPlatformStep(onGround, left, right) {
    if (!onGround || (!left && !right)) return;
    const blockedTowardInput = (right && this.player.body.blocked.right) || (left && this.player.body.blocked.left);
    if (!blockedTowardInput) return;

    this.player.setVelocityY(STEP_ASSIST_VELOCITY);
    this.player.setVelocityX(right ? 250 : -250);
    this.sparkBurst.explode(4, this.player.x, this.player.y + 98);
  }

  handleBreathPower() {
    const pressed = [];
    if (Phaser.Input.Keyboard.JustDown(this.keys.one)) pressed.push(1);
    if (Phaser.Input.Keyboard.JustDown(this.keys.two)) pressed.push(2);
    if (Phaser.Input.Keyboard.JustDown(this.keys.three)) pressed.push(3);
    if (!pressed.length) return;

    pressed.forEach((value) => this.breathSequence.push(value));
    this.breathSequence = this.breathSequence.slice(-3);

    if (this.breathSequence.join("") === "123" && this.breathReady) {
      this.breathReady = false;
      this.triggerBreathBoost();
    }
  }

  getAutoIntent(onGround) {
    const now = this.time.now;
    if (now - this.autoStartedAt < AUTO_START_DELAY) {
      return { left: false, right: false, jump: false };
    }

    const target = this.getNextStarTarget();
    const x = this.player.x;
    const y = this.player.y;
    const jumpMarkers = [300, 470, 620, 760, 920, 1110, 1300, 1510, 1710, 1940, 2150, 2380, 2560, 2780, 3020, 3260, 3460, 3710];
    const nextMarker = jumpMarkers.find((marker) => marker > x - 14);
    let jump = false;

    if (Math.abs(x - this.autoLastX) > 18) {
      this.autoLastX = x;
      this.autoLastProgressAt = now;
    }

    const closeToJumpMarker = nextMarker && Math.abs(x - nextMarker) < 22;
    const starAhead = target && target.x > x + 20 && target.x < x + 280;
    const starHigher = starAhead && target.y < y - 48;
    const stuck = now - this.autoLastProgressAt > 1100;

    if (onGround && now > this.autoNextJumpAt && (closeToJumpMarker || starHigher || stuck)) {
      jump = true;
      this.autoNextJumpAt = now + 620;
    }

    if (now > this.autoNextBoostAt && (starHigher || (!onGround && target && target.x < x + 360))) {
      this.triggerBreathBoost();
      this.autoNextBoostAt = now + 2900;
    }

    return { left: false, right: true, jump };
  }

  getNextStarTarget() {
    let best = null;
    let bestDistance = Number.POSITIVE_INFINITY;

    this.collectibles.children.iterate((star) => {
      if (!star || !star.active || !star.body?.enable) return;
      const dx = star.x - this.player.x;
      if (dx < -80 || dx > 620) return;
      const dy = Math.abs(star.y - this.player.y);
      const distance = Math.abs(dx) + dy * 0.65;
      if (distance < bestDistance) {
        best = star;
        bestDistance = distance;
      }
    });

    return best;
  }

  triggerBreathBoost() {
    if (this.isFlightLevel()) {
      return this.triggerFlightBoost();
    }

    if (!this.breathReady || this.finished) return false;
    this.breathReady = false;
    this.boostUntil = this.time.now + (this.autoMode ? 360 : 520);
    this.player.setVelocityY(Math.min(this.player.body.velocity.y, this.autoMode ? -280 : -360));
    this.player.setVelocityX(this.player.flipX ? (this.autoMode ? -this.scaleAutoSpeed(230, 150) : -360) : (this.autoMode ? this.scaleAutoSpeed(250, 165) : 360));
    this.sparkBurst.explode(22, this.player.x, this.player.y + 10);
    this.showBanner("Respira 1 2 3", "Dinocho toma impulso con calma");
    this.soundBreath();
    this.time.delayedCall(2300, () => {
      this.breathReady = true;
    });
    return true;
  }

  triggerFlightBoost() {
    if (!this.breathReady || this.finished) return false;
    this.breathReady = false;
    this.boostUntil = this.time.now + (this.autoMode ? 620 : 850);
    this.player.setVelocityX(this.autoMode ? this.scaleAutoSpeed(AUTO_FLIGHT_BOOST_SPEED, 210) : 560);
    this.player.setVelocityY(Math.min(this.player.body.velocity.y, this.autoMode ? -55 : -80));
    this.sparkBurst?.explode?.(20, this.player.x - 40, this.player.y);
    this.showBanner("Respira 1 2 3", "La avioneta toma impulso");
    this.soundBreath();
    this.time.delayedCall(2300, () => {
      this.breathReady = true;
    });
    return true;
  }

  animateDinocho(time, delta) {
    const vx = this.player.body.velocity.x;
    const vy = this.player.body.velocity.y;
    const speed = Math.abs(this.player.body.velocity.x);
    const onGround = this.player.body.blocked.down || this.player.body.touching.down;
    const direction = vx < -8 ? -1 : vx > 8 ? 1 : this.lastDirection;
    const run = onGround && speed > 65;
    const boosted = time < this.boostUntil;

    this.lastDirection = direction;
    this.player.setFlipX(direction < 0);

    if (boosted) {
      this.motionState = "boost";
    } else if (!onGround && vy < -60) {
      this.motionState = "jump";
    } else if (!onGround) {
      this.motionState = "fall";
    } else if (run) {
      this.motionState = "run";
    } else {
      this.motionState = "idle";
    }

    const intensity = Phaser.Math.Clamp(speed / 430, 0, 1);
    this.runPhase += delta * (0.012 + intensity * 0.026);
    const step = Math.sin(this.runPhase);
    const pulse = Math.abs(step);
    const idleBreath = Math.sin(time * 0.004);

    let squashX = 1 + idleBreath * 0.01;
    let squashY = 1 - idleBreath * 0.008;
    let angle = direction * idleBreath * 0.8;
    let pose = "dinoPoseIdle";

    if (this.motionState === "run") {
      pose = Math.sin(this.runPhase) > 0 ? "dinoPoseRunA" : "dinoPoseRunB";
      squashX = 1 + pulse * 0.075;
      squashY = 1 - pulse * 0.052;
      angle = Phaser.Math.Clamp(vx / 48, -7, 7) + direction * Math.sin(this.runPhase) * 1.4;
    } else if (this.motionState === "jump") {
      pose = "dinoPoseJump";
      squashX = 0.96;
      squashY = 1.07;
      angle = direction * -7;
    } else if (this.motionState === "fall") {
      pose = "dinoPoseJump";
      squashX = 1.04;
      squashY = 0.98;
      angle = direction * 8;
    } else if (this.motionState === "boost") {
      pose = "dinoPoseJump";
      squashX = 1.1;
      squashY = 0.93;
      angle = direction * 11;
    }

    if (this.celebrateUntil && time < this.celebrateUntil && onGround && !run) {
      pose = this.celebratePose || "dinoPoseCheer";
      angle = Math.sin(time * 0.018) * 2.4;
      squashX = 1.02 + Math.sin(time * 0.025) * 0.02;
      squashY = 1.02 - Math.sin(time * 0.025) * 0.018;
    }

    this.setDinoPose(pose);
    this.player.setScale(DINO_POSE_SCALE * squashX, DINO_POSE_SCALE * squashY);
    this.player.setAngle(angle);
    this.player.y += (this.motionState === "run" ? Math.sin(this.runPhase * 2) * 0.16 : idleBreath * 0.035);
    this.animateRunRig(time, delta, intensity);
  }

  animateRunRig(time, delta, intensity) {
    const groundY = this.player.y + 104;
    const direction = this.lastDirection;
    const running = this.motionState === "run";

    this.runShadow.setPosition(this.player.x, groundY + 4);
    this.runShadow.setScale(running ? 1 + intensity * 0.22 : 0.82, running ? 1 : 0.72);
    this.runShadow.setAlpha(running ? 0.18 : 0.1);

    [this.leftFoot, this.rightFoot].forEach((foot) => {
      foot.setVisible(false);
      foot.setFlipX(direction < 0);
    });

    this.runLines.clear();

    const drawSpeedLines = running && intensity > 0.42;
    if (drawSpeedLines) {
      this.runLines.lineStyle(5, 0xffffff, 0.38);
      const tailX = this.player.x - direction * 58;
      const lineY = groundY - 46;
      for (let i = 0; i < 3; i += 1) {
        const y = lineY + i * 20 + Math.sin(time * 0.01 + i) * 5;
        this.runLines.lineBetween(tailX - direction * (30 + i * 12), y, tailX - direction * (82 + i * 18), y + 4);
      }
    }

    // The generated Dinocho poses already include leg motion; keep only shadow and speed lines.
    this.leftFoot.setAlpha(0);
    this.rightFoot.setAlpha(0);
  }

  updateParticles() {
    const onGround = this.player.body.blocked.down || this.player.body.touching.down;
    const moving = Math.abs(this.player.body.velocity.x) > 90;
    this.dust.setPosition(this.player.x, this.player.y + 110);
    this.dust.setConfig({ emitting: onGround && moving });
  }

  updateCollectibleMagnet() {
    this.collectibles.children.iterate((collectible) => {
      if (!collectible || !collectible.active || !collectible.body?.enable) return;
      const distance = Phaser.Math.Distance.Between(collectible.x, collectible.y, this.player.x, this.player.y);
      const dx = Math.abs(collectible.x - this.player.x);
      const dy = Math.abs(collectible.y - this.player.y);
      const collectRadius = this.isFlightLevel() ? 158 : 118;
      const collectDx = this.isFlightLevel() ? 184 : 138;
      const collectDy = this.isFlightLevel() ? 220 : 260;
      const magnetRadius = this.isFlightLevel() ? 380 : 290;
      const magnetMin = this.isFlightLevel() ? 0.025 : 0.035;
      const magnetMax = this.isFlightLevel() ? 0.11 : 0.18;

      if (distance < collectRadius || (dx < collectDx && dy < collectDy)) {
        this.collectItem(this.player, collectible);
        return;
      }

      if (distance > magnetRadius) return;
      const strength = Phaser.Math.Clamp((magnetRadius - distance) / magnetRadius, magnetMin, magnetMax);
      collectible.x = Phaser.Math.Linear(collectible.x, this.player.x, strength);
      collectible.y = Phaser.Math.Linear(collectible.y, this.player.y, strength);
      collectible.body.reset(collectible.x, collectible.y);
      this.syncCollectibleDecor(collectible);
    });
  }

  syncCollectibleDecor(collectible) {
    const decor = collectible.getData("decor");
    if (!decor?.length) return;
    const [card, label] = decor;
    card.setPosition(collectible.x, collectible.y + 8);
    label.setPosition(collectible.x, collectible.y + collectible.displayHeight / 2 + 21);
  }

  toggleAutoMode(force) {
    this.autoMode = typeof force === "boolean" ? force : !this.autoMode;
    this.autoStartedAt = this.autoMode ? this.time.now : 0;
    this.autoNextJumpAt = this.time.now + AUTO_START_DELAY + 220;
    this.autoNextBoostAt = this.time.now + AUTO_START_DELAY + 900;
    this.autoLastX = this.player?.x || 130;
    this.autoLastProgressAt = this.time.now;
    this.emitAutoState();
    this.showBanner(this.autoMode ? "Auto aventura" : "Tú manejas", this.autoMode ? "Dinocho corre solito" : "Dinocho te sigue");
    return this.autoMode;
  }

  emitAutoState() {
    window.dispatchEvent(new CustomEvent("dinocho-auto-change", {
      detail: { enabled: this.autoMode },
    }));
  }

  emitSceneReady() {
    window.dispatchEvent(new CustomEvent("dinocho-scene-ready", {
      detail: {
        levelId: this.level.id,
        autoMode: this.autoMode,
      },
    }));
  }

  updateDebugState() {
    if (!this.debugNode || !this.player) return;
    this.debugNode.dataset.playerX = String(Math.round(this.player.x));
    this.debugNode.dataset.playerY = String(Math.round(this.player.y));
    this.debugNode.dataset.score = String(this.score);
    this.debugNode.dataset.level = String(this.level.id);
    this.debugNode.dataset.target = String(this.level.items.length);
    this.debugNode.dataset.finished = String(this.finished);
    this.debugNode.dataset.motion = this.motionState;
    this.debugNode.dataset.auto = String(this.autoMode);
  }

  collectItem(player, collectible) {
    const item = collectible.getData("item");
    const label = collectible.getData("label") || this.level.itemSingular;
    collectible.getData("decor")?.forEach((node) => node.setVisible(false));
    collectible.disableBody(true, true);
    this.score += 1;
    this.updateScoreText();
    this.checkpointX = Math.max(this.checkpointX, player.x);
    this.sparkBurst.explode(18, collectible.x, collectible.y);
    this.playCollectPose(item);
    this.soundCollect();
    this.showBanner(this.level.collectTitle, label);

    if (this.score === this.level.items.length) {
      this.time.delayedCall(420, () => {
        this.soundReady();
        if (!this.finished) this.showBanner(this.level.readyTitle, this.level.readySubtitle);
      });
    }
  }

  playCollectPose(item) {
    if (this.isFlightLevel() || !this.player) return;

    if (item.kind === "friend") {
      this.celebratePose = "dinoPoseWave";
    } else if (item.kind === "star") {
      this.celebratePose = "dinoPoseCheer";
    } else {
      this.celebratePose = "dinoPoseCheer";
    }

    this.celebrateUntil = this.time.now + 780;
  }

  useTravelBoost(player, boost) {
    if (this.isFlightLevel()) {
      player.setVelocityX(this.autoMode ? this.scaleAutoSpeed(AUTO_FLIGHT_BOOST_SPEED, 210) : 540);
      player.setVelocityY(boost.y < player.y ? (this.autoMode ? -145 : -250) : (this.autoMode ? 78 : 120));
      this.sparkBurst?.explode?.(20, boost.x, boost.y);
      this.showBanner("Corriente viajera", "¡La avioneta vuela suave!");
      this.soundBreath();
      return;
    }

    player.setVelocityY(-760);
    player.setVelocityX(player.flipX ? (this.autoMode ? -this.scaleAutoSpeed(210, 145) : -260) : (this.autoMode ? this.scaleAutoSpeed(270, 170) : 360));
    this.sparkBurst.explode(20, boost.x, boost.y);
    this.showBanner("Viento viajero", "¡Salto grande!");
    this.soundJump();
  }

  finishLevel() {
    if (this.finished) return;

    if (this.score < this.level.items.length) {
      this.showBanner(this.level.missingTitle, this.level.missingSubtitle);
      return;
    }

    if (this.isFlightLevel()) {
      this.finishFlightLevel();
      return;
    }

    this.finished = true;
    this.player.body.enable = false;
    this.player.setDepth(12);
    this.setDinoPose("dinoPoseWave");
    this.hideRunRig();
    this.showBanner(this.level.completeTitle, this.level.completeSubtitle);
    this.soundLevelComplete();

    this.playGroundHangarTakeoff();
  }

  hasNextLevel() {
    return this.currentLevelIndex < LEVELS.length - 1;
  }

  finishFlightLevel() {
    if (this.finished) return;
    this.finished = true;
    this.player.body.enable = false;
    this.showBanner(this.level.completeTitle, this.level.completeSubtitle);
    this.soundLevelComplete();
    this.playFlightHangarTakeoff();

    this.tweens.add({
      targets: this.flightFinishRing,
      scale: 1.8,
      alpha: 0,
      duration: 900,
      ease: "Back.easeOut",
    });
  }

  playGroundHangarTakeoff() {
    const hangar = this.takeoffHangar;
    if (!hangar) {
      if (this.hasNextLevel()) this.time.delayedCall(550, () => this.startNextLevel());
      return;
    }

    const hangarX = hangar.group.x;
    const doorY = this.getHangarDoorWorldY(hangar);
    this.animateHangarDoors(hangar, true, 220);
    this.tweens.add({
      targets: this.player,
      x: hangarX - 12,
      y: doorY,
      scale: DINO_POSE_SCALE * 0.56,
      alpha: 0.98,
      duration: 880,
      ease: "Sine.easeInOut",
      onComplete: () => {
        this.player.setVisible(false);
        this.sparkBurst?.explode?.(12, hangarX, doorY);
        this.animateHangarDoors(hangar, false, 340, () => {
          this.time.delayedCall(420, () => {
            this.animateHangarDoors(hangar, true, 300, () => this.launchPlaneFromHangar(hangar));
          });
        });
      },
    });
  }

  playFlightHangarTakeoff() {
    const hangar = this.flightHangar;
    if (!hangar || !this.flightPlaneGroup) {
      if (this.hasNextLevel()) this.time.delayedCall(550, () => this.startNextLevel());
      return;
    }

    const hangarX = hangar.group.x;
    const doorY = this.getHangarDoorWorldY(hangar);
    this.animateHangarDoors(hangar, true, 220);
    this.tweens.add({
      targets: this.flightPlaneGroup,
      x: hangarX - 10,
      y: doorY,
      angle: 0,
      scale: 0.62,
      duration: 980,
      ease: "Sine.easeInOut",
      onComplete: () => {
        this.flightPlaneGroup.setVisible(false);
        this.sparkBurst?.explode?.(12, hangarX, doorY);
        this.animateHangarDoors(hangar, false, 340, () => {
          this.time.delayedCall(420, () => {
            this.animateHangarDoors(hangar, true, 300, () => {
              this.flightPlaneGroup
                .setPosition(hangarX - 24, doorY)
                .setAngle(0)
                .setScale(0.62)
                .setAlpha(0)
                .setVisible(true);
              this.tweens.add({
                targets: this.flightPlaneGroup,
                x: hangarX + 92,
                alpha: 1,
                scale: 0.82,
                duration: 480,
                ease: "Back.easeOut",
                onComplete: () => this.flyPlaneAway(this.flightPlaneGroup),
              });
            });
          });
        });
      },
    });
  }

  launchPlaneFromHangar(hangar) {
    const hangarX = hangar.group.x;
    const doorY = this.getHangarDoorWorldY(hangar);
    const plane = this.createPilotPlaneVisual(hangarX - 28, doorY, 0.58, 31);
    plane.setAlpha(0);
    this.tweens.add({
      targets: plane,
      x: hangarX + 92,
      alpha: 1,
      scale: 0.82,
      duration: 480,
      ease: "Back.easeOut",
      onComplete: () => this.flyPlaneAway(plane),
    });
  }

  flyPlaneAway(plane) {
    this.soundBreath();
    this.tweens.add({
      targets: plane,
      x: WORLD_WIDTH + 300,
      y: 156,
      angle: -10,
      scale: 1.02,
      duration: 2200,
      ease: "Sine.easeIn",
      onComplete: () => {
        if (this.hasNextLevel()) {
          this.time.delayedCall(550, () => this.startNextLevel());
        }
      },
    });
  }

  startNextLevel() {
    this.scene.restart({ levelIndex: this.currentLevelIndex + 1 });
  }

  hideRunRig() {
    [this.leftFoot, this.rightFoot, this.runShadow].forEach((node) => {
      if (node) node.setVisible(false);
    });
    this.runLines?.clear();
  }

  rescuePlayer() {
    this.player.setVelocity(0, 0);
    this.player.setPosition(Math.max(130, this.checkpointX - 80), 330);
    this.sparkBurst.explode(18, this.player.x, this.player.y);
    this.showBanner("Volvemos al camino", "Dinocho sigue intentando");
  }

  onGroundTouch() {
    return true;
  }

  showBanner(title, subtitle) {
    this.ui.bannerTitle.setText(title);
    this.ui.bannerSub.setText(subtitle);
    this.tweens.killTweensOf(this.ui.banner);
    this.ui.banner.setAlpha(0).setScale(0.95);
    this.tweens.add({
      targets: this.ui.banner,
      alpha: 1,
      scale: 1,
      duration: 180,
      ease: "Back.easeOut",
      onComplete: () => {
        this.tweens.add({
          targets: this.ui.banner,
          alpha: 0,
          y: this.ui.bannerExitY,
          delay: 1150,
          duration: 420,
          ease: "Sine.easeInOut",
          onComplete: () => {
            this.ui.banner.y = this.ui.bannerRestY;
          },
        });
      },
    });
  }

  soundCollect() {
    this.playMelody([784, 988, 1175], 0.055, 0.055, "triangle");
    this.playTone(1568, 0.12, 0.028, "sine", 0.13, 2093);
    this.playSparkleNoise(0.16, 0.022, 0.02);
  }

  soundJump() {
    this.playTone(330, 0.14, 0.048, "triangle", 0, 560);
    this.playTone(660, 0.08, 0.024, "sine", 0.04, 880);
  }

  soundBreath() {
    this.playWhoosh(0.5, 0.035);
    this.playMelody([392, 523, 659, 784], 0.105, 0.046, "triangle");
  }

  soundReady() {
    this.playMelody([659, 784, 988, 1319], 0.075, 0.052, "triangle");
    this.playChord([523, 659, 784], 0.2, 0.018, "sine", 0.28);
  }

  soundLevelComplete() {
    this.playMelody([523, 659, 784, 1047, 1319], 0.09, 0.056, "triangle");
    this.playChord([523, 659, 784, 1047], 0.55, 0.02, "sine", 0.46);
    this.playSparkleNoise(0.42, 0.03, 0.18);
  }

  playMelody(notes, stepDuration, volume, type = "sine") {
    notes.forEach((note, index) => {
      this.playTone(note, stepDuration, volume, type, index * stepDuration * 0.85, note * 1.015);
    });
  }

  playChord(notes, duration, volume, type = "sine", startOffset = 0) {
    notes.forEach((note) => this.playTone(note, duration, volume, type, startOffset));
  }

  playBeep(freq, duration, volume) {
    this.playTone(freq, duration, volume);
  }

  playTone(freq, duration, volume, type = "sine", startOffset = 0, endFreq = freq) {
    if (!window.AudioContext && !window.webkitAudioContext) return;
    const ctx = this.ensureAudioDestination();
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    const now = ctx.currentTime + startOffset;
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(freq, now);
    if (endFreq && endFreq !== freq) {
      oscillator.frequency.exponentialRampToValueAtTime(Math.max(24, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    oscillator.connect(gain);
    this.connectAudioNode(gain);
    oscillator.start(now);
    oscillator.stop(now + duration + 0.03);
  }

  playWhoosh(duration, volume) {
    this.playNoise(duration, volume, 0, 380, 1700);
  }

  playSparkleNoise(duration, volume, startOffset = 0) {
    this.playNoise(duration, volume, startOffset, 2200, 5200);
  }

  playNoise(duration, volume, startOffset, startFrequency, endFrequency) {
    if (!window.AudioContext && !window.webkitAudioContext) return;
    const ctx = this.ensureAudioDestination();
    const sampleCount = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const data = buffer.getChannelData(0);

    for (let i = 0; i < sampleCount; i += 1) {
      const fade = 1 - i / sampleCount;
      data[i] = (Math.random() * 2 - 1) * fade;
    }

    const source = ctx.createBufferSource();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    const now = ctx.currentTime + startOffset;

    filter.type = "bandpass";
    filter.frequency.setValueAtTime(startFrequency, now);
    filter.frequency.exponentialRampToValueAtTime(endFrequency, now + duration);
    filter.Q.setValueAtTime(2.2, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    source.buffer = buffer;
    source.connect(filter);
    filter.connect(gain);
    this.connectAudioNode(gain);
    source.start(now);
    source.stop(now + duration + 0.03);
  }

  connectAudioNode(node) {
    node.connect(this.audioContext.destination);
    if (this.audioDestination) {
      node.connect(this.audioDestination);
    }
  }

  ensureAudioDestination() {
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!this.audioContext) this.audioContext = new AudioCtor();
    if (this.audioContext.state === "suspended") {
      this.audioContext.resume().catch(() => {});
    }
    if (!this.audioDestination) {
      this.audioDestination = this.audioContext.createMediaStreamDestination();
    }
    return this.audioContext;
  }

  getRecordingAudioStream() {
    this.ensureAudioDestination();
    return this.audioDestination?.stream || null;
  }
}

const config = {
  type: Phaser.AUTO,
  parent: "game-root",
  width: CANVAS_WIDTH,
  height: CANVAS_HEIGHT,
  resolution: RENDER_RESOLUTION,
  backgroundColor: "#9ee8ff",
  physics: {
    default: "arcade",
    arcade: {
      gravity: { y: 0 },
      debug: false,
    },
  },
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  render: {
    resolution: RENDER_RESOLUTION,
    antialias: true,
    antialiasGL: true,
    pixelArt: false,
    roundPixels: false,
    preserveDrawingBuffer: true,
    mipmapFilter: "LINEAR_MIPMAP_LINEAR",
    powerPreference: "high-performance",
  },
  scene: DinochoViajaScene,
};

const game = new Phaser.Game(config);
window.dinochoGame = game;
const RECORDING_FORMATS = {
  normal: { key: "normal", label: "Normal 16:9", width: 1920, height: 1080, fileTag: "normal" },
  shorts: { key: "shorts", label: "Shorts 9:16", width: 1080, height: 1920, fileTag: "shorts" },
};
const shell = document.querySelector(".shell");
const autoButton = document.querySelector("#autoButton");
const formatButton = document.querySelector("#formatButton");
const fpsButton = document.querySelector("#fpsButton");
const autoRecordNormalButton = document.querySelector("#autoRecordNormalButton");
const autoRecordShortsButton = document.querySelector("#autoRecordShortsButton");
const recordButton = document.querySelector("#recordButton");
const resetButton = document.querySelector("#resetButton");
const recordingControls = document.querySelector("#recordingControls");
const stopRecordButton = document.querySelector("#stopRecordButton");
const recordTimer = document.querySelector("#recordTimer");
const recordResolution = document.querySelector("#recordResolution");
const downloadLink = document.querySelector("#downloadLink");
let recordingFormat = "normal";
let recordingFps = 30;
let mediaRecorder = null;
let recordedChunks = [];
let recordingStartedAt = 0;
let recordingTimerId = null;
let activeRecordingFormatKey = "normal";
let activeRecordingFps = 30;
let recorderCanvas = null;
let recorderContext = null;
let recorderAnimationFrame = null;
let recorderVideoTrack = null;
let activeRecordingStream = null;
let isStoppingRecording = false;
let pendingAutoRecordingFormatKey = null;
let shortsCropCenterX = null;
let recordingDebug = {};

function syncRecordingDebugStatus(extra = {}) {
  Object.assign(recordingDebug, extra);
  try {
    document.documentElement.dataset.dinochoRecorder = JSON.stringify(recordingDebug);
  } catch {
  }
}

function getMainScene() {
  return game.scene.getScene("DinochoViajaScene");
}

function updateAutoButton(enabled) {
  autoButton.textContent = enabled ? "Auto ON" : "Auto";
  autoButton.setAttribute("aria-pressed", String(enabled));
}

function getRecordingFormat() {
  return RECORDING_FORMATS[recordingFormat] || RECORDING_FORMATS.normal;
}

function updateFormatButton() {
  const format = getRecordingFormat();
  formatButton.textContent = format.label;
  formatButton.setAttribute("aria-pressed", String(format.key === "shorts"));
  fpsButton.textContent = `${recordingFps} FPS`;
  fpsButton.setAttribute("aria-pressed", String(recordingFps === 30));
  recordResolution.textContent = `${format.width}x${format.height} ${recordingFps}fps`;
}

function isRecordingActive() {
  return Boolean(mediaRecorder && mediaRecorder.state !== "inactive");
}

function updateActionLocks(isRecording = isRecordingActive()) {
  const isPreparingAutoRecording = Boolean(pendingAutoRecordingFormatKey);
  const locked = isRecording || isPreparingAutoRecording;
  autoButton.disabled = locked;
  formatButton.disabled = locked;
  fpsButton.disabled = locked;
  autoRecordNormalButton.disabled = locked;
  autoRecordShortsButton.disabled = locked;
  resetButton.disabled = locked;
  recordButton.disabled = isPreparingAutoRecording;
  if (isPreparingAutoRecording) {
    recordButton.textContent = "Preparando";
  }
}

autoButton.addEventListener("click", () => {
  const scene = getMainScene();
  if (!scene?.toggleAutoMode) return;
  updateAutoButton(scene.toggleAutoMode());
});

formatButton.addEventListener("click", () => {
  if (mediaRecorder && mediaRecorder.state !== "inactive") return;
  recordingFormat = recordingFormat === "normal" ? "shorts" : "normal";
  updateFormatButton();
});

fpsButton.addEventListener("click", () => {
  if (mediaRecorder && mediaRecorder.state !== "inactive") return;
  recordingFps = recordingFps === 30 ? 60 : 30;
  updateFormatButton();
});

window.addEventListener("dinocho-auto-change", (event) => {
  updateAutoButton(Boolean(event.detail?.enabled));
});

window.addEventListener("dinocho-scene-ready", () => {
  if (!pendingAutoRecordingFormatKey) return;
  window.requestAnimationFrame(() => {
    window.requestAnimationFrame(() => {
      startPendingAutoRecording();
    });
  });
});

updateFormatButton();

function refreshRecordingLayout() {
  game.scale.refresh();
  requestAnimationFrame(() => game.scale.refresh());
  window.setTimeout(() => game.scale.refresh(), 80);
}

function formatDuration(ms) {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const minutes = String(Math.floor(totalSeconds / 60)).padStart(2, "0");
  const seconds = String(totalSeconds % 60).padStart(2, "0");
  return `${minutes}:${seconds}`;
}

function getRecordingMimeType() {
  const types = [
    "video/webm;codecs=vp9,opus",
    "video/webm;codecs=vp8,opus",
    "video/webm",
  ];
  return types.find((type) => window.MediaRecorder?.isTypeSupported(type)) || "";
}

function updateRecordingUi(isRecording) {
  recordButton.textContent = isRecording ? "Grabando HD" : "Grabar HD";
  recordButton.setAttribute("aria-pressed", String(isRecording));
  recordingControls.hidden = !isRecording;
  updateActionLocks(isRecording);
}

function startTimer() {
  recordingStartedAt = Date.now();
  recordTimer.textContent = "00:00";
  recordingTimerId = window.setInterval(() => {
    recordTimer.textContent = formatDuration(Date.now() - recordingStartedAt);
  }, 250);
}

function stopTimer() {
  if (recordingTimerId) {
    window.clearInterval(recordingTimerId);
    recordingTimerId = null;
  }
}

function startRecorderCanvasLoop(sourceCanvas, format, fps) {
  recorderCanvas = document.createElement("canvas");
  recorderCanvas.width = format.width;
  recorderCanvas.height = format.height;
  recorderContext = recorderCanvas.getContext("2d", { alpha: false });
  const frameMs = 1000 / fps;
  let lastDrawAt = 0;

  const draw = (now = performance.now()) => {
    if (now - lastDrawAt < frameMs - 1) {
      recorderAnimationFrame = requestAnimationFrame(draw);
      return;
    }
    lastDrawAt = now;
    recorderContext.fillStyle = "#9ee8ff";
    recorderContext.fillRect(0, 0, recorderCanvas.width, recorderCanvas.height);
    recorderContext.imageSmoothingEnabled = true;
    recorderContext.imageSmoothingQuality = "high";
    try {
      drawGameToRecorder(sourceCanvas, format);
      paintRecorderHeartbeat();
      recordingDebug.drawCount = (recordingDebug.drawCount || 0) + 1;
      recordingDebug.lastDrawError = "";
      requestRecordingFrame();
      if (recordingDebug.drawCount % 10 === 0) syncRecordingDebugStatus();
    } catch (error) {
      recordingDebug.lastDrawError = error?.message || String(error);
      requestRecordingFrame();
      syncRecordingDebugStatus();
    }
    recorderAnimationFrame = requestAnimationFrame(draw);
  };

  draw(performance.now());
  return recorderCanvas;
}

function paintRecorderHeartbeat() {
  // Keeps canvas encoders alive when the scene is almost static.
  recorderContext.fillStyle = recordingDebug.drawCount % 2 === 0 ? "#9ee8ff" : "#9ee9ff";
  recorderContext.fillRect(0, 0, 1, 1);
}

function requestRecordingFrame() {
  if (!recorderVideoTrack || typeof recorderVideoTrack.requestFrame !== "function") return;
  try {
    recorderVideoTrack.requestFrame();
    recordingDebug.requestedFrames = (recordingDebug.requestedFrames || 0) + 1;
  } catch (error) {
    recordingDebug.requestFrameError = error?.message || String(error);
  }
}

function drawGameToRecorder(sourceCanvas, format) {
  if (format.key !== "shorts") {
    recorderContext.drawImage(sourceCanvas, 0, 0, recorderCanvas.width, recorderCanvas.height);
    return;
  }

  drawShortsFullSceneComposition(sourceCanvas);
}

function drawShortsFullSceneComposition(sourceCanvas) {
  const sourceWidth = sourceCanvas.width;
  const sourceHeight = sourceCanvas.height;
  const outputWidth = recorderCanvas.width;
  const outputHeight = recorderCanvas.height;
  const coverScale = Math.max(outputWidth / sourceWidth, outputHeight / sourceHeight);
  const coverWidth = sourceWidth * coverScale;
  const coverHeight = sourceHeight * coverScale;
  const coverX = (outputWidth - coverWidth) / 2;
  const coverY = (outputHeight - coverHeight) / 2;

  recorderContext.save();
  recorderContext.filter = "blur(18px) saturate(1.18) brightness(0.88)";
  recorderContext.drawImage(sourceCanvas, coverX, coverY, coverWidth, coverHeight);
  recorderContext.restore();

  const gradient = recorderContext.createLinearGradient(0, 0, 0, outputHeight);
  gradient.addColorStop(0, "rgba(158, 232, 255, 0.35)");
  gradient.addColorStop(0.22, "rgba(255, 255, 255, 0.10)");
  gradient.addColorStop(0.72, "rgba(255, 255, 255, 0.03)");
  gradient.addColorStop(1, "rgba(64, 198, 101, 0.24)");
  recorderContext.fillStyle = gradient;
  recorderContext.fillRect(0, 0, outputWidth, outputHeight);

  const mainWidth = outputWidth;
  const mainHeight = Math.round(outputWidth * sourceHeight / sourceWidth);
  const mainX = 0;
  const mainY = Math.round((outputHeight - mainHeight) * 0.46);

  recorderContext.fillStyle = "rgba(255, 255, 255, 0.16)";
  recorderContext.fillRect(mainX, mainY - 8, mainWidth, mainHeight + 16);
  recorderContext.drawImage(
    sourceCanvas,
    0,
    0,
    sourceWidth,
    sourceHeight,
    mainX,
    mainY,
    mainWidth,
    mainHeight,
  );
}

function getRecordingFocusScreenX(scene, sourceWidth) {
  const player = scene?.player;
  const camera = scene?.cameras?.main;
  if (!camera) return sourceWidth / 2;

  let focusWorldX = player?.x ?? camera.midPoint?.x ?? WIDTH / 2;
  const visualTarget = scene?.flightPlaneGroup?.visible ? scene.flightPlaneGroup : player;
  try {
    const bounds = visualTarget?.getBounds?.();
    if (bounds && bounds.width > 0 && Number.isFinite(bounds.centerX)) {
      focusWorldX = bounds.centerX;
    }
  } catch {
  }

  const view = camera.worldView;
  if (view?.width) {
    return ((focusWorldX - view.x) / view.width) * sourceWidth;
  }
  return (focusWorldX - camera.scrollX) * (sourceWidth / WIDTH);
}

function stopRecorderCanvasLoop() {
  if (recorderAnimationFrame) {
    cancelAnimationFrame(recorderAnimationFrame);
    recorderAnimationFrame = null;
  }
  recorderCanvas = null;
  recorderContext = null;
  recorderVideoTrack = null;
}

function createRecorderStream(captureCanvas, fps) {
  let stream;
  try {
    stream = captureCanvas.captureStream(0);
  } catch {
    stream = captureCanvas.captureStream(fps);
  }
  recorderVideoTrack = stream.getVideoTracks()[0] || null;
  if (recorderVideoTrack && typeof recorderVideoTrack.requestFrame === "function") {
    syncRecordingDebugStatus({ frameMode: "requestFrame" });
    requestRecordingFrame();
    return stream;
  }

  stream.getTracks().forEach((track) => track.stop());
  stream = captureCanvas.captureStream(fps);
  recorderVideoTrack = stream.getVideoTracks()[0] || null;
  syncRecordingDebugStatus({ frameMode: "timer" });
  return stream;
}

async function saveRecording(blob, format, fps) {
  const response = await fetch(`/api/save-recording?format=${encodeURIComponent(format.key)}&fps=${encodeURIComponent(fps)}`, {
    method: "POST",
    headers: { "Content-Type": blob.type || "video/webm" },
    body: blob,
  });

  if (!response.ok) {
    throw new Error("No se pudo guardar la grabacion");
  }

  return response.json();
}

async function renderHdFallback(durationSeconds, format, fps) {
  const url = `/api/render-hd-demo?duration=${encodeURIComponent(durationSeconds)}&fps=${encodeURIComponent(fps)}&format=${encodeURIComponent(format.key)}`;
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error("No se pudo renderizar el fallback HD");
  }

  return response.json();
}

function fallbackDownload(blob, format) {
  const url = URL.createObjectURL(blob);
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  return {
    url,
    fileName: `dinocho-viaja-${format.fileTag}-gameplay-hd-${stamp}.webm`,
  };
}

async function finishRecording() {
  const format = RECORDING_FORMATS[activeRecordingFormatKey] || RECORDING_FORMATS.normal;
  stopTimer();
  shell.classList.remove("is-recording");
  updateRecordingUi(false);
  isStoppingRecording = false;
  refreshRecordingLayout();

  const mimeType = recordedChunks[0]?.type || "video/webm";
  const blob = new Blob(recordedChunks, { type: mimeType });
  recordedChunks = [];
  stopRecorderCanvasLoop();

  if (blob.size === 0) {
    downloadLink.hidden = false;
    downloadLink.removeAttribute("href");
    downloadLink.textContent = "No se capturaron cuadros. Intenta grabar de nuevo.";
    if (activeRecordingStream) {
      activeRecordingStream.getTracks().forEach((track) => track.stop());
      activeRecordingStream = null;
    }
    return;
  }

  const result = fallbackDownload(blob, format);
  downloadLink.href = result.url;
  downloadLink.download = result.fileName;
  downloadLink.textContent = `Descargar ${result.fileName}`;
  downloadLink.hidden = false;
  downloadLink.click();

  if (activeRecordingStream) {
    activeRecordingStream.getTracks().forEach((track) => track.stop());
    activeRecordingStream = null;
  }
}

function startRecording() {
  if (pendingAutoRecordingFormatKey) return false;

  if (!window.MediaRecorder) {
    alert("Este navegador no permite grabar desde el canvas.");
    return false;
  }

  const sourceCanvas = document.querySelector("#game-root canvas");
  if (!sourceCanvas) {
    alert("No se encontro el canvas del juego.");
    return false;
  }

  const format = getRecordingFormat();
  recordingDebug = {
    format: format.key,
    dataEvents: 0,
    dataBytes: 0,
    drawCount: 0,
    startedAt: Date.now(),
    phase: "starting",
  };
  window.dinochoRecorderDebug = recordingDebug;
  syncRecordingDebugStatus();
  activeRecordingFormatKey = format.key;
  activeRecordingFps = recordingFps;
  shortsCropCenterX = null;
  recordResolution.textContent = `${format.width}x${format.height} ${activeRecordingFps}fps`;
  downloadLink.hidden = true;
  shell.classList.add("is-recording");
  refreshRecordingLayout();

  const captureCanvas = startRecorderCanvasLoop(sourceCanvas, format, activeRecordingFps);
  const stream = createRecorderStream(captureCanvas, activeRecordingFps);
  recordingDebug.videoTracks = stream.getVideoTracks().length;
  recordingDebug.audioTracksBeforeMix = stream.getAudioTracks().length;
  const audioStream = getMainScene()?.getRecordingAudioStream?.();
  audioStream?.getAudioTracks().forEach((track) => stream.addTrack(track));
  recordingDebug.audioTracksAfterMix = stream.getAudioTracks().length;
  syncRecordingDebugStatus({ phase: "stream-ready" });

  const mimeType = getRecordingMimeType();
  const recorderOptions = {
    videoBitsPerSecond: activeRecordingFps === 60
      ? (format.key === "shorts" ? 22000000 : 26000000)
      : (format.key === "shorts" ? 14000000 : 18000000),
    audioBitsPerSecond: 160000,
  };
  if (mimeType) recorderOptions.mimeType = mimeType;
  mediaRecorder = new MediaRecorder(stream, recorderOptions);
  recordingDebug.mimeType = mediaRecorder.mimeType;
  syncRecordingDebugStatus({ phase: "recorder-ready" });
  activeRecordingStream = stream;
  recordedChunks = [];
  isStoppingRecording = false;
  mediaRecorder.ondataavailable = (event) => {
    recordingDebug.dataEvents += 1;
    recordingDebug.dataBytes += event.data?.size || 0;
    syncRecordingDebugStatus({ phase: "data" });
    if (event.data && event.data.size > 0) recordedChunks.push(event.data);
  };
  mediaRecorder.onerror = (event) => {
    recordingDebug.error = event.error?.message || event.error?.name || "MediaRecorder error";
    syncRecordingDebugStatus({ phase: "error" });
  };
  mediaRecorder.onstart = () => {
    recordingDebug.state = "started";
    syncRecordingDebugStatus({ phase: "started" });
  };
  mediaRecorder.onstop = finishRecording;
  mediaRecorder.start(250);
  syncRecordingDebugStatus({ phase: "start-called", state: mediaRecorder.state });
  updateRecordingUi(true);
  startTimer();
  return true;
}

function restartGameFromZero(autoMode = false) {
  const scene = getMainScene();
  if (!scene?.scene?.restart) return false;
  scene.scene.restart({ levelIndex: 0, autoMode });
  return true;
}

function startAutoRecording(formatKey) {
  if (isRecordingActive() || isStoppingRecording || pendingAutoRecordingFormatKey) return;
  const format = RECORDING_FORMATS[formatKey] || RECORDING_FORMATS.normal;
  pendingAutoRecordingFormatKey = null;
  recordingFormat = format.key;
  updateFormatButton();
  updateAutoButton(false);
  downloadLink.hidden = true;

  const started = startRecording();
  if (!started) {
    updateRecordingUi(false);
    return;
  }

  window.requestAnimationFrame(() => {
    restartGameFromZero(true);
  });
}

function startPendingAutoRecording() {
  if (!pendingAutoRecordingFormatKey) return;
  const formatKey = pendingAutoRecordingFormatKey;
  recordingFormat = formatKey;
  updateFormatButton();

  window.setTimeout(() => {
    const scene = getMainScene();
    if (scene?.toggleAutoMode) {
      updateAutoButton(scene.toggleAutoMode(true));
    }
    window.setTimeout(() => {
      pendingAutoRecordingFormatKey = null;
      const started = startRecording();
      if (!started) {
        updateRecordingUi(false);
      }
    }, 650);
  }, 450);
}

function stopRecording() {
  if (!mediaRecorder || mediaRecorder.state === "inactive") return;
  if (isStoppingRecording) return;
  isStoppingRecording = true;
  recordButton.textContent = "Guardando";
  try {
    mediaRecorder.requestData();
  } catch {
  }
  window.setTimeout(() => {
    if (mediaRecorder && mediaRecorder.state !== "inactive") {
      mediaRecorder.stop();
    }
    mediaRecorder = null;
  }, 300);
}

recordButton.addEventListener("click", () => {
  if (isRecordingActive()) {
    stopRecording();
    return;
  }
  startRecording();
});

autoRecordNormalButton.addEventListener("click", () => {
  startAutoRecording("normal");
});

autoRecordShortsButton.addEventListener("click", () => {
  startAutoRecording("shorts");
});

stopRecordButton.addEventListener("click", stopRecording);

window.addEventListener("keydown", (event) => {
  if (event.key.toLowerCase() !== "g") return;
  if (pendingAutoRecordingFormatKey) return;
  if (mediaRecorder && mediaRecorder.state !== "inactive") {
    stopRecording();
  } else {
    startRecording();
  }
});

document.querySelector("#resetButton").addEventListener("click", () => {
  restartGameFromZero(false);
});
