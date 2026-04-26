import * as Phaser from "phaser";
import Player from "./game/objects/Player";
import PlatformManager from "./game/managers/PlatformManager";
import ObstacleManager from "./game/managers/ObstacleManager";
import BackgroundManager from "./game/managers/BackgroundManager";

export default class GameScene extends Phaser.Scene {
  constructor() {
    super("GameScene");
  }

  preload() {
this.load.spritesheet('hero', '/assets/hero.png', {
  frameWidth: 128,
  frameHeight: 128
});
  }

  createVisualOverlay() {
    this.vignette = this.add.rectangle(
      this.scale.width / 2,
      this.scale.height / 2,
      this.scale.width,
      this.scale.height,
      0x000000,
      0.12,
    );

    this.vignette.setScrollFactor(0);
    this.vignette.setDepth(900);
  }

  spawnSpeedLine() {
    const x = this.cameras.main.scrollX + this.scale.width + 20;
    const y = Phaser.Math.Between(80, 520);

    const line = this.add.rectangle(
      x,
      y,
      Phaser.Math.Between(80, 160),
      2,
      0xf2f2f2,
      0.12,
    );

    line.setDepth(20);

    this.tweens.add({
      targets: line,
      x: x - 420,
      alpha: 0,
      duration: 350,
      ease: "Quad.Out",
      onComplete: () => line.destroy(),
    });
  }

loadPlayerName() {
  return window.localStorage.getItem('runner-br-player-name') || 'MOTOBOY'
}

savePlayerName(name) {
  window.localStorage.setItem('runner-br-player-name', name)
}

  updateSpeedLines(delta) {
    this.speedLineCooldown -= delta;

    if (this.gameSpeed < 430) return;
    if (this.speedLineCooldown > 0) return;

    this.spawnSpeedLine();

    this.speedLineCooldown = this.gameSpeed > 520 ? 80 : 140;
  }

  updateCameraFeel() {
    const body = this.player.body;

    let targetYOffset = -40;

    if (body.velocity.y < -100) {
      targetYOffset = -80;
    }

    if (body.velocity.y > 250) {
      targetYOffset = 30;
    }

    this.currentCameraYOffset = Phaser.Math.Linear(
      this.currentCameraYOffset,
      targetYOffset,
      0.06,
    );

    this.cameras.main.followOffset.set(
      -this.cameraTargetXOffset,
      this.currentCameraYOffset,
    );
  }

  createRain() {
    this.rainGroup = this.add.group();
    this.rainSpawnCooldown = 0;
    this.rainIntensity = 1;
  }

  spawnRainDrop() {
    const camera = this.cameras.main;

    const x = camera.scrollX + Phaser.Math.Between(0, this.scale.width);
    const y = Phaser.Math.Between(-80, this.scale.height * 0.75);

    const drop = this.add.rectangle(
      x,
      y,
      2,
      Phaser.Math.Between(18, 34),
      0x00f5d4,
      0.22,
    );

    drop.rotation = 0.28;
    drop.setDepth(850);

    this.rainGroup.add(drop);

    this.tweens.add({
      targets: drop,
      x: x - Phaser.Math.Between(80, 140),
      y: y + Phaser.Math.Between(420, 620),
      alpha: 0,
      duration: Phaser.Math.Between(450, 700),
      ease: "Linear",
      onComplete: () => {
        this.rainGroup.remove(drop);
        drop.destroy();
      },
    });
  }

  updateRain(delta) {
    this.rainSpawnCooldown -= delta;

    if (this.rainSpawnCooldown > 0) return;

    const quantity = this.gameSpeed > 500 ? 4 : 2;

    for (let i = 0; i < quantity * this.rainIntensity; i++) {
      this.spawnRainDrop();
    }

    this.rainSpawnCooldown = this.gameSpeed > 500 ? 18 : 35;
  }

  createFog() {
    this.fogLayers = [];

    const fog1 = this.add
      .rectangle(
        this.scale.width / 2,
        520,
        this.scale.width * 1.4,
        120,
        0x00f5d4,
        0.035,
      )
      .setScrollFactor(0);

    const fog2 = this.add
      .rectangle(
        this.scale.width / 2,
        610,
        this.scale.width * 1.5,
        160,
        0xff2bd6,
        0.025,
      )
      .setScrollFactor(0);

    fog1.setDepth(830);
    fog2.setDepth(831);

    this.fogLayers.push(fog1, fog2);

    this.tweens.add({
      targets: fog1,
      alpha: 0.065,
      duration: 2500,
      yoyo: true,
      repeat: -1,
    });

    this.tweens.add({
      targets: fog2,
      alpha: 0.05,
      duration: 3200,
      yoyo: true,
      repeat: -1,
    });
  }

