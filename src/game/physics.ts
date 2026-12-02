import {
  CameraMode,
  GravityDir,
  HazardDef,
  LevelDef,
  PlatformDef,
  Vec3Tuple,
} from './types';

export const PLAYER_HALF = 0.48;
export const GRAVITY_ACCEL = 26.5;
export const JUMP_SPEED = 11.8;
export const MOVE_SPEED = 8.4;
export const MAX_FALL_SPEED = 22.0;
const SAFE_Z_LIMIT = 1.88;

export interface DynamicPlatformRuntime {
  state: 'solid' | 'shaking' | 'gone';
  timer: number;
  fallOffset: number;
}

export function getGravityVector(dir: GravityDir): Vec3Tuple {
  switch (dir) {
    case 'down':
      return { x: 0, y: -1, z: 0 };
    case 'up':
      return { x: 0, y: 1, z: 0 };
    case 'left':
      return { x: -1, y: 0, z: 0 };
    case 'right':
      return { x: 1, y: 0, z: 0 };
  }
}

export function evalPlatformPos(p: PlatformDef, time: number): Vec3Tuple {
  const out = { x: p.pos.x, y: p.pos.y, z: p.pos.z };
  if (p.moveAxis && p.moveAmplitude && p.moveSpeed) {
    const offset = Math.sin(time * p.moveSpeed + (p.movePhase ?? 0)) * p.moveAmplitude;
    out[p.moveAxis] += offset;
  }
  return out;
}

export function evalPlatformAngle(p: PlatformDef, time: number): number {
  if (p.kind !== 'rotating') return 0;
  return time * (p.rotSpeed ?? 0.85) + (p.rotPhase ?? 0);
}

export function evalTimedPlatformSolid(
  p: PlatformDef,
  time: number,
): { solid: boolean; warning: boolean; frac: number } {
  if (p.kind !== 'timed') return { solid: true, warning: false, frac: 0 };
  const onDur = p.timedOnDuration ?? 2.8;
  const offDur = p.timedOffDuration ?? 1.8;
  const period = Math.max(0.2, onDur + offDur);
  const phase = p.timedPhase ?? 0;
  const t = (((time + phase) % period) + period) % period;
  if (t < onDur) {
    return {
      solid: true,
      warning: t >= onDur - 0.75,
      frac: t / onDur,
    };
  }
  return {
    solid: false,
    warning: t >= period - 0.45,
    frac: (t - onDur) / offDur,
  };
}

export function evalHazardPos(h: HazardDef, time: number): Vec3Tuple {
  const out = { x: h.pos.x, y: h.pos.y, z: h.pos.z };
  if (h.moveAxis && h.moveAmplitude && h.moveSpeed) {
    const offset = Math.sin(time * h.moveSpeed + (h.movePhase ?? 0)) * h.moveAmplitude;
    out[h.moveAxis] += offset;
  }
  return out;
}

export function evalRotatingLaserAngle(h: HazardDef, time: number): number {
  return time * (h.rotSpeed ?? 1.2) + (h.rotPhase ?? 0);
}

export function evalElectricFloorActive(
  h: HazardDef,
  time: number,
): { active: boolean; warning: boolean } {
  if (h.kind !== 'electric-floor') return { active: true, warning: false };
  const period = h.pulsePeriod ?? 0;
  if (period <= 0) return { active: true, warning: false };
  const duty = h.pulseDuty ?? 0.48;
  const phase = h.movePhase ?? 0;
  const t = (((time + phase) % period) + period) % period;
  const onWindow = period * duty;
  const active = t < onWindow;
  const warning = !active && t >= period - 0.55;
  return { active, warning };
}

export function createDynamicPlatformMap(
  level: LevelDef,
): Map<string, DynamicPlatformRuntime> {
  const map = new Map<string, DynamicPlatformRuntime>();
  for (const p of level.platforms) {
    if (p.kind === 'falling' || p.kind === 'vanish') {
      map.set(p.id, { state: 'solid', timer: 0, fallOffset: 0 });
    }
  }
  return map;
}

export function isPlatformSolid(
  p: PlatformDef,
  state: PhysicsState | undefined,
  simTime: number,
): boolean {
  if (p.kind === 'timed') {
    return evalTimedPlatformSolid(p, simTime).solid;
  }
  if (p.kind === 'falling' || p.kind === 'vanish') {
    const dyn = state?.dynamicPlatforms.get(p.id);
    if (dyn && dyn.state === 'gone') return false;
  }
  return true;
}

