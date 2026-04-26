import * as Phaser from "phaser";

export default class Player {
  constructor(scene, x, y) {
    this.scene = scene;

    this.coyoteTime = 120;
    this.lastOnGroundTime = 0;

    this.jumpBufferTime = 140;
    this.lastJumpPressedTime = -99999;

    this.wasOnGround = false;
    this.fallStartY = 0;
    this.isFallingTracked = false;

    this.maxFallSpeed = 1450;
    this.jumpVelocity = -880;
    this.jumpCutMultiplier = 0.72;
    this.fallGravityBoost = 42;
    this.riseGravityBoost = 8;
    this.minAirSpeed = 280;
    this.airSpeedBonus = 80;

    // Corpo físico invisível
    this.bodySprite = scene.physics.add.sprite(x, y, null);
    this.bodySprite.setVisible(false);

    this.body = this.bodySprite.body;
    this.body.setSize(20, 42);
    this.body.setOffset(0, 0);
    this.body.setCollideWorldBounds(false);
    this.body.setMaxVelocity(1000, this.maxFallSpeed);

    // Visual do player
    this.container = scene.add.container(x, y);

    this.visualSprite = scene.add.sprite(0, -14, "hero", 8);
    this.visualSprite.setOrigin(0.5, 0.8);
    this.visualSprite.setScale(0.72);
    this.visualSprite.play("hero-run");

    this.container.add(this.visualSprite);
    this.container.setDepth(100);

    this.baseScaleX = 1;
    this.baseScaleY = 1;

    this.currentRunSpeed = 0;
    this.acceleration = 22;

    this.airDrag = 0.985;
    this.airSpeedBoost = 1.015;
    this.edgeForgivenessX = 8;
    this.lastLandingFeedbackTime = -99999;
  }

  applyEdgeForgiveness() {
    if (this.isOnGround()) return;
    if (this.body.velocity.y < 0) return;

    const body = this.body;
    const platforms = this.scene.platformManager.pool;

    for (const platform of platforms) {
      const playerBottom = this.bodySprite.y + body.height / 2;
      const platformTop = platform.topY;

      const closeToTop = Math.abs(playerBottom - platformTop) <= 10;
      const nearLeftEdge =
        this.bodySprite.x > platform.leftEdge - this.edgeForgivenessX &&
        this.bodySprite.x < platform.leftEdge;

      const nearRightEdge =
        this.bodySprite.x < platform.rightEdge + this.edgeForgivenessX &&
        this.bodySprite.x > platform.rightEdge;

      if (closeToTop && (nearLeftEdge || nearRightEdge)) {
        this.bodySprite.x = Phaser.Math.Clamp(
          this.bodySprite.x,
          platform.leftEdge + 2,
          platform.rightEdge - 2,
        );

        this.body.setVelocityY(0);
        return;
      }
    }
  }

  applyAirControl() {
    if (this.isOnGround()) return;

    if (this.body.velocity.y < 0) {
      this.currentRunSpeed *= this.airSpeedBoost;
    }

    if (this.body.velocity.y > 0) {
      this.currentRunSpeed *= this.airDrag;
    }

    this.currentRunSpeed = Phaser.Math.Clamp(
      this.currentRunSpeed,
      this.minAirSpeed,
      this.scene.maxGameSpeed + this.airSpeedBonus,
    );

    this.body.setVelocityX(this.currentRunSpeed);
  }

  get sprite() {
    return this.bodySprite;
  }

  isOnGround() {
    return this.body.blocked.down || this.body.touching.down;
  }

  updateTime(now) {
    if (this.isOnGround()) {
      this.lastOnGroundTime = now;
    }
  }

  bufferJump(now) {
    this.lastJumpPressedTime = now;
  }

  tryConsumeJump(now) {
    const jumpBuffered = now - this.lastJumpPressedTime <= this.jumpBufferTime;
    const canUseCoyote = now - this.lastOnGroundTime <= this.coyoteTime;

    if (jumpBuffered && canUseCoyote) {
      this.body.setVelocityY(this.jumpVelocity);
      this.lastJumpPressedTime = -99999;
      this.lastOnGroundTime = -99999;
      return true;
    }

    return false;
  }

