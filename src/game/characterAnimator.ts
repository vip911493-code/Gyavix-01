import * as THREE from 'three';
import { PlayerRig } from './models';
import { getGravityVector, PhysicsState } from './physics';

export type CharacterAnimState =
  | 'idle'
  | 'walk'
  | 'run'
  | 'jump'
  | 'fall'
  | 'land'
  | 'gravitySwitch';

interface PoseTargets {
  pelvisY: number;
  torsoPitch: number;
  torsoYaw: number;
  headPitch: number;
  headRoll: number;
  lShoulderX: number;
  lShoulderZ: number;
  lElbowX: number;
  rShoulderX: number;
  rShoulderZ: number;
  rElbowX: number;
  lHipX: number;
  lKneeX: number;
  rHipX: number;
  rKneeX: number;
  thrusterScale: number;
}

const _pose: PoseTargets = {
  pelvisY: 0.48,
  torsoPitch: 0,
  torsoYaw: 0,
  headPitch: 0,
  headRoll: 0,
  lShoulderX: 0,
  lShoulderZ: 0.1,
  lElbowX: -0.25,
  rShoulderX: 0,
  rShoulderZ: -0.1,
  rElbowX: -0.25,
  lHipX: 0,
  lKneeX: 0,
  rHipX: 0,
  rKneeX: 0,
  thrusterScale: 0.25,
};

export class CharacterAnimator {
  private currentState: CharacterAnimState = 'idle';
  private landTimer = 0;
  private landStrength = 0;
  private switchTimer = 0;
  private cyclePhase = 0;

  // Smoothed joint state for zero-snap transitions
  private pelvisY = 0.48;
  private torsoPitch = 0;
  private torsoYaw = 0;
  private headPitch = 0;
  private headRoll = 0;
  private lShoulderX = 0;
  private lShoulderZ = 0.1;
  private lElbowX = -0.25;
  private rShoulderX = 0;
  private rShoulderZ = -0.1;
  private rElbowX = -0.25;
  private lHipX = 0;
  private lKneeX = 0;
  private rHipX = 0;
  private rKneeX = 0;
  private thrusterScale = 0.25;

  public reset() {
    this.currentState = 'idle';
    this.landTimer = 0;
    this.switchTimer = 0;
    this.cyclePhase = 0;
  }

  public triggerLanding(intensity: number) {
    this.landTimer = 0.22;
    this.landStrength = THREE.MathUtils.clamp(intensity, 0.3, 1.0);
  }

  public triggerGravitySwitch() {
    this.switchTimer = 0.34;
  }

  public getState(): CharacterAnimState {
    return this.currentState;
  }

