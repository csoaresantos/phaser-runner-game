import * as Phaser from "phaser";

export default class ObstacleManager {
  constructor(scene) {
    this.scene = scene;
    this.group = scene.physics.add.staticGroup();
    this.pool = [];
  }

  getDifficultyProgress(gameSpeed, baseGameSpeed, maxGameSpeed) {
    return Phaser.Math.Clamp(
      (gameSpeed - baseGameSpeed) / (maxGameSpeed - baseGameSpeed),
      0,
      1,
    );
  }

  createObstacleVisual(x, y, width, height) {
    const type = Phaser.Math.Between(0, 2);

    // Tipo 0: bloco neon perigoso
    if (type === 0) {
      const core = this.scene.add.rectangle(x, y, width, height, 0x0b0b0f);
      const glow = this.scene.add.rectangle(
        x,
        y,
        width + 8,
        height + 8,
        0xff2bd6,
        0.18,
      );
      const top = this.scene.add.rectangle(
        x,
        y - height / 2 + 4,
        width,
        5,
        0xff2bd6,
        0.95,
      );

      glow.setDepth(core.depth - 1);
      top.setDepth(core.depth + 1);

      core.visualChildren = [glow, top];
      return core;
    }

    // Tipo 1: caixa de entrega cyberpunk
    if (type === 1) {
      const box = this.scene.add.rectangle(x, y, width, height, 0x1a1110);
      const tape = this.scene.add.rectangle(x, y, width, 6, 0xf2c94c, 0.95);
      const sideGlow = this.scene.add.rectangle(
        x - width / 2 + 3,
        y,
        4,
        height,
        0xff2bd6,
        0.6,
      );

      tape.setDepth(box.depth + 1);
      sideGlow.setDepth(box.depth + 1);

      box.visualChildren = [tape, sideGlow];
      return box;
    }

    // Tipo 2: barreira urbana neon
    const barrier = this.scene.add.rectangle(x, y, width, height, 0xe8e8e8);
    const stripe = this.scene.add.rectangle(x, y, width, 8, 0x00f5d4, 0.95);
    const warning = this.scene.add.rectangle(
      x,
      y + height / 2 - 5,
      width,
      5,
      0xff2bd6,
      0.9,
    );

    stripe.setDepth(barrier.depth + 1);
    warning.setDepth(barrier.depth + 1);

    barrier.visualChildren = [stripe, warning];
    return barrier;
  }

  maybeSpawnObstacleOnPlatform(platform) {
    const score = this.scene.currentScore || 0;

    if (platform.platformWidth < 360) return;
    if (score < 300) return;

    let spawnChance = 0.15;

    if (score >= 800) {
      spawnChance = 0.25;
    }

    if (score >= 1500) {
      spawnChance = 0.35;
    }

    if (Math.random() > spawnChance) return;

    const obstacleWidth = Phaser.Math.Between(32, 58);
    const obstacleHeight = Phaser.Math.Between(34, 62);

    const safeMargin = 110;
    const minX = platform.leftEdge + safeMargin;
    const maxX = platform.rightEdge - safeMargin - obstacleWidth;

    if (maxX <= minX) return;

    const obstacleX = Phaser.Math.Between(minX, maxX);
    const obstacleY = platform.topY - obstacleHeight / 2;

    const obstacle = this.createObstacleVisual(
      obstacleX + obstacleWidth / 2,
      obstacleY,
      obstacleWidth,
      obstacleHeight,
    );

    this.scene.physics.add.existing(obstacle, true);
    this.group.add(obstacle);

    obstacle.leftEdge = obstacleX;
    obstacle.rightEdge = obstacleX + obstacleWidth;

    this.pool.push(obstacle);
  }

  cleanup() {
    const destroyLine = this.scene.cameras.main.scrollX - 500;

    this.pool = this.pool.filter((obstacle) => {
      if (obstacle.rightEdge < destroyLine) {
        if (obstacle.visualChildren) {
          obstacle.visualChildren.forEach((child) => child.destroy());
        }

        this.group.remove(obstacle);
        obstacle.destroy();
        return false;
      }
      return true;
    });
  }
}