export interface PhysicsState {
  pos: Vec3Tuple;
  vel: Vec3Tuple;
  gravity: GravityDir;
  grounded: boolean;
  groundedPlatformId: string | null;
  coyoteTimer: number;
  jumpBufferTimer: number;
  gravityCooldown: number;
  squash: number;
  facingYaw: number;
  runCycle: number;
  activeSwitches: Set<string>;
  openedDoors: Set<string>;
  dynamicPlatforms: Map<string, DynamicPlatformRuntime>;
}

export interface StepInput {
  joyX: number;
  joyY: number;
  jumpJustPressed: boolean;
  cameraMode: CameraMode;
  collectedCrystalsCount?: number;
  hazardTime?: number;
}

export interface StepEvents {
  jumped: boolean;
  landedIntensity: number;
  hitHazard: boolean;
  outOfBounds: boolean;
  activatedSwitchIds: string[];
  openedDoorIds: string[];
  triggeredFallPlatformIds: string[];
}

export interface SurfaceHit {
  hit: boolean;
  point: Vec3Tuple;
  distance: number;
}

interface AABB {
  id: string;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
}

function makeBox(id: string, pos: Vec3Tuple, size: Vec3Tuple): AABB {
  return {
    id,
    minX: pos.x - size.x * 0.5,
    maxX: pos.x + size.x * 0.5,
    minY: pos.y - size.y * 0.5,
    maxY: pos.y + size.y * 0.5,
    minZ: pos.z - size.z * 0.5,
    maxZ: pos.z + size.z * 0.5,
  };
}

function overlaps(pos: Vec3Tuple, r: number, box: AABB): boolean {
  return (
    pos.x + r > box.minX &&
    pos.x - r < box.maxX &&
    pos.y + r > box.minY &&
    pos.y - r < box.maxY &&
    pos.z + r > box.minZ &&
    pos.z - r < box.maxZ
  );
}

/**
 * Casts an extruded probe along the active gravity vector to find the nearest
 * floor, ceiling, or wall surface beneath the player's feet.
 */
export function findGravitySurfaceHit(
  pos: Vec3Tuple,
  gravity: GravityDir,
  level: LevelDef,
  simTime: number,
  state?: PhysicsState,
): SurfaceHit {
  let bestDist = Infinity;
  const hitPoint: Vec3Tuple = { x: pos.x, y: pos.y, z: pos.z };
  const margin = PLAYER_HALF * 0.72;

  for (const p of level.platforms) {
    if (!isPlatformSolid(p, state, simTime)) continue;

    const pPos = evalPlatformPos(p, simTime);
    if (p.kind === 'rotating') {
      const ang = evalPlatformAngle(p, simTime);
      const ca = Math.cos(-ang);
      const sa = Math.sin(-ang);
      const dx = pos.x - pPos.x;
      const dy = pos.y - pPos.y;
      const lx = dx * ca - dy * sa;
      const ly = dx * sa + dy * ca;
      const hw = p.size.x * 0.5;
      const hh = p.size.y * 0.5;
      if (Math.abs(pos.z - pPos.z) > p.size.z * 0.5 + margin) continue;
      // Approximate ray-cast distance onto rotated platform bounding sphere
      const extent = Math.hypot(hw, hh);
      if (Math.abs(lx) <= extent && Math.abs(ly) <= extent) {
        const gVec = getGravityVector(gravity);
        const along = (pPos.x - pos.x) * gVec.x + (pPos.y - pos.y) * gVec.y;
        const perp = Math.abs((pPos.x - pos.x) * gVec.y - (pPos.y - pos.y) * gVec.x);
        if (along > -0.2 && perp <= extent * 0.85) {
          const d = Math.max(0, along - Math.min(hw, hh));
          if (d < bestDist) {
            bestDist = d;
            hitPoint.x = pos.x + gVec.x * d;
            hitPoint.y = pos.y + gVec.y * d;
            hitPoint.z = pos.z;
          }
        }
      }
      continue;
    }

    const minX = pPos.x - p.size.x * 0.5;
    const maxX = pPos.x + p.size.x * 0.5;
    const minY = pPos.y - p.size.y * 0.5;
    const maxY = pPos.y + p.size.y * 0.5;
    const minZ = pPos.z - p.size.z * 0.5;
    const maxZ = pPos.z + p.size.z * 0.5;

    if (pos.z + margin < minZ || pos.z - margin > maxZ) continue;

    if (gravity === 'down') {
      if (pos.x + margin >= minX && pos.x - margin <= maxX && maxY <= pos.y + 0.05) {
        const d = pos.y - maxY;
        if (d < bestDist) {
          bestDist = d;
          hitPoint.x = pos.x;
          hitPoint.y = maxY;
          hitPoint.z = pos.z;
        }
      }
    } else if (gravity === 'up') {
      if (pos.x + margin >= minX && pos.x - margin <= maxX && minY >= pos.y - 0.05) {
        const d = minY - pos.y;
        if (d < bestDist) {
          bestDist = d;
          hitPoint.x = pos.x;
          hitPoint.y = minY;
          hitPoint.z = pos.z;
        }
      }
    } else if (gravity === 'right') {
      if (pos.y + margin >= minY && pos.y - margin <= maxY && minX >= pos.x - 0.05) {
        const d = minX - pos.x;
        if (d < bestDist) {
          bestDist = d;
          hitPoint.x = minX;
          hitPoint.y = pos.y;
          hitPoint.z = pos.z;
        }
      }
    } else if (gravity === 'left') {
      if (pos.y + margin >= minY && pos.y - margin <= maxY && maxX <= pos.x + 0.05) {
        const d = pos.x - maxX;
        if (d < bestDist) {
          bestDist = d;
          hitPoint.x = maxX;
          hitPoint.y = pos.y;
          hitPoint.z = pos.z;
        }
      }
    }
  }

  return {
    hit: Number.isFinite(bestDist),
    point: hitPoint,
    distance: Number.isFinite(bestDist) ? Math.max(0, bestDist - PLAYER_HALF) : Infinity,
  };
}

