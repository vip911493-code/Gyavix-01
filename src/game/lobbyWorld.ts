import * as THREE from 'three';
import { ProceduralTextureSet } from './textures';

const _vec3 = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _euler = new THREE.Euler();
const _scale = new THREE.Vector3();
const _mat4 = new THREE.Matrix4();
const _color = new THREE.Color();

export interface LobbyShowcaseWorld {
  group: THREE.Group;
  update: (totalTime: number) => void;
  dispose: () => void;
}

interface BobbingPlatform {
  group: THREE.Group;
  baseY: number;
  amp: number;
  speed: number;
  phase: number;
}

interface ObeliskSlot {
  group: THREE.Group;
  core: THREE.Mesh;
  ring: THREE.Mesh;
  baseY: number;
  phase: number;
}

interface MoteSlot {
  radius: number;
  angle: number;
  speed: number;
  yProgress: number;
  yRate: number;
  scale: number;
}

function createExoplanetTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  const oceanGrad = ctx.createLinearGradient(0, 0, 0, 256);
  oceanGrad.addColorStop(0, '#c7d2fe');
  oceanGrad.addColorStop(0.14, '#1e40af');
  oceanGrad.addColorStop(0.5, '#0c4a6e');
  oceanGrad.addColorStop(0.86, '#1e3a8a');
  oceanGrad.addColorStop(1, '#e0f2fe');
  ctx.fillStyle = oceanGrad;
  ctx.fillRect(0, 0, 512, 256);

  // Subtle continental landmasses & sunlit ridges
  ctx.fillStyle = 'rgba(56, 189, 248, 0.34)';
  for (let i = 0; i < 34; i++) {
    const cx = (i * 47 + 29) % 512;
    const cy = 44 + ((i * 31) % 168);
    const rx = 18 + (i % 5) * 14;
    const ry = 10 + (i % 4) * 8;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, (i % 6) * 0.4, 0, Math.PI * 2);
    ctx.fill();
  }

  // Luminous emerald-teal atmospheric continents
  ctx.fillStyle = 'rgba(110, 231, 183, 0.25)';
  for (let i = 0; i < 18; i++) {
    const cx = (i * 73 + 60) % 512;
    const cy = 58 + ((i * 43) % 140);
    ctx.beginPath();
    ctx.ellipse(cx, cy, 22 + (i % 3) * 12, 9 + (i % 3) * 5, i * 0.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Swirling white/cyan cloud bands
  ctx.strokeStyle = 'rgba(224, 242, 254, 0.42)';
  for (let i = 0; i < 24; i++) {
    ctx.lineWidth = 2 + (i % 3) * 1.5;
    const y = 28 + ((i * 19) % 200);
    ctx.beginPath();
    ctx.moveTo(0, y);
    for (let x = 0; x <= 512; x += 32) {
      ctx.lineTo(x, y + Math.sin(x * 0.03 + i) * 7);
    }
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  return tex;
}

function createSoftShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const g = ctx.createRadialGradient(64, 64, 8, 64, 64, 62);
  g.addColorStop(0, 'rgba(2, 6, 18, 0.72)');
  g.addColorStop(0.55, 'rgba(6, 12, 28, 0.32)');
  g.addColorStop(1, 'rgba(6, 12, 28, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createLobbyVortexTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 256, 256);

  const grad = ctx.createRadialGradient(128, 128, 4, 128, 128, 124);
  grad.addColorStop(0, 'rgba(224, 242, 254, 0.96)');
  grad.addColorStop(0.14, 'rgba(56, 189, 248, 0.92)');
  grad.addColorStop(0.42, 'rgba(91, 33, 182, 0.92)');
  grad.addColorStop(0.78, 'rgba(15, 23, 66, 0.88)');
  grad.addColorStop(1, 'rgba(10, 15, 42, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // Twin-hue electric blue & violet spiral arms
  for (let arm = 0; arm < 6; arm++) {
    ctx.strokeStyle =
      arm % 2 === 0 ? 'rgba(125, 211, 252, 0.82)' : 'rgba(196, 181, 253, 0.78)';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    const baseAngle = (arm / 6) * Math.PI * 2;
    for (let step = 0; step < 36; step++) {
      const r = step * 3.1;
      const a = baseAngle + step * 0.145;
      const px = 128 + Math.cos(a) * r;
      const py = 128 + Math.sin(a) * r;
      if (step === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createTaperedIslandRock(
  topRadius: number,
  height: number,
  seed: number,
): THREE.BufferGeometry {
  const geo = new THREE.CylinderGeometry(topRadius, topRadius * 0.16, height, 12, 5);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const vy = pos.getY(i);
    const vz = pos.getZ(i);
    const normY = (vy + height * 0.5) / height;
    if (normY < 0.9) {
      const ang = Math.atan2(vz, vx);
      const disp =
        1 +
        0.18 * Math.sin(ang * 3 + seed + normY * 4.2) +
        0.11 * Math.cos(ang * 5 - seed * 1.4 + vy * 0.65);
      pos.setX(i, vx * disp);
      pos.setZ(i, vz * disp);
    }
  }
  geo.computeVertexNormals();
  geo.setAttribute('uv2', geo.attributes.uv);
  return geo;
}

export function createLobbyShowcaseWorld(
  textures: ProceduralTextureSet,
  isSoftwareGl: boolean,
): LobbyShowcaseWorld {
  const group = new THREE.Group();
  const ownedTextures: THREE.Texture[] = [];

  const exoplanetTex = createExoplanetTexture();
  const contactShadowTex = createSoftShadowTexture();
  const portalVortexTex = createLobbyVortexTexture();
  ownedTextures.push(exoplanetTex, contactShadowTex, portalVortexTex);

  // Shared materials calibrated for RoomEnvironment + ACES Filmic lighting
  const hullMat = new THREE.MeshStandardMaterial({
    map: textures.hullPanelMap,
    roughnessMap: textures.hullRoughnessMap,
    aoMap: textures.hullAoMap,
    color: 0x3b4d6b,
    roughness: 0.42,
    metalness: 0.72,
  });
  const darkMetalMat = new THREE.MeshStandardMaterial({
    color: 0x1a253b,
    roughness: 0.34,
    metalness: 0.84,
  });
  const rockMat = new THREE.MeshStandardMaterial({
    map: textures.islandRockMap,
    color: 0x94a3b8,
    roughness: 0.88,
    metalness: 0.12,
  });
  const cyanGlowMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0ea5e9,
    emissiveIntensity: 2.35,
    roughness: 0.16,
    metalness: 0.28,
  });
  const violetGlowMat = new THREE.MeshStandardMaterial({
    color: 0xc084fc,
    emissive: 0x8b5cf6,
    emissiveIntensity: 2.25,
    roughness: 0.18,
    metalness: 0.25,
  });
  const waterfallMat = new THREE.MeshBasicMaterial({
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.44,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  // =========================================================================
  // 1. CENTRAL HERO FLOATING ISLAND & GRAVITY PEDESTAL (top surface y = -1.26)
  // =========================================================================
  const heroIsland = new THREE.Group();
  group.add(heroIsland);

  const heroRock = new THREE.Mesh(createTaperedIslandRock(3.55, 5.2, 1.7), rockMat);
  heroRock.position.y = -4.08;
  heroRock.receiveShadow = !isSoftwareGl;
  heroIsland.add(heroRock);

  // Armored outer deck skirt
  const outerDeck = new THREE.Mesh(
    new THREE.CylinderGeometry(3.48, 3.66, 0.34, 28),
    darkMetalMat,
  );
  outerDeck.position.y = -1.45;
  outerDeck.receiveShadow = !isSoftwareGl;
  heroIsland.add(outerDeck);

  // Upper stepped gravity dais (flush top at y = -1.26)
  const innerDeck = new THREE.Mesh(
    new THREE.CylinderGeometry(2.55, 2.75, 0.16, 28),
    hullMat,
  );
  innerDeck.position.y = -1.34;
  innerDeck.receiveShadow = !isSoftwareGl;
  heroIsland.add(innerDeck);

  const centerPad = new THREE.Mesh(
    new THREE.CylinderGeometry(1.36, 1.48, 0.08, 24),
    darkMetalMat,
  );
  centerPad.position.y = -1.3;
  centerPad.receiveShadow = !isSoftwareGl;
  heroIsland.add(centerPad);

  // Radial armor anchor brackets around perimeter
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.28, 0.56), hullMat);
    bracket.position.set(Math.cos(ang) * 3.22, -1.36, Math.sin(ang) * 3.22);
    bracket.rotation.y = -ang;
    heroIsland.add(bracket);
  }

  // Concentric glowing cyan & violet energy rings (+0.02 Y offset avoids z-fighting)
  const ringOuter = new THREE.Mesh(
    new THREE.TorusGeometry(3.48, 0.055, 10, 48),
    cyanGlowMat,
  );
  ringOuter.rotation.x = Math.PI / 2;
  ringOuter.position.y = -1.26;
  heroIsland.add(ringOuter);

  const ringMid = new THREE.Mesh(
    new THREE.TorusGeometry(2.12, 0.045, 10, 44),
    violetGlowMat,
  );
  ringMid.rotation.x = Math.PI / 2;
  ringMid.position.y = -1.245;
  heroIsland.add(ringMid);

  const ringInner = new THREE.Mesh(
    new THREE.TorusGeometry(1.25, 0.038, 10, 36),
    cyanGlowMat,
  );
  ringInner.rotation.x = Math.PI / 2;
  ringInner.position.y = -1.24;
  heroIsland.add(ringInner);

  // Tilted orbiting anti-gravity ring halo surrounding the pedestal
  const pedestalHalo = new THREE.Mesh(
    new THREE.TorusGeometry(2.92, 0.032, 8, 52),
    violetGlowMat,
  );
  pedestalHalo.position.y = -1.12;
  pedestalHalo.rotation.x = Math.PI / 2 + 0.07;
  heroIsland.add(pedestalHalo);

  // Soft contact shadow disc directly beneath the hero character's boots
  const contactShadowMat = new THREE.MeshBasicMaterial({
    map: contactShadowTex,
    transparent: true,
    opacity: 0.68,
    depthWrite: false,
  });
  const contactShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.55, 1.55),
    contactShadowMat,
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = -1.242;
  heroIsland.add(contactShadow);

  // =========================================================================
  // 2. RIGHT GRAND GRAVITY PORTAL SANCTUARY
  // =========================================================================
  const rightSanctuary = new THREE.Group();
  rightSanctuary.position.set(5.45, -0.55, -5.8);
  rightSanctuary.rotation.y = -0.46;
  group.add(rightSanctuary);

  const rightRock = new THREE.Mesh(createTaperedIslandRock(3.1, 6.4, 3.2), rockMat);
  rightRock.position.y = -3.65;
  rightSanctuary.add(rightRock);

  const rightDeck = new THREE.Mesh(
    new THREE.CylinderGeometry(2.95, 3.1, 0.42, 16),
    darkMetalMat,
  );
  rightDeck.position.y = -0.35;
  rightSanctuary.add(rightDeck);

  // Stepped luminous violet stairs leading up to the portal
  for (let s = 0; s < 4; s++) {
    const step = new THREE.Mesh(
      new THREE.BoxGeometry(1.85 - s * 0.14, 0.14, 0.44),
      s % 2 === 0 ? hullMat : violetGlowMat,
    );
    step.position.set(0, -0.14 + s * 0.12, 1.8 - s * 0.36);
    rightSanctuary.add(step);
  }

  // Grand Stargate Portal Arch (cyan & violet energy rings + vortex)
  const portalArchOuter = new THREE.Mesh(
    new THREE.TorusGeometry(1.85, 0.24, 12, 36),
    darkMetalMat,
  );
  portalArchOuter.position.set(0, 1.82, -0.2);
  rightSanctuary.add(portalArchOuter);

  const portalArchRim = new THREE.Mesh(
    new THREE.TorusGeometry(1.62, 0.075, 10, 36),
    cyanGlowMat,
  );
  portalArchRim.position.set(0, 1.82, -0.16);
  rightSanctuary.add(portalArchRim);

  const portalArchInner = new THREE.Mesh(
    new THREE.TorusGeometry(1.42, 0.06, 10, 32),
    violetGlowMat,
  );
  portalArchInner.position.set(0, 1.82, -0.12);
  rightSanctuary.add(portalArchInner);

  for (let b = 0; b < 8; b++) {
    const ang = (b / 8) * Math.PI * 2;
    const node = new THREE.Mesh(
      new THREE.BoxGeometry(0.26, 0.34, 0.38),
      b % 2 === 0 ? cyanGlowMat : hullMat,
    );
    node.position.set(Math.cos(ang) * 1.86, 1.82 + Math.sin(ang) * 1.86, -0.2);
    node.rotation.z = ang;
    rightSanctuary.add(node);
  }

  const portalVortexMat = new THREE.MeshBasicMaterial({
    map: portalVortexTex,
    transparent: true,
    opacity: 0.96,
    blending: THREE.NormalBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const portalVortex = new THREE.Mesh(new THREE.CircleGeometry(1.42, 32), portalVortexMat);
  portalVortex.position.set(0, 1.82, -0.15);
  rightSanctuary.add(portalVortex);

  const portalHaloMat = new THREE.MeshBasicMaterial({
    map: textures.glowSpriteMap,
    color: 0x8b5cf6,
    transparent: true,
    opacity: 0.22,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const portalHalo = new THREE.Mesh(new THREE.PlaneGeometry(4.8, 4.8), portalHaloMat);
  portalHalo.position.set(0, 1.82, -0.32);
  rightSanctuary.add(portalHalo);

  const rightWaterfall = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 10.5), waterfallMat);
  rightWaterfall.position.set(-1.9, -5.5, 1.4);
  rightSanctuary.add(rightWaterfall);

  // =========================================================================
  // 3. LEFT MYSTIC CITADEL & BLUE GRAVITY PORTAL ISLAND
  // =========================================================================
  const leftSanctuary = new THREE.Group();
  leftSanctuary.position.set(-5.7, 0.25, -7.2);
  leftSanctuary.rotation.y = 0.42;
  group.add(leftSanctuary);

  const leftRock = new THREE.Mesh(createTaperedIslandRock(3.2, 6.8, 5.4), rockMat);
  leftRock.position.y = -3.8;
  leftSanctuary.add(leftRock);

  const leftDeck = new THREE.Mesh(
    new THREE.CylinderGeometry(3.05, 3.2, 0.44, 16),
    darkMetalMat,
  );
  leftDeck.position.y = -0.35;
  leftSanctuary.add(leftDeck);

  // Futuristic citadel towers
  const spireHeights = [3.6, 2.5, 2.2];
  const spireOffsets = [
    [-0.95, -0.6],
    [0.9, -0.8],
    [-1.4, 0.7],
  ];
  spireHeights.forEach((sh, idx) => {
    const [sx, sz] = spireOffsets[idx];
    const tower = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.44, sh, 8),
      hullMat,
    );
    tower.position.set(sx, -0.15 + sh * 0.5, sz);
    leftSanctuary.add(tower);

    const spireTip = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.26, 0),
      idx === 0 ? cyanGlowMat : violetGlowMat,
    );
    spireTip.position.set(sx, -0.15 + sh + 0.35, sz);
    leftSanctuary.add(spireTip);
  });

  // Secondary Left Gravity Ring Portal
  const leftPortalRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.15, 0.11, 10, 32),
    cyanGlowMat,
  );
  leftPortalRing.position.set(0.55, 1.35, 0.35);
  leftSanctuary.add(leftPortalRing);

  const leftPortalInner = new THREE.Mesh(
    new THREE.CircleGeometry(1.02, 28),
    portalVortexMat,
  );
  leftPortalInner.position.set(0.55, 1.35, 0.35);
  leftSanctuary.add(leftPortalInner);

  const leftWaterfall = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 11.5), waterfallMat);
  leftWaterfall.position.set(1.85, -6.0, 1.35);
  leftSanctuary.add(leftWaterfall);

  // =========================================================================
  // 4. GIANT EXOPLANET, RINGED VIOLET GAS GIANT & STARFIELD
  // =========================================================================
  const giantPlanetGroup = new THREE.Group();
  giantPlanetGroup.position.set(4.8, 6.2, -38);
  group.add(giantPlanetGroup);

  const exoplanetMat = new THREE.MeshStandardMaterial({
    map: exoplanetTex,
    emissive: 0x0c4a6e,
    emissiveIntensity: 0.42,
    roughness: 0.65,
    metalness: 0.08,
  });
  const giantPlanet = new THREE.Mesh(new THREE.SphereGeometry(8.6, 32, 24), exoplanetMat);
  giantPlanetGroup.add(giantPlanet);

  // Glowing atmospheric halo rim around the giant planet
  const planetAtmoMat = new THREE.MeshBasicMaterial({
    map: textures.glowSpriteMap,
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.45,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const planetAtmo = new THREE.Mesh(new THREE.PlaneGeometry(25, 25), planetAtmoMat);
  planetAtmo.position.z = -1.8;
  giantPlanetGroup.add(planetAtmo);

  const giantRingMat = new THREE.MeshBasicMaterial({
    color: 0x93c5fd,
    transparent: true,
    opacity: 0.24,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const giantPlanetRing = new THREE.Mesh(new THREE.RingGeometry(10.8, 15.6, 56), giantRingMat);
  giantPlanetRing.rotation.x = Math.PI * 0.42;
  giantPlanetRing.rotation.y = -0.25;
  giantPlanetGroup.add(giantPlanetRing);

  // Secondary violet gas planet upper-left
  const violetPlanetGroup = new THREE.Group();
  violetPlanetGroup.position.set(-14.5, 10.6, -54);
  group.add(violetPlanetGroup);

  const violetPlanet = new THREE.Mesh(
    new THREE.SphereGeometry(4.4, 24, 18),
    new THREE.MeshStandardMaterial({
      color: 0x8b5cf6,
      emissive: 0x312e81,
      emissiveIntensity: 0.55,
      roughness: 0.7,
    }),
  );
  violetPlanetGroup.add(violetPlanet);

  const violetPlanetRing = new THREE.Mesh(
    new THREE.RingGeometry(5.8, 8.6, 44),
    new THREE.MeshBasicMaterial({
      color: 0xc4b5fd,
      transparent: true,
      opacity: 0.26,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  violetPlanetRing.rotation.x = Math.PI * 0.38;
  violetPlanetRing.rotation.y = 0.34;
  violetPlanetGroup.add(violetPlanetRing);

  // Instanced twinkling lobby stars
  const starCount = isSoftwareGl ? 90 : 140;
  const starGeo = new THREE.OctahedronGeometry(0.11, 0);
  const starMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.9,
  });
  const starInst = new THREE.InstancedMesh(starGeo, starMat, starCount);
  starInst.frustumCulled = false;
  const starMeta = new Float32Array(starCount * 4);
  for (let i = 0; i < starCount; i++) {
    const sx = (Math.random() - 0.5) * 68;
    const sy = -2 + Math.random() * 28;
    const sz = -22 - Math.random() * 44;
    const sc = 0.55 + Math.random() * 1.25;
    starMeta[i * 4 + 0] = sx;
    starMeta[i * 4 + 1] = sy;
    starMeta[i * 4 + 2] = sz;
    starMeta[i * 4 + 3] = sc;

    _vec3.set(sx, sy, sz);
    _quat.identity();
    _scale.set(sc, sc, sc);
    _mat4.compose(_vec3, _quat, _scale);
    starInst.setMatrixAt(i, _mat4);
    _color.setHex(i % 3 === 0 ? 0xa5f3fc : i % 3 === 1 ? 0xd8b4fe : 0xfef9c3);
    starInst.setColorAt(i, _color);
  }
  starInst.instanceMatrix.needsUpdate = true;
  if (starInst.instanceColor) starInst.instanceColor.needsUpdate = true;
  group.add(starInst);

  // =========================================================================
  // 5. FLOATING PLATFORMS & MYSTERIOUS ANCIENT-SCI-FI OBELISKS
  // =========================================================================
  const platformSpecs = [
    { x: -3.25, y: -1.15, z: -2.0, w: 1.55, amp: 0.16, speed: 1.1, phase: 0.2, violet: false },
    { x: 3.25, y: -1.1, z: -1.9, w: 1.55, amp: 0.18, speed: 1.0, phase: 1.8, violet: true },
    { x: -3.65, y: 2.35, z: -5.4, w: 1.35, amp: 0.24, speed: 0.85, phase: 3.1, violet: true },
    { x: 3.1, y: 2.45, z: -5.2, w: 1.35, amp: 0.22, speed: 0.92, phase: 4.5, violet: false },
  ];
  const bobPlatforms: BobbingPlatform[] = [];

  for (const spec of platformSpecs) {
    const pg = new THREE.Group();
    pg.position.set(spec.x, spec.y, spec.z);

    const plate = new THREE.Mesh(
      new THREE.CylinderGeometry(spec.w * 0.55, spec.w * 0.42, 0.28, 8),
      hullMat,
    );
    pg.add(plate);

    const trim = new THREE.Mesh(
      new THREE.TorusGeometry(spec.w * 0.54, 0.04, 8, 20),
      spec.violet ? violetGlowMat : cyanGlowMat,
    );
    trim.rotation.x = Math.PI / 2;
    trim.position.y = 0.05;
    pg.add(trim);

    const thruster = new THREE.Mesh(
      new THREE.ConeGeometry(spec.w * 0.26, 0.55, 8),
      spec.violet ? violetGlowMat : cyanGlowMat,
    );
    thruster.rotation.x = Math.PI;
    thruster.position.y = -0.35;
    pg.add(thruster);

    group.add(pg);
    bobPlatforms.push({
      group: pg,
      baseY: spec.y,
      amp: spec.amp,
      speed: spec.speed,
      phase: spec.phase,
    });
  }

  // Twin mysterious levitating obelisks flanking behind hero pedestal
  const obeliskSpecs = [
    { x: -2.2, y: -0.25, z: -1.65, phase: 0.5, violet: false },
    { x: 2.2, y: -0.25, z: -1.65, phase: 2.4, violet: true },
  ];
  const obelisks: ObeliskSlot[] = [];

  for (const ob of obeliskSpecs) {
    const og = new THREE.Group();
    og.position.set(ob.x, ob.y, ob.z);

    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.34, 1.35, 6),
      darkMetalMat,
    );
    og.add(base);

    const cap = new THREE.Mesh(
      new THREE.ConeGeometry(0.24, 0.52, 6),
      hullMat,
    );
    cap.position.y = 1.05;
    og.add(cap);

    const core = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.19, 0),
      ob.violet ? violetGlowMat : cyanGlowMat,
    );
    core.position.y = 0.72;
    og.add(core);

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.38, 0.025, 8, 24),
      ob.violet ? cyanGlowMat : violetGlowMat,
    );
    ring.position.y = 0.72;
    ring.rotation.x = 0.45;
    og.add(ring);

    group.add(og);
    obelisks.push({
      group: og,
      core,
      ring,
      baseY: ob.y,
      phase: ob.phase,
    });
  }

  // =========================================================================
  // 6. RISING GRAVITY PEDESTAL ENERGY MOTES (44 instanced particles)
  // =========================================================================
  const moteCount = isSoftwareGl ? 28 : 44;
  const moteGeo = new THREE.OctahedronGeometry(0.055, 0);
  const moteMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const moteInst = new THREE.InstancedMesh(moteGeo, moteMat, moteCount);
  moteInst.frustumCulled = false;
  const motes: MoteSlot[] = [];
  for (let i = 0; i < moteCount; i++) {
    motes.push({
      radius: 1.2 + Math.random() * 2.25,
      angle: Math.random() * Math.PI * 2,
      speed: (Math.random() > 0.5 ? 1 : -1) * (0.25 + Math.random() * 0.45),
      yProgress: Math.random(),
      yRate: 0.12 + Math.random() * 0.16,
      scale: 0.65 + Math.random() * 0.85,
    });
    _color.setHex(i % 2 === 0 ? 0x38bdf8 : 0xc084fc);
    moteInst.setColorAt(i, _color);
  }
  if (moteInst.instanceColor) moteInst.instanceColor.needsUpdate = true;
  group.add(moteInst);

  let lastUpdateTime = 0;

  const update = (totalTime: number) => {
    const dt = lastUpdateTime === 0 ? 0.016 : Math.min(0.05, Math.max(0.001, totalTime - lastUpdateTime));
    lastUpdateTime = totalTime;

    // Gentle pedestal ring & portal animations
    ringMid.rotation.z = totalTime * 0.45;
    pedestalHalo.rotation.z = -totalTime * 0.35;
    pedestalHalo.position.y = -1.12 + Math.sin(totalTime * 1.4) * 0.05;

    portalVortex.rotation.z = -totalTime * 1.35;
    portalArchRim.rotation.z = totalTime * 0.6;
    portalArchInner.rotation.z = -totalTime * 0.9;
    const haloPulse = 1 + Math.sin(totalTime * 2.6) * 0.07;
    portalHalo.scale.set(haloPulse, haloPulse, 1);

    leftPortalInner.rotation.z = totalTime * 1.5;
    leftPortalRing.rotation.z = -totalTime * 0.7;

    rightWaterfall.scale.x = 0.92 + Math.sin(totalTime * 3.1) * 0.08;
    leftWaterfall.scale.x = 0.92 + Math.cos(totalTime * 2.8) * 0.08;

    // Giant planets slow cosmic drift
    giantPlanet.rotation.y = totalTime * 0.035;
    violetPlanet.rotation.y = -totalTime * 0.04;

    // Bobbing floating platforms
    for (let i = 0; i < bobPlatforms.length; i++) {
      const bp = bobPlatforms[i];
      bp.group.position.y = bp.baseY + Math.sin(totalTime * bp.speed + bp.phase) * bp.amp;
    }

    // Mysterious levitating obelisks
    for (let i = 0; i < obelisks.length; i++) {
      const ob = obelisks[i];
      ob.group.position.y = ob.baseY + Math.sin(totalTime * 1.25 + ob.phase) * 0.14;
      ob.core.rotation.y = totalTime * 1.8;
      ob.ring.rotation.y = -totalTime * 1.5;
      ob.ring.rotation.z = Math.sin(totalTime * 0.9 + ob.phase) * 0.25;
    }

    // Star twinkle
    for (let i = 0; i < starCount; i++) {
      const tw = starMeta[i * 4 + 3] * (0.68 + 0.32 * Math.sin(totalTime * 2.1 + i * 1.7));
      _vec3.set(starMeta[i * 4 + 0], starMeta[i * 4 + 1], starMeta[i * 4 + 2]);
      _euler.set(totalTime * 0.4 + i, totalTime * 0.3, 0);
      _quat.setFromEuler(_euler);
      _scale.set(tw, tw, tw);
      _mat4.compose(_vec3, _quat, _scale);
      starInst.setMatrixAt(i, _mat4);
    }
    starInst.instanceMatrix.needsUpdate = true;

    // Rising gravity motes around hero pedestal
    for (let i = 0; i < moteCount; i++) {
      const m = motes[i];
      m.yProgress += dt * m.yRate;
      if (m.yProgress > 1) m.yProgress -= 1;
      m.angle += dt * m.speed;
      const y = -1.2 + m.yProgress * 3.1;
      const fade = Math.sin(m.yProgress * Math.PI) * m.scale;
      _vec3.set(Math.cos(m.angle) * m.radius, y, Math.sin(m.angle) * m.radius);
      _euler.set(totalTime * 1.5 + i, totalTime * 1.1, 0);
      _quat.setFromEuler(_euler);
      _scale.set(fade, fade, fade);
      _mat4.compose(_vec3, _quat, _scale);
      moteInst.setMatrixAt(i, _mat4);
    }
    moteInst.instanceMatrix.needsUpdate = true;
  };

  const dispose = () => {
    ownedTextures.forEach((tex) => tex.dispose());
  };

  return { group, update, dispose };
}