  updateFog() {
    if (!this.fogLayers) return;

    const speedFactor = Phaser.Math.Clamp(
      (this.gameSpeed - 320) / (620 - 320),
      0,
      1,
    );

    this.fogLayers[0].scaleX = 1 + speedFactor * 0.12;
    this.fogLayers[1].scaleX = 1 + speedFactor * 0.18;
  }

  spawnRainSplash() {
    if (!this.platformManager?.pool?.length) return;

    const visiblePlatforms = this.platformManager.pool.filter((platform) => {
      const camLeft = this.cameras.main.scrollX - 100;
      const camRight = this.cameras.main.scrollX + this.scale.width + 100;

      return platform.rightEdge > camLeft && platform.leftEdge < camRight;
    });

    if (!visiblePlatforms.length) return;

    const platform = Phaser.Utils.Array.GetRandom(visiblePlatforms);

    const x = Phaser.Math.Between(
      platform.leftEdge + 20,
      platform.rightEdge - 20,
    );

    const y = platform.topY - 2;

    const splash = this.add.rectangle(
      x,
      y,
      Phaser.Math.Between(8, 18),
      2,
      0x00f5d4,
      0.35,
    );

    splash.setDepth(850);

    this.tweens.add({
      targets: splash,
      alpha: 0,
      scaleX: 1.8,
      duration: 220,
      ease: "Quad.Out",
      onComplete: () => splash.destroy(),
    });
  }

  updateRainSplash(delta) {
    if (this.gameState !== "PLAYING") return;

    this.rainSplashCooldown -= delta;

    if (this.rainSplashCooldown > 0) return;

    const quantity = this.gameSpeed > 500 ? 3 : 1;

    for (let i = 0; i < quantity; i++) {
      this.spawnRainSplash();
    }

    this.rainSplashCooldown = this.gameSpeed > 500 ? 80 : 140;
  }

  createForeground() {
    this.foregroundPool = [];
    this.foregroundCooldown = 0;
  }

  spawnForegroundElement() {
    const cam = this.cameras.main;

    const type = Phaser.Math.Between(0, 2);
    const x = cam.scrollX + this.scale.width + 120;

    let element;

    if (type === 0) {
      // cabo
      element = this.add.rectangle(
        x,
        Phaser.Math.Between(110, 230),
        Phaser.Math.Between(180, 360),
        3,
        0x000000,
        0.35,
      );
      element.rotation = Phaser.Math.FloatBetween(-0.12, 0.12);
    } else if (type === 1) {
      // antena
      element = this.add.rectangle(
        x,
        Phaser.Math.Between(130, 260),
        4,
        Phaser.Math.Between(50, 110),
        0x000000,
        0.42,
      );
    } else {
      // placa/estrutura
      element = this.add.rectangle(
        x,
        Phaser.Math.Between(160, 300),
        Phaser.Math.Between(40, 90),
        Phaser.Math.Between(16, 34),
        0x000000,
        0.35,
      );
    }

    element.setDepth(980);
    element.scrollSpeed = Phaser.Math.FloatBetween(1.15, 1.45);

    this.foregroundPool.push(element);
  }

  updateForeground(delta) {
    if (this.gameState !== "PLAYING") return;

    this.foregroundCooldown -= delta;

    if (this.foregroundCooldown <= 0) {
      this.spawnForegroundElement();
      this.foregroundCooldown = Phaser.Math.Between(80, 240);
    }

    const camX = this.cameras.main.scrollX;

    this.foregroundPool = this.foregroundPool.filter((element) => {
      element.x -= this.gameSpeed * 0.018 * element.scrollSpeed;

      if (element.x < camX - 200) {
        element.destroy();
        return false;
      }

      return true;
    });
  }

  updateMissionHud() {
    const lines = this.missions.map((mission) => {
      const icon = mission.completed ? "✓" : "□";

      if (mission.target) {
        return `${icon} ${mission.title} ${mission.getProgress()}/${mission.target}`;
      }

      return `${icon} ${mission.title}`;
    });

    this.missionText.setText(lines.join("\n"));
  }

  updateMissions() {
    for (const mission of this.missions) {
      if (!mission.completed && mission.check()) {
        mission.completed = true;
        this.saveCompletedMission(mission.id);
        this.showMissionComplete(mission.title);
      }
    }

    this.updateMissionHud();
  }

  showMissionComplete(title) {
    const text = this.add
      .text(
        this.cameras.main.scrollX + this.scale.width / 2,
        160,
        `MISSION COMPLETE\n${title}`,
        {
          fontFamily: "Arial",
          fontSize: "26px",
          color: "#f2c94c",
          align: "center",
          fontStyle: "bold",
        },
      )
      .setOrigin(0.5);

    text.setDepth(1100);
    text.setShadow(0, 0, "#f2c94c", 10);

    this.tweens.add({
      targets: text,
      alpha: 0,
      y: text.y - 40,
      duration: 1200,
      ease: "Quad.Out",
      onComplete: () => text.destroy(),
    });
  }

