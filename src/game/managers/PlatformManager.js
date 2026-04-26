import * as Phaser from "phaser";

export default class PlatformManager {
  constructor(scene, obstacleManager) {
    this.scene = scene;
    this.obstacleManager = obstacleManager;

    this.group = scene.physics.add.staticGroup();
    this.pool = [];

    this.lastPlatformRightEdge = 0;
    this.lastPlatformY = 650;

    this.platformsSinceRest = 0;
    this.restEvery = 7;

    this.currentPattern = null;
    this.patternStepsRemaining = 0;
  }

  chooseNextPattern(score) {
    if (score < 300) {
      return this.weightedPick([
        { key: "FLAT_RUN", w: 4 },
        { key: "SHORT_HOPS", w: 2 },
      ]);
    }

    if (score < 800) {
      return this.weightedPick([
        { key: "FLAT_RUN", w: 2 },
        { key: "SHORT_HOPS", w: 3 },
        { key: "STAIRS_UP", w: 2 },
        { key: "STAIRS_DOWN", w: 2 },
      ]);
    }

    if (score < 1500) {
      return this.weightedPick([
        { key: "SHORT_HOPS", w: 3 },
        { key: "STAIRS_UP", w: 2 },
        { key: "STAIRS_DOWN", w: 2 },
        { key: "LONG_JUMP", w: 2 },
        { key: "OBSTACLE_RUN", w: 2 },
      ]);
    }

    return this.weightedPick([
      { key: "SHORT_HOPS", w: 3 },
      { key: "LONG_JUMP", w: 3 },
      { key: "OBSTACLE_RUN", w: 3 },
      { key: "STAIRS_UP", w: 2 },
      { key: "STAIRS_DOWN", w: 2 },
    ]);
  }

  weightedPick(list) {
    const total = list.reduce((s, i) => s + i.w, 0);
    let r = Math.random() * total;

    for (const item of list) {
      r -= item.w;
      if (r <= 0) return item.key;
    }

    return list[0].key;
  }

spawnPlatform(x, y, width, height, allowObstacle = true) {
  // 🔴 corpo principal (quase preto → estilo Canabalt)
  const platform = this.scene.add.rectangle(
    x + width / 2,
    y,
    width,
    height,
    0x0f1116
  );

  this.scene.physics.add.existing(platform, true);
  this.group.add(platform);

  const neonColor = Phaser.Math.RND.pick([
  0x00f5d4,
  0xff2bd6,
  0xf2c94c
]);

  // ✨ linha neon principal (topo)
  const topLine = this.scene.add.rectangle(
    x + width / 2,
    y - height / 2 + 3,
    width,
    6,
    neonColor,
    0.9
  );

const wetReflection = this.scene.add.rectangle(
  x + width / 2,
  y - height / 2 + 12,
  width * 0.55,
  3,
  0x00f5d4,
  0.22
)

wetReflection.setDepth(platform.depth + 2)

this.scene.tweens.add({
  targets: wetReflection,
  alpha: 0.08,
  duration: Phaser.Math.Between(900, 1800),
  yoyo: true,
  repeat: -1,
  delay: Phaser.Math.Between(0, 900)
})

if (Math.random() < 0.25) {
  this.scene.tweens.add({
    targets: topLine,
    alpha: 0.45,
    duration: Phaser.Math.Between(700, 1800),
    yoyo: true,
    repeat: -1,
    delay: Phaser.Math.Between(0, 1000)
  })
}


  // ✨ glow (efeito cyberpunk)
  const glow = this.scene.add.rectangle(
    x + width / 2,
    y - height / 2 + 3,
    width,
    14,
    0x00f5d4,
    0.18
  );

  if (glow && Math.random() < 0.35) {
  this.scene.tweens.add({
    targets: glow,
    alpha: 0.05,
    duration: Phaser.Math.Between(800, 2000),
    yoyo: true,
    repeat: -1,
    delay: Phaser.Math.Between(0, 1000)
  })
}

  // 🌑 sombra inferior
  const shadow = this.scene.add.rectangle(
    x + width / 2,
    y + height / 2 - 3,
    width,
    6,
    0x000000,
    0.35
  );

  // profundidade visual
  topLine.setDepth(platform.depth + 2);
  glow.setDepth(platform.depth + 1);
  shadow.setDepth(platform.depth + 1);

  // dados da plataforma
  platform.platformWidth = width;
  platform.platformHeight = height;
  platform.leftEdge = x;
  platform.rightEdge = x + width;
  platform.topY = y - height / 2;

platform.visualChildren = [topLine, glow, wetReflection, shadow]

  this.pool.push(platform);

  this.lastPlatformRightEdge = x + width;
  this.lastPlatformY = y;

  if (allowObstacle && this.obstacleManager) {
    this.obstacleManager.maybeSpawnObstacleOnPlatform(platform);
  }

  return platform;
}