  public update(
    rig: PlayerRig,
    physics: PhysicsState,
    dt: number,
    totalTime: number,
  ): { stepTriggered: boolean; isRunning: boolean } {
    if (this.landTimer > 0) this.landTimer = Math.max(0, this.landTimer - dt);
    if (this.switchTimer > 0) this.switchTimer = Math.max(0, this.switchTimer - dt);

    const gVec = getGravityVector(physics.gravity);
    // Signed velocity along gravity (+ is falling toward surface, - is rising/jumping)
    const verticalVel = physics.vel.x * gVec.x + physics.vel.y * gVec.y;
    const tanSpeed = Math.hypot(
      gVec.x === 0 ? physics.vel.x : 0,
      gVec.y === 0 ? physics.vel.y : 0,
      physics.vel.z,
    );

    // 1. Resolve active animation state across all 7 states
    if (this.switchTimer > 0) {
      this.currentState = 'gravitySwitch';
    } else if (!physics.grounded) {
      this.currentState = verticalVel < -1.0 ? 'jump' : 'fall';
    } else if (this.landTimer > 0 && tanSpeed < 4.5) {
      this.currentState = 'land';
    } else if (tanSpeed >= 4.8) {
      this.currentState = 'run';
    } else if (tanSpeed >= 0.45) {
      this.currentState = 'walk';
    } else {
      this.currentState = 'idle';
    }

    // Advance locomotion cycle & detect stride footstep crossings
    let stepTriggered = false;
    const prevStrideIdx = Math.floor(this.cyclePhase / Math.PI);
    if (this.currentState === 'run') {
      this.cyclePhase += tanSpeed * dt * 2.05;
      stepTriggered = Math.floor(this.cyclePhase / Math.PI) !== prevStrideIdx;
    } else if (this.currentState === 'walk') {
      this.cyclePhase += tanSpeed * dt * 2.35;
      stepTriggered = Math.floor(this.cyclePhase / Math.PI) !== prevStrideIdx;
    } else if (this.currentState === 'idle') {
      this.cyclePhase = 0;
    }

    // 2. Compute target joint angles for the active state
    switch (this.currentState) {
      case 'idle': {
        const breathe = Math.sin(totalTime * 2.2);
        const lookScan = Math.sin(totalTime * 0.9);
        _pose.pelvisY = 0.48 + breathe * 0.012;
        _pose.torsoPitch = breathe * 0.025;
        _pose.torsoYaw = lookScan * 0.05;
        _pose.headPitch = -breathe * 0.03;
        _pose.headRoll = lookScan * 0.06;
        _pose.lShoulderX = 0.04 + breathe * 0.03;
        _pose.lShoulderZ = 0.14;
        _pose.lElbowX = -0.32;
        _pose.rShoulderX = -0.04 - breathe * 0.03;
        _pose.rShoulderZ = -0.14;
        _pose.rElbowX = -0.32;
        _pose.lHipX = -0.04;
        _pose.lKneeX = 0.08;
        _pose.rHipX = 0.04;
        _pose.rKneeX = 0.06;
        _pose.thrusterScale = 0.22 + (breathe + 1) * 0.06;
        break;
      }

      case 'walk': {
        const s = Math.sin(this.cyclePhase);
        const c = Math.cos(this.cyclePhase);
        _pose.pelvisY = 0.47 + Math.abs(c) * 0.035;
        _pose.torsoPitch = 0.1;
        _pose.torsoYaw = -s * 0.1;
        _pose.headPitch = -0.06;
        _pose.headRoll = 0;
        _pose.lShoulderX = -s * 0.46;
        _pose.lShoulderZ = 0.14;
        _pose.lElbowX = -0.45 - Math.max(0, s) * 0.25;
        _pose.rShoulderX = s * 0.46;
        _pose.rShoulderZ = -0.14;
        _pose.rElbowX = -0.45 - Math.max(0, -s) * 0.25;
        _pose.lHipX = s * 0.52;
        _pose.lKneeX = Math.max(0, -c) * 0.62 + 0.08;
        _pose.rHipX = -s * 0.52;
        _pose.rKneeX = Math.max(0, c) * 0.62 + 0.08;
        _pose.thrusterScale = 0.35;
        break;
      }

      case 'run': {
        const s = Math.sin(this.cyclePhase);
        const c = Math.cos(this.cyclePhase);
        _pose.pelvisY = 0.455 + Math.abs(c) * 0.065;
        _pose.torsoPitch = 0.26;
        _pose.torsoYaw = -s * 0.18;
        _pose.headPitch = -0.16;
        _pose.headRoll = 0;
        _pose.lShoulderX = -s * 0.85;
        _pose.lShoulderZ = 0.18;
        _pose.lElbowX = -0.95 - Math.max(0, s) * 0.35;
        _pose.rShoulderX = s * 0.85;
        _pose.rShoulderZ = -0.18;
        _pose.rElbowX = -0.95 - Math.max(0, -s) * 0.35;
        _pose.lHipX = s * 0.82;
        _pose.lKneeX = Math.max(0, -c) * 0.95 + 0.15;
        _pose.rHipX = -s * 0.82;
        _pose.rKneeX = Math.max(0, c) * 0.95 + 0.15;
        _pose.thrusterScale = 0.58 + Math.abs(s) * 0.18;
        break;
      }

      case 'jump': {
        _pose.pelvisY = 0.5;
        _pose.torsoPitch = -0.12;
        _pose.torsoYaw = 0.08;
        _pose.headPitch = -0.14;
        _pose.headRoll = 0;
        _pose.lShoulderX = -0.95;
        _pose.lShoulderZ = 0.32;
        _pose.lElbowX = -0.55;
        _pose.rShoulderX = 0.42;
        _pose.rShoulderZ = -0.25;
        _pose.rElbowX = -0.75;
        _pose.lHipX = -0.68;
        _pose.lKneeX = 0.92;
        _pose.rHipX = 0.32;
        _pose.rKneeX = 0.25;
        _pose.thrusterScale = 1.35;
        break;
      }

      case 'fall': {
        const flutter = Math.sin(totalTime * 11) * 0.08;
        _pose.pelvisY = 0.49;
        _pose.torsoPitch = 0.14;
        _pose.torsoYaw = 0;
        _pose.headPitch = 0.22;
        _pose.headRoll = 0;
        _pose.lShoulderX = -0.45 + flutter;
        _pose.lShoulderZ = 0.62;
        _pose.lElbowX = -0.6;
        _pose.rShoulderX = -0.45 - flutter;
        _pose.rShoulderZ = -0.62;
        _pose.rElbowX = -0.6;
        _pose.lHipX = -0.34 + flutter * 0.5;
        _pose.lKneeX = 0.48;
        _pose.rHipX = -0.18 - flutter * 0.5;
        _pose.rKneeX = 0.36;
        _pose.thrusterScale = 0.72 + Math.sin(totalTime * 20) * 0.14;
        break;
      }

      case 'land': {
        const k = (this.landTimer / 0.22) * this.landStrength;
        _pose.pelvisY = 0.48 - k * 0.13;
        _pose.torsoPitch = k * 0.38;
        _pose.torsoYaw = 0;
        _pose.headPitch = -k * 0.18;
        _pose.headRoll = 0;
        _pose.lShoulderX = 0.32 * k;
        _pose.lShoulderZ = 0.38 * k + 0.12;
        _pose.lElbowX = -0.65;
        _pose.rShoulderX = 0.32 * k;
        _pose.rShoulderZ = -0.38 * k - 0.12;
        _pose.rElbowX = -0.65;
        _pose.lHipX = -0.65 * k;
        _pose.lKneeX = 1.05 * k;
        _pose.rHipX = -0.58 * k;
        _pose.rKneeX = 0.98 * k;
        _pose.thrusterScale = 0.3;
        break;
      }

      case 'gravitySwitch': {
        const progress = 1 - this.switchTimer / 0.34;
        const tuck = Math.sin(progress * Math.PI);
        _pose.pelvisY = 0.48 + tuck * 0.05;
        _pose.torsoPitch = 0.32 * tuck;
        _pose.torsoYaw = Math.sin(progress * Math.PI * 2) * 0.3;
        _pose.headPitch = -0.15;
        _pose.headRoll = 0.15 * tuck;
        _pose.lShoulderX = -0.65 * tuck;
        _pose.lShoulderZ = 0.22;
        _pose.lElbowX = -1.1;
        _pose.rShoulderX = -0.65 * tuck;
        _pose.rShoulderZ = -0.22;
        _pose.rElbowX = -1.1;
        _pose.lHipX = -0.55 * tuck;
        _pose.lKneeX = 0.85 * tuck;
        _pose.rHipX = -0.45 * tuck;
        _pose.rKneeX = 0.78 * tuck;
        _pose.thrusterScale = 1.65;
        break;
      }
    }

    // 3. Smooth exponential blending across all joints (responsive & jitter-free)
    const blendRate =
      this.currentState === 'gravitySwitch' || this.currentState === 'land'
        ? 22
        : 15;
    const alpha = 1 - Math.exp(-blendRate * dt);

    this.pelvisY += (_pose.pelvisY - this.pelvisY) * alpha;
    this.torsoPitch += (_pose.torsoPitch - this.torsoPitch) * alpha;
    this.torsoYaw += (_pose.torsoYaw - this.torsoYaw) * alpha;
    this.headPitch += (_pose.headPitch - this.headPitch) * alpha;
    this.headRoll += (_pose.headRoll - this.headRoll) * alpha;

    this.lShoulderX += (_pose.lShoulderX - this.lShoulderX) * alpha;
    this.lShoulderZ += (_pose.lShoulderZ - this.lShoulderZ) * alpha;
    this.lElbowX += (_pose.lElbowX - this.lElbowX) * alpha;

    this.rShoulderX += (_pose.rShoulderX - this.rShoulderX) * alpha;
    this.rShoulderZ += (_pose.rShoulderZ - this.rShoulderZ) * alpha;
    this.rElbowX += (_pose.rElbowX - this.rElbowX) * alpha;

    this.lHipX += (_pose.lHipX - this.lHipX) * alpha;
    this.lKneeX += (_pose.lKneeX - this.lKneeX) * alpha;
    this.rHipX += (_pose.rHipX - this.rHipX) * alpha;
    this.rKneeX += (_pose.rKneeX - this.rKneeX) * alpha;

    this.thrusterScale += (_pose.thrusterScale - this.thrusterScale) * alpha;

    // 4. Apply transforms to rig hierarchy
    rig.pelvisGroup.position.y = this.pelvisY;
    rig.torsoGroup.rotation.set(this.torsoPitch, this.torsoYaw, 0);
    rig.headGroup.rotation.set(this.headPitch, 0, this.headRoll);

    rig.leftArm.shoulder.rotation.set(this.lShoulderX, 0, this.lShoulderZ);
    rig.leftArm.elbow.rotation.set(this.lElbowX, 0, 0);

    rig.rightArm.shoulder.rotation.set(this.rShoulderX, 0, this.rShoulderZ);
    rig.rightArm.elbow.rotation.set(this.rElbowX, 0, 0);

    rig.leftLeg.hip.rotation.set(this.lHipX, 0, 0);
    rig.leftLeg.knee.rotation.set(this.lKneeX, 0, 0);

    rig.rightLeg.hip.rotation.set(this.rHipX, 0, 0);
    rig.rightLeg.knee.rotation.set(this.rKneeX, 0, 0);

    // Thruster flames & glowing blue energy core pulse
    const flicker = 0.92 + Math.sin(totalTime * 28) * 0.08;
    const fScale = this.thrusterScale * flicker;
    rig.leftThrusterFlame.scale.set(0.65 + fScale * 0.25, fScale, 0.65 + fScale * 0.25);
    rig.rightThrusterFlame.scale.set(0.65 + fScale * 0.25, fScale, 0.65 + fScale * 0.25);
    rig.thrusterMaterial.opacity = Math.min(0.95, 0.35 + fScale * 0.45);

    const coreBoost = this.currentState === 'gravitySwitch' ? 3.8 : 2.5;
    rig.coreMaterial.emissiveIntensity +=
      (coreBoost + Math.sin(totalTime * 4) * 0.35 - rig.coreMaterial.emissiveIntensity) *
      alpha;
    rig.coreReactor.rotation.y = totalTime * (this.currentState === 'gravitySwitch' ? 7.5 : 2.6);
    rig.coreReactor.rotation.z = Math.sin(totalTime * 2) * 0.2;

    rig.gravityRing.rotation.z =
      totalTime * (this.currentState === 'gravitySwitch' ? 8.5 : 1.9);

    return {
      stepTriggered,
      isRunning: this.currentState === 'run',
    };
  }
}