  updateNearMiss(delta) {
    if (this.gameState !== "PLAYING") return;

    this.nearMissCooldown -= delta;

    if (this.nearMissCooldown > 0) return;

    const player = this.player.sprite;

    for (const obstacle of this.obstacleManager.pool) {
      const dx = Math.abs(player.x - obstacle.x);
      const dy = Math.abs(player.y - obstacle.y);

      const closeX = dx < 42;
      const closeY = dy < 70;
      const alreadyPassed = player.x > obstacle.x;

      if (alreadyPassed && closeX && closeY) {
        this.nearMissCooldown = this.nearMissCooldownTime;
        this.addSkillBonus("NEAR MISS", this.nearMissBonus);
        break;
      }
    }
  }

  loadCompletedMissions() {
    const saved = window.localStorage.getItem("runner-br-completed-missions");

    if (!saved) return [];

    try {
      const parsed = JSON.parse(saved);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  saveCompletedMission(missionId) {
    const completed = this.loadCompletedMissions();

    if (!completed.includes(missionId)) {
      completed.push(missionId);
    }

    window.localStorage.setItem(
      "runner-br-completed-missions",
      JSON.stringify(completed),
    );
  }

  addSkillBonus(label, points) {
    if (label === "NEAR MISS") {
      this.missionStats.nearMisses += 1;
    }

    this.skillBonusScore += points * this.combo;

    const text = this.add
      .text(
        this.cameras.main.scrollX + this.scale.width / 2,
        190,
        `${label}\n+${points * this.combo}`,
        {
          fontFamily: "Arial",
          fontSize: "26px",
          color: "#00f5d4",
          align: "center",
          fontStyle: "bold",
        },
      )
      .setOrigin(0.5);

    text.setDepth(1100);
    text.setShadow(0, 0, "#00f5d4", 10);

    this.tweens.add({
      targets: text,
      alpha: 0,
      y: text.y - 45,
      duration: 850,
      ease: "Quad.Out",
      onComplete: () => text.destroy(),
    });
  }

  getMissionPool() {
    return [
      {
        id: "score-3000",
        title: "SCORE 3000",
        getProgress: () => Math.min(this.currentScore, 3000),
        target: 3000,
        check: () => this.currentScore >= 3000,
      },
      {
        id: "near-miss-5",
        title: "NEAR MISS",
        getProgress: () => this.missionStats.nearMisses,
        target: 5,
        check: () => this.missionStats.nearMisses >= 5,
      },
      {
        id: "combo-x4",
        title: "REACH COMBO x4",
        getProgress: () => this.missionStats.maxComboReached,
        target: 4,
        check: () => this.missionStats.maxComboReached >= 4,
      },
      {
        id: "survive-1500",
        title: "SURVIVE 1500m",
        getProgress: () => Math.min(this.distance || 0, 1500),
        target: 1500,
        check: () => (this.distance || 0) >= 1500,
      },
    ];
  }

  createSessionMissions() {
    const pool = this.getMissionPool();
    const shuffled = Phaser.Utils.Array.Shuffle(pool);

    return shuffled.slice(0, 3).map((mission) => ({
      ...mission,
      completed: this.completedMissionIds.includes(mission.id),
    }));
  }

  getRunRankColor(rank) {
    switch (rank) {
        case 'S+':
        return '#ff2bd6'
        case 'S':
        return '#00f5d4'
        case 'A':
        return '#f2c94c'
        case 'B':
        return '#ffffff'
        default:
        return '#b8b8b8'
    }
  }

  getRunRank(score) {
    if (score >= 8000) return 'S+'
    if (score >= 5000) return 'S'
    if (score >= 3000) return 'A'
    if (score >= 1500) return 'B'
    return 'C'
  }

loadRunHistory() {
  const saved = window.localStorage.getItem('runner-br-run-history')

  if (!saved) return []

  try {
    const parsed = JSON.parse(saved)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

saveRunHistory(history) {
  window.localStorage.setItem(
    'runner-br-run-history',
    JSON.stringify(history.slice(0, 10))
  )
}

saveCurrentRun() {
  const history = this.loadRunHistory()

  const run = {
    name: this.playerName,
    score: this.currentScore,
    distance: this.distance || 0,
    rank: this.getRunRank(this.currentScore),
    date: new Date().toISOString()
  }

  history.unshift(run)

  history.sort((a, b) => b.score - a.score)

  this.saveRunHistory(history)
}

createLeaderboardUI() {
  const history = this.loadRunHistory()
  const centerX = this.scale.width / 2

  const topRuns = history.slice(0, 5)

const lines = topRuns.length
  ? topRuns.map((run, index) => {
      return `${index + 1}. ${run.name || '---'}  ${run.score} pts  |  ${run.rank}`
    })
  : ['NO RUNS YET']

  this.leaderboardTitle = this.add.text(centerX, 470, 'LOCAL LEADERBOARD', {
    fontFamily: 'Arial',
    fontSize: '18px',
    color: '#00f5d4',
    fontStyle: 'bold'
  }).setOrigin(0.5).setScrollFactor(0)

  this.leaderboardText = this.add.text(centerX, 500, lines.join('\n'), {
    fontFamily: 'Arial',
    fontSize: '16px',
    color: '#ffffff',
    align: 'center'
  }).setOrigin(0.5, 0).setScrollFactor(0)

  this.leaderboardTitle.setDepth(1000)
  this.leaderboardText.setDepth(1000)

  this.leaderboardTitle.setShadow(0, 0, '#00f5d4', 8)
  this.leaderboardText.setShadow(0, 0, '#ffffff', 5)
}

changePlayerName() {
  const name = window.prompt('Nome do jogador:', this.playerName)

  if (!name) return

  this.playerName = name.trim().toUpperCase().slice(0, 10) || 'MOTOBOY'
  this.savePlayerName(this.playerName)

  if (this.playerNameText) {
    this.playerNameText.setText(`PLAYER: ${this.playerName}`)
  }
}

  create() {
    this.physics.world.timeScale = 1;
    this.baseGameSpeed = 320;
    this.gameSpeed = 0;
    this.maxGameSpeed = 620;
    this.speedIncreaseRate = 0.025;

    this.gameState = "MENU";
    this.isGameOver = false;
    this.startX = 200;
    this.currentScore = 0;
    this.hasShownNewRecord = false;
    this.highScore = this.loadHighScore();
    this.speedLineCooldown = 0;
    this.atmosphereEventCooldown = Phaser.Math.Between(8000, 14000);

    this.jumpKey = this.input.keyboard.addKey(
      Phaser.Input.Keyboard.KeyCodes.SPACE,
    );
    this.restartKey = this.input.keyboard.addKey(
      Phaser.Input.Keyboard.KeyCodes.R,
    );

    this.createPlayerAnimations();

    this.trailCooldown = 0;
    this.trailInterval = 35;

    this.createDustTexture();

    this.obstacleManager = new ObstacleManager(this);
    this.platformManager = new PlatformManager(this, this.obstacleManager);
    this.backgroundManager = new BackgroundManager(this);

    this.backgroundManager.create();
    this.createVisualOverlay();
    this.createRain();
    this.createFog();
    this.createForeground();

    this.platformManager.spawnPlatform(0, 650, 500, 140, false);
    this.platformManager.spawnPlatform(650, 620, 320, 140, false);
    this.platformManager.spawnPlatform(1120, 650, 460, 140, false);
    this.rainSplashCooldown = 0;
    this.combo = 1;
    this.comboTimer = 0;
    this.comboInterval = 2500;
    this.maxCombo = 5;
    this.nearMissBonus = 50;
    this.nearMissCooldown = 0;
    this.nearMissCooldownTime = 600;
    this.skillBonusScore = 0;
    this.player = new Player(this, 200, 520);
this.nameKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.N)
    this.physics.add.collider(this.player.sprite, this.platformManager.group);

    this.physics.add.collider(
      this.player.sprite,
      this.obstacleManager.group,
      () => this.gameOver(),
      null,
      this,
    );

    this.cameras.main.startFollow(
      this.player.sprite,
      true,
      0.06,
      0.04,
      -this.cameraTargetXOffset,
      this.currentCameraYOffset,
    );
    this.cameras.main.setDeadzone(180, 160);
    this.cameraTargetXOffset = 260;
    this.cameraTargetYOffset = -40;
    this.currentCameraYOffset = 0;

    this.distanceText = this.add
      .text(24, 24, "DISTANCE\n0 m", {
        fontFamily: "Arial",
        fontSize: "28px",
        color: "#ffffff",
        fontStyle: "bold",
        align: "left",
      })
      .setScrollFactor(0);

    this.speedText = this.add
      .text(24, 94, "SPEED\n0", {
        fontFamily: "Arial",
        fontSize: "18px",
        color: "#b8b8b8",
        align: "left",
      })
      .setScrollFactor(0);

    this.highScoreText = this.add
      .text(24, 144, `BEST\n${this.highScore} m`, {
        fontFamily: "Arial",
        fontSize: "18px",
        color: "#f2c94c",
        align: "left",
      })
      .setScrollFactor(0);

    this.distanceText.setDepth(1000);
    this.speedText.setDepth(1000);
    this.highScoreText.setDepth(1000);

    this.distanceText.setShadow(0, 0, "#ffffff", 8);
    this.speedText.setShadow(0, 0, "#00f5d4", 6);
    this.highScoreText.setShadow(0, 0, "#f2c94c", 8);

    this.distanceText.setVisible(false);
    this.speedText.setVisible(false);
    this.highScoreText.setVisible(false);

    this.comboText = this.add
      .text(24, 270, "COMBO\nx1", {
        fontFamily: "Arial",
        fontSize: "20px",
        color: "#ff2bd6",
        align: "left",
        fontStyle: "bold",
      })
      .setScrollFactor(0);

    this.comboText.setDepth(1000);
    this.comboText.setShadow(0, 0, "#ff2bd6", 8);
    this.comboText.setVisible(false);

    this.dustEmitter = this.add.particles(0, 0, "dust", {
      speed: { min: -100, max: 100 },
      angle: { min: 200, max: 340 },
      scale: { start: 0.6, end: 0 },
      lifespan: 300,
      gravityY: 300,
      frequency: -1,
      quantity: 3,
    });

    this.missionStats = {
      nearMisses: 0,
      maxComboReached: 1,
    };

    this.completedMissionIds = this.loadCompletedMissions();

    this.completedMissionIds = this.loadCompletedMissions();

    this.missionStats = {
      nearMisses: 0,
      maxComboReached: 1,
    };

    this.missions = this.createSessionMissions();

    this.missionText = this.add
      .text(24, 200, "", {
        fontFamily: "Arial",
        fontSize: "18px",
        color: "#00f5d4",
        align: "left",
      })
      .setScrollFactor(0);

    this.missionText.setDepth(1000);
    this.missionText.setShadow(0, 0, "#00f5d4", 6);
    this.missionText.setVisible(false);
    this.updateMissionHud();
    this.createStartScreen();
    this.playerName = this.loadPlayerName()

// IDLE
this.anims.create({
  key: 'hero-idle',
  frames: this.anims.generateFrameNumbers('hero', { start: 0, end: 5 }),
  frameRate: 6,
  repeat: -1
});

// RUN
this.anims.create({
  key: 'hero-run',
  frames: this.anims.generateFrameNumbers('hero', { start: 8, end: 14 }),
  frameRate: 12,
  repeat: -1
});

// JUMP
this.anims.create({
  key: 'hero-jump',
  frames: this.anims.generateFrameNumbers('hero', { start: 16, end: 17 }),
  frameRate: 8
});

// FALL
this.anims.create({
  key: 'hero-fall',
  frames: this.anims.generateFrameNumbers('hero', { start: 24, end: 25 }),
  frameRate: 8
});
  }

  updateCombo(delta) {
    if (this.gameState !== "PLAYING") return;

    this.comboTimer += delta;

    if (this.comboTimer >= this.comboInterval) {
      this.comboTimer = 0;
      this.combo = Math.min(this.combo + 1, this.maxCombo);

      this.missionStats.maxComboReached = Math.max(
        this.missionStats.maxComboReached,
        this.combo,
      );

      this.comboText.setText(`COMBO\nx${this.combo}`);
      this.showComboPulse();
    }
  }

  showComboPulse() {
    this.tweens.killTweensOf(this.comboText);

    this.comboText.setScale(1.25);

    this.tweens.add({
      targets: this.comboText,
      scaleX: 1,
      scaleY: 1,
      duration: 180,
      ease: "Back.Out",
    });
  }

  loadHighScore() {
    const saved = window.localStorage.getItem("runner-br-highscore");
    const parsed = Number(saved);
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
  }

  saveHighScore(score) {
    window.localStorage.setItem("runner-br-highscore", String(score));
  }

  createStartScreen() {
    const centerX = this.scale.width / 2;
    const centerY = this.scale.height / 2;

    this.titleText = this.add
      .text(centerX, centerY - 100, "RUNNER BR", {
        fontSize: "64px",
        color: "#f2c94c",
      })
      .setOrigin(0.5)
      .setScrollFactor(0);
    this.titleText.setColor("#f2c94c");
    this.titleText.setShadow(0, 0, "#f2c94c", 14);

    this.tweens.add({
      targets: this.titleText,
      alpha: 0.72,
      duration: 1200,
      yoyo: true,
      repeat: -1,
      ease: "Sine.easeInOut",
    });

    this.bestMenuText = this.add
      .text(centerX, centerY - 20, `BEST ${this.highScore} m`, {
        fontSize: "24px",
        color: "#cccccc",
      })
      .setOrigin(0.5)
      .setScrollFactor(0);
    this.bestMenuText.setColor("#f2c94c");
    this.bestMenuText.setShadow(0, 0, "#f2c94c", 6);
    this.startText = this.add
      .text(centerX, centerY + 40, "Press SPACE or CLICK", {
        fontSize: "28px",
        color: "#cccccc",
      })
      .setOrigin(0.5)
      .setScrollFactor(0);
    this.startText.setColor("#00f5d4");
    this.startText.setShadow(0, 0, "#00f5d4", 10);
    this.titleText.setDepth(1000);
    this.bestMenuText.setDepth(1000);
    this.startText.setDepth(1000);
    this.createLeaderboardUI()

    this.titleText.setShadow(2, 2, "#000000", 6);
    this.bestMenuText.setShadow(2, 2, "#000000", 4);
    this.startText.setShadow(2, 2, "#000000", 4);

    this.tweens.add({
      targets: this.startText,
      alpha: 0.2,
      duration: 800,
      yoyo: true,
      repeat: -1,
    });

    this.playerNameText = this.add.text(
  this.scale.width / 2,
  120,
  `PLAYER: ${this.playerName}`,
  {
    fontFamily: 'Arial',
    fontSize: '18px',
    color: '#00f5d4'
  }
).setOrigin(0.5).setScrollFactor(0)

this.playerNameText.setDepth(1000)
this.playerNameText.setShadow(0, 0, '#00f5d4', 8)

this.nameHintText = this.add.text(
  this.scale.width / 2,
  145,
  'PRESS N TO CHANGE NAME',
  {
    fontFamily: 'Arial',
    fontSize: '14px',
    color: '#b8b8b8'
  }
).setOrigin(0.5).setScrollFactor(0)

this.nameHintText.setDepth(1000)

  }

  startGame() {
    this.missionText.setVisible(true);
    this.gameSpeed = this.baseGameSpeed;
    this.startText.setText("Starting...");
    this.comboText.setVisible(true);
    this.cameras.main.fadeOut(200);

    this.time.delayedCall(200, () => {
      this.cameras.main.fadeIn(300);

      this.gameState = "PLAYING";
      this.gameSpeed = this.baseGameSpeed;

      this.distanceText.setVisible(true);
      this.speedText.setVisible(true);
      this.highScoreText.setVisible(true);
if (this.playerNameText) this.playerNameText.destroy()
    if (this.nameHintText) this.nameHintText.destroy()  
      this.titleText.destroy();
      this.startText.destroy();
      this.bestMenuText.destroy();
      if (this.leaderboardTitle) this.leaderboardTitle.destroy()
      if (this.leaderboardText) this.leaderboardText.destroy()
    });
  }

showRunHistoryOnGameOver(centerX) {
  const history = this.loadRunHistory().slice(0, 3)

const lines = history.map((run, index) => {
  return `${index + 1}. ${run.name || '---'}  ${run.score} pts | ${run.rank}`
})

  this.runHistoryText = this.add.text(
    centerX,
    495,
    lines.join('\n'),
    {
      fontFamily: 'Arial',
      fontSize: '16px',
      color: '#b8b8b8',
      align: 'center'
    }
  ).setOrigin(0.5)

  this.runHistoryText.setDepth(1000)
  this.runHistoryText.setShadow(0, 0, '#000000', 5)
}

  createDustTexture() {
    const g = this.add.graphics();
    g.fillStyle(0xffe8c4, 1);
    g.fillCircle(4, 4, 4);
    g.generateTexture("dust", 8, 8);
    g.destroy();
  }

  spawnPlayerTrail() {
    const sprite = this.player.sprite;

    const trail = this.add.rectangle(
      sprite.x,
      sprite.y,
      20,
      42,
      0x000000,
      0.12,
    );

    trail.setDepth(30);

    this.tweens.add({
      targets: trail,
      alpha: 0,
      x: trail.x - 12,
      scaleX: 0.9,
      scaleY: 0.96,
      duration: 140,
      ease: "Quad.Out",
      onComplete: () => trail.destroy(),
    });
  }

  updatePlayerTrail(delta) {
    this.trailCooldown -= delta;

    const speed = this.player.body.velocity.x;
    const vertical = Math.abs(this.player.body.velocity.y);
    const onGround = this.player.isOnGround();

    const shouldTrail = speed > 360 || (!onGround && vertical > 120);

    if (!shouldTrail || this.trailCooldown > 0) return;

    this.spawnPlayerTrail();
    this.trailCooldown = onGround
      ? this.trailInterval
      : this.trailInterval * 0.7;
  }

  createPlayerAnimations() {
    if (!this.anims.exists("player-run")) {
      this.anims.create({
        key: "player-run",
        frames: this.anims.generateFrameNumbers("player", { start: 0, end: 7 }),
        frameRate: 10,
        repeat: -1,
      });
    }

    if (!this.anims.exists("player-jump")) {
      this.anims.create({
        key: "player-jump",
        frames: [{ key: "player", frame: 8 }],
      });
    }

    if (!this.anims.exists("player-fall")) {
      this.anims.create({
        key: "player-fall",
        frames: [{ key: "player", frame: 9 }],
      });
    }

    if (!this.anims.exists("player-dead")) {
      this.anims.create({
        key: "player-dead",
        frames: [{ key: "player", frame: 10 }],
      });
    }
  }

  updateScore() {
    const rawDistance = Math.max(
      0,
      Math.floor((this.player.sprite.x - this.startX) / 10),
    );
    this.currentScore =
      Math.floor(rawDistance * this.combo) + this.skillBonusScore;
    this.distanceText.setText(`SCORE\n${this.currentScore}`);

    if (this.currentScore > this.highScore) {
      this.highScore = this.currentScore;
      this.saveHighScore(this.highScore);
      this.highScoreText.setText(`BEST\n${this.highScore} m`);

      if (!this.hasShownNewRecord) {
        this.showNewRecord();
        this.hasShownNewRecord = true;
      }
    } else {
      this.highScoreText.setText(`BEST\n${this.highScore} m`);
    }
  }

  restartGame() {
    this.cameras.main.fadeOut(180, 0, 0, 0);

    this.time.delayedCall(180, () => {
      this.physics.world.timeScale = 1;
      this.scene.restart();
    });
  }

  gameOver() {
    if (this.isGameOver) return;

    this.isGameOver = true;
    this.gameState = "GAME_OVER";

    this.player.body.setVelocity(0, 0);
    this.player.flattenOnDeath();
    this.saveCurrentRun()

    this.cameras.main.shake(160, 0.008);
    this.cameras.main.flash(140, 255, 43, 214);

    this.combo = 1;
    this.comboTimer = 0;

    this.physics.world.timeScale = 0.55;

    this.time.delayedCall(120, () => {
      this.physics.world.timeScale = 1;
    });

    const centerX = this.cameras.main.scrollX + this.scale.width / 2;

    this.gameOverTitle = this.add
      .text(centerX, 210, "SIGNAL LOST", {
        fontFamily: "Arial",
        fontSize: "64px",
        color: "#00f5d4",
        fontStyle: "bold",
      })
      .setOrigin(0.5);

    this.gameOverScore = this.add
      .text(centerX, 295, `DISTANCE ${this.currentScore} m`, {
        fontFamily: "Arial",
        fontSize: "28px",
        color: "#ffffff",
      })
      .setOrigin(0.5);

    const rank = this.getRunRank(this.currentScore)
    const rankColor = this.getRunRankColor(rank)

    this.gameOverBest = this.add
      .text(centerX, 335, `BEST ${this.highScore} m`, {
        fontFamily: "Arial",
        fontSize: "24px",
        color: "#f2c94c",
      })
      .setOrigin(0.5);

    this.gameOverRestart = this.add
      .text(centerX, 570, "PRESS R TO REBOOT", {
        fontFamily: "Arial",
        fontSize: "22px",
        color: "#00f5d4",
      })
      .setOrigin(0.5);

    this.gameOverTitle.setDepth(1000);
    this.gameOverScore.setDepth(1000);
    this.gameOverBest.setDepth(1000);
    this.gameOverRestart.setDepth(1000);

    this.gameOverTitle.setShadow(2, 2, "#000000", 6);
    this.gameOverScore.setShadow(2, 2, "#000000", 4);
    this.gameOverBest.setShadow(2, 2, "#000000", 4);
    this.gameOverRestart.setShadow(2, 2, "#000000", 4);
    this.gameOverTitle.setShadow(0, 0, "#ff2bd6", 14);
    this.gameOverRestart.setShadow(0, 0, "#00f5d4", 10);

this.gameOverRank = this.add.text(centerX, 375, `RANK ${rank}`, {
  fontFamily: 'Arial',
  fontSize: '36px',
  color: rankColor,
  fontStyle: 'bold'
}).setOrigin(0.5)

this.gameOverRank.setDepth(1000)
this.gameOverRank.setShadow(0, 0, rankColor, 14)

this.tweens.add({
  targets: this.gameOverRank,
  scaleX: 1.15,
  scaleY: 1.15,
  duration: 700,
  yoyo: true,
  repeat: -1,
  ease: 'Sine.easeInOut'
})

    this.tweens.add({
      targets: this.gameOverRestart,
      alpha: 0.25,
      duration: 750,
      yoyo: true,
      repeat: -1,
    });

    this.showRunHistoryOnGameOver(centerX)
  }

  showNewRecord() {
    const text = this.add
      .text(
        this.cameras.main.scrollX + this.scale.width / 2,
        120,
        "NEW RECORD!",
        {
          fontSize: "32px",
          color: "#00ff88",
        },
      )
      .setOrigin(0.5);

    this.tweens.add({
      targets: text,
      alpha: 0,
      y: 80,
      duration: 800,
      onComplete: () => text.destroy(),
    });
  }

  getSpeedByScore(score) {
    if (score < 300) return 320;
    if (score < 800) return 380;
    if (score < 1500) return 460;
    return 540;
  }

  updateAtmosphereEvents(delta) {
    if (this.gameState !== "PLAYING") return;

    this.atmosphereEventCooldown -= delta;

    if (this.atmosphereEventCooldown > 0) return;

    this.triggerAtmosphereEvent();

    this.atmosphereEventCooldown = Phaser.Math.Between(9000, 18000);
  }

  triggerAtmosphereEvent() {
    const eventType = Phaser.Math.Between(0, 2);

    if (eventType === 0) {
      this.neonFlash();
      return;
    }

    if (eventType === 1) {
      this.cameraPulse();
      return;
    }

    this.glitchFlash();
  }

  neonFlash() {
    const flash = this.add.rectangle(
      this.cameras.main.scrollX + this.scale.width / 2,
      this.scale.height / 2,
      this.scale.width,
      this.scale.height,
      0x00f5d4,
      0.12,
    );

    flash.setScrollFactor(0);
    flash.setDepth(950);

    this.tweens.add({
      targets: flash,
      alpha: 0,
      duration: 180,
      ease: "Quad.Out",
      onComplete: () => flash.destroy(),
    });
  }

  cameraPulse() {
    this.cameras.main.shake(90, 0.0018);
  }

  glitchFlash() {
    const glitch = this.add.rectangle(
      this.cameras.main.scrollX + this.scale.width / 2,
      Phaser.Math.Between(80, this.scale.height - 80),
      this.scale.width,
      Phaser.Math.Between(8, 22),
      0xff2bd6,
      0.18,
    );

    glitch.setDepth(950);

    this.tweens.add({
      targets: glitch,
      alpha: 0,
      x: glitch.x + Phaser.Math.Between(-20, 20),
      duration: 120,
      ease: "Linear",
      onComplete: () => glitch.destroy(),
    });
  }

  update(_, delta) {
    if (this.gameState === "MENU") {
      if (
        Phaser.Input.Keyboard.JustDown(this.jumpKey) ||
        this.input.activePointer.isDown
      ) {
        this.startGame();
      }

      if (Phaser.Input.Keyboard.JustDown(this.nameKey)) {
  this.changePlayerName()
}

      return;
    }

    if (this.gameState === "GAME_OVER") {
      if (Phaser.Input.Keyboard.JustDown(this.restartKey)) {
        this.restartGame();
      }
      return;
    }
    this.speedText.setText(`SPEED\n${Math.floor(this.gameSpeed)}`);

    this.player.updateTime(this.time.now);

    if (Phaser.Input.Keyboard.JustDown(this.jumpKey)) {
      this.player.bufferJump(this.time.now);
    }

    this.player.tryConsumeJump(this.time.now);

    this.gameSpeed = this.getSpeedByScore(this.currentScore);

    this.player.setRunSpeed(this.gameSpeed);
    this.player.applyJumpCut(this.jumpKey);
    this.player.applyBetterGravity(delta);
    this.player.applyAirControl();
    this.player.applyEdgeForgiveness();

    this.platformManager.generateAhead(
      this.gameSpeed,
      this.baseGameSpeed,
      this.maxGameSpeed,
      this.currentScore,
    );

    this.platformManager.cleanup();
    this.obstacleManager.cleanup();
    this.backgroundManager.update();

    this.player.trackLanding();
    this.player.updateVisual();
    this.updateCameraFeel();

    this.updatePlayerTrail(delta);
    this.updateSpeedLines(delta);
    this.updateRain(delta);
    this.updateRainSplash(delta);
    this.updateFog();
    this.updateForeground(delta);
    this.updateAtmosphereEvents(delta);
    this.updateScore();
    this.updateCombo(delta);
    this.updateNearMiss(delta);
    this.updateMissions();

    this.speedText.setText(`SPEED\n${Math.floor(this.gameSpeed)}`);

    if (this.player.sprite.y > 900) {
      this.gameOver();
    }

    if (this.player.isOnGround()) {
      this.dustEmitter.emitParticleAt(
        this.player.sprite.x - 15,
        this.player.sprite.y,
      );
    }
  }
}