  getDifficultySettings(score) {
    if (score < 300) {
      return {
        name: "EASY",
        minGap: 110,
        maxGap: 170,
        minWidth: 420,
        maxWidth: 620,
        maxYOffset: 25,
        minY: 560,
        maxY: 680,
        allowObstacles: false,
      };
    }

    if (score < 800) {
      return {
        name: "NORMAL",
        minGap: 130,
        maxGap: 210,
        minWidth: 340,
        maxWidth: 560,
        maxYOffset: 40,
        minY: 540,
        maxY: 680,
        allowObstacles: true,
      };
    }

    if (score < 1500) {
      return {
        name: "HARD",
        minGap: 150,
        maxGap: 250,
        minWidth: 300,
        maxWidth: 500,
        maxYOffset: 55,
        minY: 520,
        maxY: 680,
        allowObstacles: true,
      };
    }

    return {
      name: "EXTREME",
      minGap: 170,
      maxGap: 280,
      minWidth: 260,
      maxWidth: 460,
      maxYOffset: 70,
      minY: 500,
      maxY: 690,
      allowObstacles: true,
    };
  }

  generatePatternStep(pattern, score) {
    switch (pattern) {
      case "FLAT_RUN":
        this.spawnPatternFlat();
        break;

      case "SHORT_HOPS":
        this.spawnPatternShortHops();
        break;

      case "LONG_JUMP":
        this.spawnPatternLongJump();
        break;

      case "STAIRS_UP":
        this.spawnPatternStairs(-1);
        break;

      case "STAIRS_DOWN":
        this.spawnPatternStairs(1);
        break;

      case "OBSTACLE_RUN":
        this.spawnPatternObstacle();
        break;
    }
  }

  spawnPatternFlat() {
    const gap = Phaser.Math.Between(90, 140);
    const width = Phaser.Math.Between(520, 700);

    const newX = this.lastPlatformRightEdge + gap;
    const newY = Phaser.Math.Clamp(this.lastPlatformY, 560, 680);

    this.spawnPlatform(newX, newY, width, 140, false);
  }

  spawnPatternShortHops() {
    const gap = Phaser.Math.Between(110, 180);
    const width = Phaser.Math.Between(320, 480);

    const yOffset = Phaser.Math.Between(-25, 25);
    const newY = Phaser.Math.Clamp(this.lastPlatformY + yOffset, 540, 680);

    const newX = this.lastPlatformRightEdge + gap;

    this.spawnPlatform(newX, newY, width, 140, false);
  }

  spawnPatternLongJump() {
    const gap = Phaser.Math.Between(200, 260);
    const width = Phaser.Math.Between(320, 520);

    const newX = this.lastPlatformRightEdge + gap;
    const newY = Phaser.Math.Clamp(this.lastPlatformY, 540, 680);

    this.spawnPlatform(newX, newY, width, 140, false);
  }

  spawnPatternStairs(direction) {
    const gap = Phaser.Math.Between(120, 160);
    const width = Phaser.Math.Between(320, 480);

    const step = Phaser.Math.Between(20, 40) * direction;
    let newY = this.lastPlatformY + step;

    newY = Phaser.Math.Clamp(newY, 520, 700);

    const newX = this.lastPlatformRightEdge + gap;

    this.spawnPlatform(newX, newY, width, 140, false);
  }

  spawnPatternObstacle() {
    const gap = Phaser.Math.Between(120, 180);
    const width = Phaser.Math.Between(360, 520);

    const newX = this.lastPlatformRightEdge + gap;
    const newY = Phaser.Math.Clamp(this.lastPlatformY, 540, 680);

    this.spawnPlatform(newX, newY, width, 140, true);
  }

  generateAhead(gameSpeed, baseGameSpeed, maxGameSpeed, currentScore = 0) {
    const cameraRightEdge =
      this.scene.cameras.main.scrollX + this.scene.scale.width;
    const generationTarget = cameraRightEdge + 900;

    while (this.lastPlatformRightEdge < generationTarget) {
      if (!this.currentPattern || this.patternStepsRemaining <= 0) {
        this.currentPattern = this.chooseNextPattern(currentScore);
        this.patternStepsRemaining = Phaser.Math.Between(3, 6);
      }

      this.generatePatternStep(this.currentPattern, currentScore);

      this.patternStepsRemaining--;
    }
  }
  cleanup() {
    const destroyLine = this.scene.cameras.main.scrollX - 500;

    this.pool = this.pool.filter((platform) => {
      if (platform.rightEdge < destroyLine) {
        if (platform.visualChildren) {
          platform.visualChildren.forEach((child) => child.destroy());
        }

        if (platform.visualChildren) {
  platform.visualChildren.forEach((child) => {
    this.scene.tweens.killTweensOf(child)
    child.destroy()
  })
}

        this.group.remove(platform);
        platform.destroy();
        return false;
      }
      return true;
    });
  }
}