  setRunSpeed(targetSpeed) {
    this.currentRunSpeed = Phaser.Math.Linear(
      this.currentRunSpeed,
      targetSpeed,
      0.08,
    );

    this.body.setVelocityX(this.currentRunSpeed);
  }

  applyJumpCut(jumpKey) {
    if (this.body.velocity.y < 0 && !jumpKey.isDown) {
      this.body.setVelocityY(this.body.velocity.y * this.jumpCutMultiplier);
    }
  }

  applyBetterGravity(delta) {
    const dt = delta / 16.6667;

    if (this.body.velocity.y > 0) {
      this.body.velocity.y += this.fallGravityBoost * dt;
    }

    if (this.body.velocity.y < 0) {
      this.body.velocity.y += this.riseGravityBoost * dt;
    }

    if (this.body.velocity.y > this.maxFallSpeed) {
      this.body.setVelocityY(this.maxFallSpeed);
    }
  }

  trackLanding() {
    const onGround = this.isOnGround();

    if (!onGround && this.body.velocity.y > 0 && !this.isFallingTracked) {
      this.isFallingTracked = true;
      this.fallStartY = this.bodySprite.y;
    }

    if (onGround && !this.wasOnGround) {
      let impactStrength = 1;

      if (this.isFallingTracked) {
        const fallDistance = Math.abs(this.bodySprite.y - this.fallStartY);
        impactStrength = Phaser.Math.Clamp(fallDistance / 120, 1, 2.4);
      }

      this.playLandingFeedback(impactStrength);
      this.isFallingTracked = false;
    }

    if (onGround && this.body.velocity.y <= 0) {
      this.isFallingTracked = false;
    }

    this.wasOnGround = onGround;
  }

  playLandingFeedback(impactStrength = 1) {
    if (this.scene.time.now - this.lastLandingFeedbackTime < 120) return;
    this.lastLandingFeedbackTime = this.scene.time.now;

    const shakeIntensity = Phaser.Math.Clamp(
      0.0032 * impactStrength,
      0.003,
      0.009,
    );

    const shakeDuration = Phaser.Math.Clamp(70 * impactStrength, 70, 130);

    this.scene.cameras.main.shake(shakeDuration, shakeIntensity);

    if (impactStrength > 1.7) {
      this.scene.physics.world.timeScale = 0.88;

      this.scene.time.delayedCall(70, () => {
        this.scene.physics.world.timeScale = 1;
      });
    }

    this.scene.tweens.killTweensOf(this.container);

    this.container.setScale(
      this.baseScaleX * (1.08 + impactStrength * 0.03),
      this.baseScaleY * (0.92 - impactStrength * 0.03),
    );

    this.scene.tweens.add({
      targets: this.container,
      scaleX: this.baseScaleX,
      scaleY: this.baseScaleY,
      duration: 110,
      ease: "Quad.Out",
    });

    if (this.scene.dustEmitter) {
      this.scene.dustEmitter.emitParticleAt(
        this.bodySprite.x,
        this.bodySprite.y,
        8,
      );
    }
  }

  updateAnimation() {
    if (!this.visualSprite) return;

    if (!this.isOnGround()) {
      if (this.body.velocity.y < 0) {
        this.visualSprite.play("hero-jump", true);
      } else {
        this.visualSprite.play("hero-fall", true);
      }

      return;
    }

    this.visualSprite.play("hero-run", true);
  }

  updateVisual() {
    this.container.x = this.bodySprite.x;
    this.container.y = this.bodySprite.y;

    this.updateAnimation();

    const t = this.scene.time.now * 0.016;

    if (this.isOnGround()) {
      const bob = Math.sin(t) * 2;
      this.visualSprite.y = -14 + bob;
      this.container.rotation *= 0.82;
    } else {
      this.visualSprite.y = -14;

      this.container.rotation = Phaser.Math.Clamp(
        this.body.velocity.y * 0.0014,
        -0.32,
        0.32,
      );
    }
  }

  flattenOnDeath() {
    this.currentRunSpeed = 0;
    this.scene.tweens.killTweensOf(this.container);
    this.container.setScale(this.baseScaleX * 1.18, this.baseScaleY * 0.78);

    if (this.visualSprite) {
      this.visualSprite.stop();
    }
  }
}