export function stepPhysics(
  state: PhysicsState,
  level: LevelDef,
  input: StepInput,
  prevTime: number,
  nextTime: number,
  dt: number,
): StepEvents {
  const events: StepEvents = {
    jumped: false,
    landedIntensity: 0,
    hitHazard: false,
    outOfBounds: false,
    activatedSwitchIds: [],
    openedDoorIds: [],
    triggeredFallPlatformIds: [],
  };

  if (input.jumpJustPressed) {
    state.jumpBufferTimer = 0.15;
  } else {
    state.jumpBufferTimer = Math.max(0, state.jumpBufferTimer - dt);
  }

  if (state.gravityCooldown > 0) {
    state.gravityCooldown = Math.max(0, state.gravityCooldown - dt);
  }

  // Update dynamic falling / vanishing platform timers
  for (const p of level.platforms) {
    if (p.kind !== 'falling' && p.kind !== 'vanish') continue;
    let dyn = state.dynamicPlatforms.get(p.id);
    if (!dyn) {
      dyn = { state: 'solid', timer: 0, fallOffset: 0 };
      state.dynamicPlatforms.set(p.id, dyn);
    }

    if (dyn.state === 'solid') {
      if (state.grounded && state.groundedPlatformId === p.id) {
        dyn.state = 'shaking';
        dyn.timer = p.vanishDelay ?? 0.7;
        events.triggeredFallPlatformIds.push(p.id);
      }
    } else if (dyn.state === 'shaking') {
      dyn.timer -= dt;
      if (dyn.timer <= 0) {
        dyn.state = 'gone';
        dyn.timer = p.respawnDelay ?? 3.0;
        dyn.fallOffset = 0;
        if (state.groundedPlatformId === p.id) {
          state.grounded = false;
          state.groundedPlatformId = null;
        }
      }
    } else if (dyn.state === 'gone') {
      dyn.timer -= dt;
      if (p.kind === 'falling') {
        dyn.fallOffset += dt * 10.5;
      }
      if (dyn.timer <= 0) {
        dyn.state = 'solid';
        dyn.timer = 0;
        dyn.fallOffset = 0;
      }
    }
  }

  // Carry player with moving or rotating platform if grounded on one
  if (state.grounded && state.groundedPlatformId) {
    const plat = level.platforms.find((p) => p.id === state.groundedPlatformId);
    if (plat) {
      if (plat.moveAxis && plat.moveAmplitude && plat.moveSpeed) {
        const p0 = evalPlatformPos(plat, prevTime);
        const p1 = evalPlatformPos(plat, nextTime);
        state.pos.x += p1.x - p0.x;
        state.pos.y += p1.y - p0.y;
        state.pos.z += p1.z - p0.z;
      }
      if (plat.kind === 'rotating') {
        const center = evalPlatformPos(plat, nextTime);
        const dAng = evalPlatformAngle(plat, nextTime) - evalPlatformAngle(plat, prevTime);
        const dx = state.pos.x - center.x;
        const dy = state.pos.y - center.y;
        const c = Math.cos(dAng);
        const s = Math.sin(dAng);
        state.pos.x = center.x + (dx * c - dy * s);
        state.pos.y = center.y + (dx * s + dy * c);
      }
    }
  }

  // Collect solid axis-aligned platforms, closed doors, and rotating platforms
  const boxes: AABB[] = [];
  const rotatingPlats: { p: PlatformDef; pos: Vec3Tuple; angle: number }[] = [];

  for (const p of level.platforms) {
    if (!isPlatformSolid(p, state, nextTime)) continue;
    const pPos = evalPlatformPos(p, nextTime);
    if (p.kind === 'rotating') {
      rotatingPlats.push({ p, pos: pPos, angle: evalPlatformAngle(p, nextTime) });
    } else {
      boxes.push(makeBox(p.id, pPos, p.size));
    }
  }

  for (const door of level.doors ?? []) {
    if (!state.openedDoors.has(door.id)) {
      boxes.push(makeBox(`door:${door.id}`, door.pos, door.size));
    }
  }

  // Desired tangential velocity relative to the active gravity direction
  const gVec = getGravityVector(state.gravity);
  let targetVx = 0;
  let targetVy = 0;
  let targetVz = 0;

  if (input.cameraMode === 'roll') {
    if (state.gravity === 'down') {
      targetVx = input.joyX * MOVE_SPEED;
    } else if (state.gravity === 'up') {
      targetVx = -input.joyX * MOVE_SPEED;
    } else if (state.gravity === 'right') {
      targetVy = input.joyX * MOVE_SPEED;
    } else {
      targetVy = -input.joyX * MOVE_SPEED;
    }
    targetVz = -input.joyY * MOVE_SPEED * 0.7;
  } else {
    if (state.gravity === 'down' || state.gravity === 'up') {
      targetVx = input.joyX * MOVE_SPEED;
      targetVz = -input.joyY * MOVE_SPEED * 0.7;
    } else {
      targetVy = input.joyY * MOVE_SPEED;
      targetVz = input.joyX * MOVE_SPEED * 0.7;
    }
  }

  const accelFactor = state.grounded ? 19.0 : 12.0;
  const blend = 1 - Math.exp(-accelFactor * dt);

  if (gVec.x === 0) state.vel.x += (targetVx - state.vel.x) * blend;
  if (gVec.y === 0) state.vel.y += (targetVy - state.vel.y) * blend;
  state.vel.z += (targetVz - state.vel.z) * blend;

  // Apply gravity along active gravity vector
  state.vel.x += gVec.x * GRAVITY_ACCEL * dt;
  state.vel.y += gVec.y * GRAVITY_ACCEL * dt;

  // Clamp fall speed along gravity axis
  const fallSpeed = state.vel.x * gVec.x + state.vel.y * gVec.y;
  if (fallSpeed > MAX_FALL_SPEED) {
    const excess = fallSpeed - MAX_FALL_SPEED;
    state.vel.x -= gVec.x * excess;
    state.vel.y -= gVec.y * excess;
  }

  if (state.grounded) {
    state.coyoteTimer = 0.14;
  } else {
    state.coyoteTimer = Math.max(0, state.coyoteTimer - dt);
  }

  // Jump execution along -gVec
  if (state.jumpBufferTimer > 0 && state.coyoteTimer > 0) {
    if (gVec.x !== 0) state.vel.x = -gVec.x * JUMP_SPEED;
    if (gVec.y !== 0) state.vel.y = -gVec.y * JUMP_SPEED;
    state.grounded = false;
    state.groundedPlatformId = null;
    state.coyoteTimer = 0;
    state.jumpBufferTimer = 0;
    state.squash = 1.28;
    events.jumped = true;
  }

  // Dynamic sub-stepping guarantees max displacement <= 0.16 units/substep
  const speed = Math.hypot(state.vel.x, state.vel.y, state.vel.z);
  const subSteps = Math.max(2, Math.min(8, Math.ceil((speed * dt) / 0.16)));
  const subDt = dt / subSteps;

  const wasGrounded = state.grounded;
  let nowGrounded = false;
  let groundedId: string | null = null;
  let maxImpact = 0;

  const resolveX = () => {
    state.pos.x += state.vel.x * subDt;
    for (const b of boxes) {
      if (overlaps(state.pos, PLAYER_HALF, b)) {
        if (state.vel.x > 0) {
          state.pos.x = b.minX - PLAYER_HALF;
          if (gVec.x > 0) {
            nowGrounded = true;
            groundedId = b.id;
            maxImpact = Math.max(maxImpact, Math.abs(state.vel.x));
          }
          state.vel.x = 0;
        } else if (state.vel.x < 0) {
          state.pos.x = b.maxX + PLAYER_HALF;
          if (gVec.x < 0) {
            nowGrounded = true;
            groundedId = b.id;
            maxImpact = Math.max(maxImpact, Math.abs(state.vel.x));
          }
          state.vel.x = 0;
        }
      }
    }
  };

  const resolveY = () => {
    state.pos.y += state.vel.y * subDt;
    for (const b of boxes) {
      if (overlaps(state.pos, PLAYER_HALF, b)) {
        if (state.vel.y > 0) {
          state.pos.y = b.minY - PLAYER_HALF;
          if (gVec.y > 0) {
            nowGrounded = true;
            groundedId = b.id;
            maxImpact = Math.max(maxImpact, Math.abs(state.vel.y));
          }
          state.vel.y = 0;
        } else if (state.vel.y < 0) {
          state.pos.y = b.maxY + PLAYER_HALF;
          if (gVec.y < 0) {
            nowGrounded = true;
            groundedId = b.id;
            maxImpact = Math.max(maxImpact, Math.abs(state.vel.y));
          }
          state.vel.y = 0;
        }
      }
    }
  };

  const resolveZ = () => {
    state.pos.z += state.vel.z * subDt;
    for (const b of boxes) {
      if (overlaps(state.pos, PLAYER_HALF, b)) {
        if (state.vel.z > 0) {
          state.pos.z = b.minZ - PLAYER_HALF;
          state.vel.z = 0;
        } else if (state.vel.z < 0) {
          state.pos.z = b.maxZ + PLAYER_HALF;
          state.vel.z = 0;
        }
      }
    }
    if (state.pos.z > SAFE_Z_LIMIT) {
      state.pos.z = SAFE_Z_LIMIT;
      if (state.vel.z > 0) state.vel.z = 0;
    } else if (state.pos.z < -SAFE_Z_LIMIT) {
      state.pos.z = -SAFE_Z_LIMIT;
      if (state.vel.z < 0) state.vel.z = 0;
    }
  };

  const resolveRotatingPlatforms = () => {
    for (const rp of rotatingPlats) {
      const { p, pos: rpPos, angle } = rp;
      const hw = p.size.x * 0.5 + PLAYER_HALF;
      const hh = p.size.y * 0.5 + PLAYER_HALF;
      const hd = p.size.z * 0.5 + PLAYER_HALF;

      const dz = state.pos.z - rpPos.z;
      if (Math.abs(dz) >= hd) continue;

      const dx = state.pos.x - rpPos.x;
      const dy = state.pos.y - rpPos.y;
      const cInv = Math.cos(-angle);
      const sInv = Math.sin(-angle);
      const lx = dx * cInv - dy * sInv;
      const ly = dx * sInv + dy * cInv;

      if (Math.abs(lx) < hw && Math.abs(ly) < hh) {
        const penX = hw - Math.abs(lx);
        const penY = hh - Math.abs(ly);
        const penZ = hd - Math.abs(dz);

        let pushLx = 0;
        let pushLy = 0;
        let pushLz = 0;
        let normLx = 0;
        let normLy = 0;
        let normLz = 0;

        if (penZ < penX && penZ < penY) {
          const sgn = dz >= 0 ? 1 : -1;
          pushLz = sgn * penZ;
          normLz = sgn;
        } else if (penX < penY) {
          const sgn = lx >= 0 ? 1 : -1;
          pushLx = sgn * penX;
          normLx = sgn;
        } else {
          const sgn = ly >= 0 ? 1 : -1;
          pushLy = sgn * penY;
          normLy = sgn;
        }

        const cFwd = Math.cos(angle);
        const sFwd = Math.sin(angle);
        const wxPush = pushLx * cFwd - pushLy * sFwd;
        const wyPush = pushLx * sFwd + pushLy * cFwd;
        state.pos.x += wxPush;
        state.pos.y += wyPush;
        state.pos.z += pushLz;

        const wnx = normLx * cFwd - normLy * sFwd;
        const wny = normLx * sFwd + normLy * cFwd;
        const wnz = normLz;

        const vn = state.vel.x * wnx + state.vel.y * wny + state.vel.z * wnz;
        if (vn < 0) {
          if (wnx * gVec.x + wny * gVec.y < -0.35) {
            nowGrounded = true;
            groundedId = p.id;
            maxImpact = Math.max(maxImpact, Math.abs(vn));
          }
          state.vel.x -= wnx * vn;
          state.vel.y -= wny * vn;
          state.vel.z -= wnz * vn;
        }
      }
    }
  };

  for (let step = 0; step < subSteps; step++) {
    if (gVec.x !== 0) {
      resolveX();
      resolveY();
    } else {
      resolveY();
      resolveX();
    }
    resolveZ();
    if (rotatingPlats.length > 0) {
      resolveRotatingPlatforms();
    }
  }

  // Thin surface probe along gravity axis
  if (!nowGrounded) {
    const probePos = {
      x: state.pos.x + gVec.x * 0.06,
      y: state.pos.y + gVec.y * 0.06,
      z: state.pos.z + gVec.z * 0.06,
    };
    for (const b of boxes) {
      if (overlaps(probePos, PLAYER_HALF - 0.02, b)) {
        nowGrounded = true;
        groundedId = b.id;
        break;
      }
    }
    if (!nowGrounded && rotatingPlats.length > 0) {
      for (const rp of rotatingPlats) {
        const dx = probePos.x - rp.pos.x;
        const dy = probePos.y - rp.pos.y;
        const dz = probePos.z - rp.pos.z;
        if (Math.abs(dz) >= rp.p.size.z * 0.5 + PLAYER_HALF - 0.02) continue;
        const cInv = Math.cos(-rp.angle);
        const sInv = Math.sin(-rp.angle);
        const lx = dx * cInv - dy * sInv;
        const ly = dx * sInv + dy * cInv;
        if (
          Math.abs(lx) < rp.p.size.x * 0.5 + PLAYER_HALF - 0.02 &&
          Math.abs(ly) < rp.p.size.y * 0.5 + PLAYER_HALF - 0.02
        ) {
          nowGrounded = true;
          groundedId = rp.p.id;
          break;
        }
      }
    }
  }

  if (nowGrounded && !wasGrounded && maxImpact > 3.0) {
    events.landedIntensity = Math.min(1, maxImpact / 16);
    state.squash = Math.max(0.72, 1 - events.landedIntensity * 0.26);
  }

  state.grounded = nowGrounded;
  state.groundedPlatformId = groundedId;

  // Recover squash toward 1.0
  state.squash += (1 - state.squash) * (1 - Math.exp(-14 * dt));

  // Update character run cycle & local facing yaw
  let tanSpeedX = state.vel.x;
  if (state.gravity === 'left' || state.gravity === 'right') {
    tanSpeedX = state.vel.y;
  }
  const tangentialMag = Math.hypot(
    gVec.x === 0 ? state.vel.x : 0,
    gVec.y === 0 ? state.vel.y : 0,
    state.vel.z,
  );
  if (nowGrounded && tangentialMag > 0.35) {
    state.runCycle += tangentialMag * dt * 2.1;
  }
  if (Math.abs(tanSpeedX) > 0.4 || Math.abs(state.vel.z) > 0.4) {
    const localForward = Math.atan2(
      state.gravity === 'down'
        ? state.vel.x
        : state.gravity === 'up'
          ? -state.vel.x
          : state.gravity === 'right'
            ? state.vel.y
            : -state.vel.y,
      state.vel.z,
    );
    let diff = localForward - state.facingYaw;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    state.facingYaw += diff * (1 - Math.exp(-15 * dt));
  }

  // Evaluate Puzzle Switches
  for (const sw of level.switches ?? []) {
    const dx = state.pos.x - sw.pos.x;
    const dy = state.pos.y - sw.pos.y;
    const dz = state.pos.z - sw.pos.z;
    const inRange = Math.abs(dx) < 0.9 && Math.abs(dy) < 0.9 && Math.abs(dz) < 1.15;
    const alreadyActive = state.activeSwitches.has(sw.id);

    if (sw.kind === 'pressure') {
      if (inRange) {
        if (!alreadyActive) {
          state.activeSwitches.add(sw.id);
          events.activatedSwitchIds.push(sw.id);
        }
      } else if (sw.latch === false && alreadyActive) {
        state.activeSwitches.delete(sw.id);
      }
    } else if (sw.kind === 'gravity') {
      const targetGrav = sw.requiredGravity ?? sw.normalDir;
      if (inRange && state.gravity === targetGrav) {
        if (!alreadyActive) {
          state.activeSwitches.add(sw.id);
          events.activatedSwitchIds.push(sw.id);
        }
      } else if (sw.latch === false && alreadyActive) {
        state.activeSwitches.delete(sw.id);
      }
    }
  }

  // Evaluate Locked Doors
  const crystalsCount = input.collectedCrystalsCount ?? 0;
  for (const door of level.doors ?? []) {
    if (state.openedDoors.has(door.id)) continue;
    const switchesMet = door.requiredSwitchIds.every((id) =>
      state.activeSwitches.has(id),
    );
    const crystalsMet = !door.requiredCrystals || crystalsCount >= door.requiredCrystals;
    if (switchesMet && crystalsMet) {
      state.openedDoors.add(door.id);
      events.openedDoorIds.push(door.id);
    }
  }

  // Check Hazards
  const hTime = input.hazardTime ?? nextTime;
  const hazardRadius = 0.35;
  for (const h of level.hazards) {
    const hPos = evalHazardPos(h, hTime);

    if (h.kind === 'rotating-laser') {
      if (Math.abs(state.pos.z - hPos.z) > 0.55 + hazardRadius) continue;
      const angle = evalRotatingLaserAngle(h, hTime);
      const halfLen = (h.beamLength ?? Math.max(h.size.x, h.size.y, 4.4)) * 0.5;
      const ux = Math.cos(angle);
      const uy = Math.sin(angle);
      const dx = state.pos.x - hPos.x;
      const dy = state.pos.y - hPos.y;
      const proj = Math.max(-halfLen, Math.min(halfLen, dx * ux + dy * uy));
      const perpDist = Math.hypot(dx - ux * proj, dy - uy * proj);
      if (perpDist < 0.34) {
        events.hitHazard = true;
        break;
      }
      continue;
    }

    if (h.kind === 'spinner') {
      if (Math.abs(state.pos.z - hPos.z) > h.size.z * 0.5 + hazardRadius) continue;
      const rad = Math.max(h.size.x, h.size.y) * 0.46;
      const distXY = Math.hypot(state.pos.x - hPos.x, state.pos.y - hPos.y);
      if (distXY < rad + 0.28) {
        events.hitHazard = true;
        break;
      }
      continue;
    }

    if (h.kind === 'electric-floor') {
      const elec = evalElectricFloorActive(h, hTime);
      if (!elec.active) continue;
      const hBox = makeBox(h.id, hPos, h.size);
      if (overlaps(state.pos, hazardRadius, hBox)) {
        events.hitHazard = true;
        break;
      }
      continue;
    }

    const hBox = makeBox(h.id, hPos, h.size);
    if (overlaps(state.pos, hazardRadius, hBox)) {
      events.hitHazard = true;
      break;
    }
  }

  // Check level bounds
  const { bounds } = level;
  if (
    state.pos.x < bounds.minX ||
    state.pos.x > bounds.maxX ||
    state.pos.y < bounds.minY ||
    state.pos.y > bounds.maxY ||
    state.pos.z < bounds.minZ ||
    state.pos.z > bounds.maxZ
  ) {
    events.outOfBounds = true;
  }

  return events;
}
