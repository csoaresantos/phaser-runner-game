import * as Phaser from "phaser";

export default class BackgroundManager {
  constructor(scene) {
    this.scene = scene;

    this.bgFarPool = [];
    this.bgMidPool = [];

    this.lastBgFarRightEdge = 0;
    this.lastBgMidRightEdge = 0;
  }

  create() {
    // Céu noturno cyberpunk
    this.scene.add
      .rectangle(640, 360, 2000, 1200, 0x0b0f1a)
      .setScrollFactor(0)
      .setDepth(-50);

    // Glow/horizonte urbano
    this.scene.add
      .rectangle(640, 500, 2000, 80, 0x00f5d4, 0.05)
      .setScrollFactor(0)
      .setDepth(-45);

    // Linha do horizonte
    this.scene.add
      .rectangle(0, 500, 2000, 2, 0x00f5d4, 0.35)
      .setOrigin(0, 0)
      .setScrollFactor(0)
      .setDepth(-40);

    this.generateAhead(true);
  }

  getNeonWindowColor(layer) {
    if (layer === "far") {
      return Phaser.Math.RND.pick([0x263044, 0x1f2a3a, 0x253047]);
    }

    return Phaser.Math.RND.pick([
      0x00f5d4, // ciano
      0xff2bd6, // rosa neon
      0xf2c94c, // amarelo
      0x39ff14, // verde neon
      0x3a4a63, // azul acinzentado discreto
    ]);
  }

  spawnBuilding(layer, x, baseY, width, height, color) {
    const rect = this.scene.add.rectangle(
      x + width / 2,
      baseY - height / 2,
      width,
      height,
      color
    );

    rect.leftEdge = x;
    rect.rightEdge = x + width;
    rect.baseCenterX = x + width / 2;
    rect.visualChildren = [];

    // Borda superior sutil, dá cara de prédio/plataforma no skyline
    const roofGlowAlpha = layer === "far" ? 0.08 : 0.18;
    const roofGlowColor = layer === "far" ? 0x334155 : 0x00f5d4;

    const roofGlow = this.scene.add.rectangle(
      x + width / 2,
      baseY - height + 4,
      width,
      3,
      roofGlowColor,
      roofGlowAlpha
    );

    roofGlow.setDepth(rect.depth + 1);
    rect.visualChildren.push(roofGlow);

    // Janelas em linhas neon
    const rows = Phaser.Math.Between(layer === "far" ? 2 : 3, layer === "far" ? 4 : 6);

    for (let i = 0; i < rows; i++) {
      const wy = baseY - height + 26 + i * Phaser.Math.Between(26, 38);

      if (wy < baseY - 24) {
        const windowWidth = Phaser.Math.Between(
          Math.floor(width * 0.28),
          Math.floor(width * 0.68)
        );

        const windowColor = this.getNeonWindowColor(layer);
        const windowAlpha = layer === "far" ? 0.22 : Phaser.Math.FloatBetween(0.32, 0.62);

        const windows = this.scene.add.rectangle(
          x + width / 2 + Phaser.Math.Between(-Math.floor(width * 0.12), Math.floor(width * 0.12)),
          wy,
          windowWidth,
          4,
          windowColor,
          windowAlpha
        );

        windows.setDepth(rect.depth + 1);
        rect.visualChildren.push(windows);

if (layer === "mid" && Math.random() < 0.35) {
  this.scene.tweens.add({
    targets: windows,
    alpha: Phaser.Math.FloatBetween(0.12, 0.85),
    duration: Phaser.Math.Between(500, 1800),
    yoyo: true,
    repeat: -1,
    delay: Phaser.Math.Between(0, 1200)
  })
}
      }
    }

    // Placa neon ocasional nos prédios médios
    if (layer === "mid" && Math.random() < 0.22) {
      const signColor = Phaser.Math.RND.pick([0xff2bd6, 0x00f5d4, 0xf2c94c]);

      const sign = this.scene.add.rectangle(
        x + width / 2,
        baseY - height + Phaser.Math.Between(45, Math.max(55, height - 50)),
        Math.min(width * 0.55, 80),
        12,
        signColor,
        0.5
      );

      sign.setDepth(rect.depth + 2);
      rect.visualChildren.push(sign);
    }

    if (layer === "far") {
      rect.setDepth(-30);
      rect.visualChildren.forEach((child) => child.setDepth(-29));
      this.bgFarPool.push(rect);
      this.lastBgFarRightEdge = x + width;
    } else {
      rect.setDepth(-20);
      rect.visualChildren.forEach((child) => child.setDepth(-19));
      this.bgMidPool.push(rect);
      this.lastBgMidRightEdge = x + width;
    }

    return rect;
  }

  generateAhead() {
    const cameraRight = this.scene.cameras.main
      ? this.scene.cameras.main.scrollX + this.scene.scale.width
      : this.scene.scale.width;

    const target = cameraRight + 1600;

    while (this.lastBgFarRightEdge < target) {
      const gap = Phaser.Math.Between(8, 34);
      const width = Phaser.Math.Between(130, 280);
      const height = Phaser.Math.Between(130, 300);
      const x = this.lastBgFarRightEdge + gap;

      this.spawnBuilding("far", x, 510, width, height, 0x121827);
    }

    while (this.lastBgMidRightEdge < target) {
      const gap = Phaser.Math.Between(10, 45);
      const width = Phaser.Math.Between(100, 240);
      const height = Phaser.Math.Between(210, 420);
      const x = this.lastBgMidRightEdge + gap;

      this.spawnBuilding("mid", x, 580, width, height, 0x263241);
    }
  }

  update() {
    const camX = this.scene.cameras.main.scrollX;

    this.generateAhead();

    for (const building of this.bgFarPool) {
      const centerX =
        building.leftEdge + (building.rightEdge - building.leftEdge) / 2;

      const offsetX = centerX - camX * 0.18;
      const delta = offsetX - building.x;

      building.x = offsetX;

      if (building.visualChildren) {
        building.visualChildren.forEach((child) => {
          child.x += delta;
        });
      }
    }

    for (const building of this.bgMidPool) {
      const centerX =
        building.leftEdge + (building.rightEdge - building.leftEdge) / 2;

      const offsetX = centerX - camX * 0.38;
      const delta = offsetX - building.x;

      building.x = offsetX;

      if (building.visualChildren) {
        building.visualChildren.forEach((child) => {
          child.x += delta;
        });
      }
    }

    const destroyLine = camX - 900;

    this.bgFarPool = this.bgFarPool.filter((building) => {
      if (building.rightEdge < destroyLine) {
        if (building.visualChildren) {
          building.visualChildren.forEach((child) => child.destroy());
        }

        building.destroy();
        return false;
      }

      return true;
    });

    this.bgMidPool = this.bgMidPool.filter((building) => {
      if (building.rightEdge < destroyLine) {
        if (building.visualChildren) {
          building.visualChildren.forEach((child) => child.destroy());
        }

        building.destroy();
        return false;
      }

      return true;
    });
  }
}