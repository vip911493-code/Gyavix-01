import * as THREE from 'three';
import { DEFAULT_APPEARANCE, resolveAppearanceSpec } from './economy';
import {
  BossDef,
  BossResonanceNodeDef,
  CheckpointDef,
  CoinDef,
  CrystalDef,
  GravityDir,
  HazardDef,
  LockedDoorDef,
  PlatformDef,
  PlayerAppearance,
  PuzzleSwitchDef,
  TutorialCueDef,
} from './types';
import { ProceduralTextureSet } from './textures';

export interface ArmJoint {
  shoulder: THREE.Group;
  elbow: THREE.Group;
}

export interface LegJoint {
  hip: THREE.Group;
  knee: THREE.Group;
}

export interface PlayerRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  pelvisGroup: THREE.Group;
  torsoGroup: THREE.Group;
  headGroup: THREE.Group;
  leftArm: ArmJoint;
  rightArm: ArmJoint;
  leftLeg: LegJoint;
  rightLeg: LegJoint;
  coreReactor: THREE.Mesh;
  gravityRing: THREE.Mesh;
  leftThrusterFlame: THREE.Mesh;
  rightThrusterFlame: THREE.Mesh;
  coreMaterial: THREE.MeshStandardMaterial;
  ringMaterial: THREE.MeshStandardMaterial;
  thrusterMaterial: THREE.MeshBasicMaterial;
  bootMaterials: THREE.MeshStandardMaterial[];
  armorMaterial: THREE.MeshPhysicalMaterial;
  titaniumMaterial: THREE.MeshPhysicalMaterial;
  undersuitMaterial: THREE.MeshStandardMaterial;
  visorMaterial: THREE.MeshPhysicalMaterial;
  skinGroups: Record<string, THREE.Object3D[]>;
  armorGroups: Record<string, THREE.Object3D[]>;
}

export function createPlayerModel(
  appearance: PlayerAppearance = DEFAULT_APPEARANCE,
): PlayerRig {
  const root = new THREE.Group();
  // Feet rest cleanly at y = -0.48 (collider radius = 0.48)
  const bodyGroup = new THREE.Group();
  bodyGroup.position.y = -0.48;
  root.add(bodyGroup);

  const pelvisGroup = new THREE.Group();
  pelvisGroup.position.y = 0.48;
  bodyGroup.add(pelvisGroup);

  const torsoGroup = new THREE.Group();
  torsoGroup.position.y = 0.04;
  pelvisGroup.add(torsoGroup);

  // High-contrast PBR materials calibrated for RoomEnvironment metallic reflections
  const ceramicArmorMat = new THREE.MeshPhysicalMaterial({
    color: 0xeaf1fa,
    roughness: 0.26,
    metalness: 0.38,
    clearcoat: 0.72,
    clearcoatRoughness: 0.14,
  });
  const brushedTitaniumMat = new THREE.MeshPhysicalMaterial({
    color: 0x64748b,
    roughness: 0.2,
    metalness: 0.92,
    anisotropy: 0.75,
  });
  const carbonUndersuitMat = new THREE.MeshStandardMaterial({
    color: 0x111827,
    roughness: 0.76,
    metalness: 0.18,
  });
  const sapphireVisorMat = new THREE.MeshPhysicalMaterial({
    color: 0x051428,
    roughness: 0.05,
    metalness: 0.2,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    ior: 1.65,
    emissive: 0x0369a1,
    emissiveIntensity: 0.5,
  });
  // Signature glowing blue energy core
  const coreMaterial = new THREE.MeshStandardMaterial({
    color: 0x60a5fa,
    emissive: 0x0ea5e9,
    emissiveIntensity: 2.6,
    roughness: 0.12,
    metalness: 0.15,
  });
  const ringMaterial = new THREE.MeshStandardMaterial({
    color: 0x22d3ee,
    emissive: 0x06b6d4,
    emissiveIntensity: 1.9,
    roughness: 0.18,
    metalness: 0.65,
  });
  const thrusterMaterial = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const bootMatL = ringMaterial.clone();
  const bootMatR = ringMaterial.clone();

  // 1. Pelvis / Hip Armor Belt
  const pelvisShell = new THREE.Mesh(
    new THREE.BoxGeometry(0.4, 0.14, 0.28),
    carbonUndersuitMat,
  );
  pelvisShell.castShadow = true;
  pelvisGroup.add(pelvisShell);

  const beltBuckle = new THREE.Mesh(
    new THREE.BoxGeometry(0.22, 0.09, 0.31),
    brushedTitaniumMat,
  );
  pelvisGroup.add(beltBuckle);

  // 2. Sculpted Extruded Chest Armor + Inner Carbon Core
  const innerChest = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.44, 0.26),
    carbonUndersuitMat,
  );
  innerChest.position.y = 0.24;
  innerChest.castShadow = true;
  torsoGroup.add(innerChest);

  const chestShape = new THREE.Shape();
  chestShape.moveTo(-0.23, -0.15);
  chestShape.lineTo(0.23, -0.15);
  chestShape.lineTo(0.27, 0.09);
  chestShape.lineTo(0.16, 0.22);
  chestShape.lineTo(-0.16, 0.22);
  chestShape.lineTo(-0.27, 0.09);
  chestShape.closePath();

  const chestGeo = new THREE.ExtrudeGeometry(chestShape, {
    depth: 0.26,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.025,
    bevelSegments: 2,
  });
  chestGeo.center();
  const chestPlate = new THREE.Mesh(chestGeo, ceramicArmorMat);
  chestPlate.position.set(0, 0.26, 0.01);
  chestPlate.castShadow = true;
  torsoGroup.add(chestPlate);

  // Collar Guard
  const collar = new THREE.Mesh(
    new THREE.TorusGeometry(0.16, 0.035, 8, 20),
    brushedTitaniumMat,
  );
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 0.47;
  torsoGroup.add(collar);

  // 3. Glowing Blue Chest Energy Core + Titanium Containment Bezel
  const coreBezel = new THREE.Mesh(
    new THREE.TorusGeometry(0.115, 0.022, 8, 20),
    brushedTitaniumMat,
  );
  coreBezel.position.set(0, 0.28, 0.165);
  torsoGroup.add(coreBezel);

  const coreReactor = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.088, 1),
    coreMaterial,
  );
  coreReactor.position.set(0, 0.28, 0.17);
  torsoGroup.add(coreReactor);

  // 4. Dorsal Jet/Gyro Pack + Twin Blue Thruster Nozzles & Flames
  const packBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.36, 0.36, 0.16),
    brushedTitaniumMat,
  );
  packBody.position.set(0, 0.27, -0.2);
  packBody.castShadow = true;
  torsoGroup.add(packBody);

  const packPlate = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.22, 0.05),
    ceramicArmorMat,
  );
  packPlate.position.set(0, 0.29, -0.28);
  torsoGroup.add(packPlate);

  const buildThruster = (side: -1 | 1) => {
    const nozzle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.052, 0.068, 0.1, 12),
      brushedTitaniumMat,
    );
    nozzle.position.set(side * 0.11, 0.08, -0.22);
    nozzle.rotation.x = -0.18;
    torsoGroup.add(nozzle);

    const flameGeo = new THREE.ConeGeometry(0.055, 0.28, 10);
    flameGeo.rotateX(Math.PI);
    flameGeo.translate(0, -0.14, 0);
    const flame = new THREE.Mesh(flameGeo, thrusterMaterial);
    flame.position.set(side * 0.11, 0.04, -0.23);
    flame.rotation.x = -0.18;
    flame.scale.set(0.6, 0.25, 0.6);
    torsoGroup.add(flame);
    return flame;
  };
  const leftThrusterFlame = buildThruster(-1);
  const rightThrusterFlame = buildThruster(1);

  // 5. Futuristic Explorer Helmet Group
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.56, 0);
  torsoGroup.add(headGroup);

  const helmetShell = new THREE.Mesh(
    new THREE.SphereGeometry(0.205, 22, 18),
    ceramicArmorMat,
  );
  helmetShell.position.y = 0.12;
  helmetShell.scale.set(0.96, 1.0, 1.08);
  helmetShell.castShadow = true;
  headGroup.add(helmetShell);

  const visor = new THREE.Mesh(
    new THREE.SphereGeometry(
      0.188,
      20,
      14,
      -Math.PI * 0.36,
      Math.PI * 0.72,
      Math.PI * 0.24,
      Math.PI * 0.48,
    ),
    sapphireVisorMat,
  );
  visor.position.set(0, 0.12, 0.052);
  visor.rotation.y = Math.PI * 0.5;
  headGroup.add(visor);

  // Glowing Blue HUD Brow Line
  const hudStrip = new THREE.Mesh(
    new THREE.TorusGeometry(0.175, 0.011, 6, 18, Math.PI * 0.65),
    coreMaterial,
  );
  hudStrip.rotation.x = Math.PI / 2;
  hudStrip.rotation.z = -Math.PI * 0.325;
  hudStrip.position.set(0, 0.19, 0.045);
  headGroup.add(hudStrip);

  // Dorsal Helmet Fin & Ear Pods (base)
  const crest = new THREE.Mesh(
    new THREE.BoxGeometry(0.045, 0.1, 0.28),
    brushedTitaniumMat,
  );
  crest.position.set(0, 0.31, -0.02);
  headGroup.add(crest);

  for (const sx of [-0.19, 0.19]) {
    const earPod = new THREE.Mesh(
      new THREE.CylinderGeometry(0.065, 0.065, 0.05, 12),
      brushedTitaniumMat,
    );
    earPod.rotation.z = Math.PI / 2;
    earPod.position.set(sx, 0.12, -0.01);
    headGroup.add(earPod);
  }

  // Skin-specific distinctive helmet & dorsal silhouettes
  const spectreFins = new THREE.Group();
  for (const sx of [-0.14, 0.14]) {
    const fin = new THREE.Mesh(
      new THREE.BoxGeometry(0.032, 0.16, 0.22),
      ceramicArmorMat,
    );
    fin.position.set(sx, 0.29, -0.05);
    fin.rotation.z = sx * -1.4;
    fin.rotation.x = -0.22;
    spectreFins.add(fin);
  }
  headGroup.add(spectreFins);

  const solarisCrown = new THREE.Group();
  const crownArc = new THREE.Mesh(
    new THREE.TorusGeometry(0.17, 0.022, 8, 20, Math.PI),
    brushedTitaniumMat,
  );
  crownArc.position.set(0, 0.26, 0.02);
  solarisCrown.add(crownArc);
  const crownGem = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.045, 0),
    coreMaterial,
  );
  crownGem.position.set(0, 0.35, 0.07);
  solarisCrown.add(crownGem);
  headGroup.add(solarisCrown);

  const valkyrieVane = new THREE.Group();
  for (const sx of [-1, 1]) {
    const vane = new THREE.Mesh(
      new THREE.ConeGeometry(0.045, 0.24, 4),
      ceramicArmorMat,
    );
    vane.position.set(sx * 0.18, 0.24, -0.08);
    vane.rotation.z = sx * -0.55;
    vane.rotation.x = -0.45;
    valkyrieVane.add(vane);
  }
  headGroup.add(valkyrieVane);

  const wardenHorns = new THREE.Group();
  for (const sx of [-1, 1]) {
    const blade = new THREE.Mesh(
      new THREE.BoxGeometry(0.03, 0.2, 0.14),
      coreMaterial,
    );
    blade.position.set(sx * 0.16, 0.27, 0.01);
    blade.rotation.z = sx * -0.3;
    wardenHorns.add(blade);
  }
  headGroup.add(wardenHorns);

  const archonHalo = new THREE.Group();
  const haloRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.24, 0.018, 8, 28),
    coreMaterial,
  );
  haloRing.position.set(0, 0.36, -0.04);
  haloRing.rotation.x = Math.PI * 0.38;
  archonHalo.add(haloRing);
  headGroup.add(archonHalo);

  // 6 & 7. Articulated Arms (Shoulder -> Upper Arm -> Elbow -> Forearm Gauntlet)
  const buildArm = (side: -1 | 1): ArmJoint => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.31, 0.4, 0);

    const pauldron = new THREE.Mesh(
      new THREE.SphereGeometry(0.105, 14, 12),
      brushedTitaniumMat,
    );
    pauldron.scale.set(1.1, 0.9, 1.15);
    pauldron.castShadow = true;
    shoulder.add(pauldron);

    const upperArm = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.055, 0.13, 6, 10),
      carbonUndersuitMat,
    );
    upperArm.position.y = -0.11;
    upperArm.castShadow = true;
    shoulder.add(upperArm);

    const elbow = new THREE.Group();
    elbow.position.y = -0.21;
    shoulder.add(elbow);

    const elbowCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.055, 10, 8),
      brushedTitaniumMat,
    );
    elbow.add(elbowCap);

    const forearm = new THREE.Mesh(
      new THREE.BoxGeometry(0.11, 0.2, 0.11),
      ceramicArmorMat,
    );
    forearm.position.y = -0.11;
    forearm.castShadow = true;
    elbow.add(forearm);

    const wristGlow = new THREE.Mesh(
      new THREE.BoxGeometry(0.118, 0.03, 0.118),
      coreMaterial,
    );
    wristGlow.position.y = -0.17;
    elbow.add(wristGlow);

    torsoGroup.add(shoulder);
    return { shoulder, elbow };
  };
  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);

  // 8 & 9. Articulated Legs (Hip -> Thigh -> Knee -> Shin Greave -> Magnetic Grav-Boot)
  const buildLeg = (side: -1 | 1, bootMat: THREE.MeshStandardMaterial): LegJoint => {
    const hip = new THREE.Group();
    hip.position.set(side * 0.135, -0.02, 0);

    const thigh = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.072, 0.14, 6, 10),
      carbonUndersuitMat,
    );
    thigh.position.y = -0.12;
    thigh.castShadow = true;
    hip.add(thigh);

    const thighArmor = new THREE.Mesh(
      new THREE.BoxGeometry(0.145, 0.14, 0.145),
      ceramicArmorMat,
    );
    thighArmor.position.set(0, -0.12, 0.01);
    hip.add(thighArmor);

    const knee = new THREE.Group();
    knee.position.y = -0.23;
    hip.add(knee);

    const kneePad = new THREE.Mesh(
      new THREE.BoxGeometry(0.12, 0.08, 0.14),
      brushedTitaniumMat,
    );
    kneePad.position.set(0, 0, 0.02);
    knee.add(kneePad);

    const shin = new THREE.Mesh(
      new THREE.BoxGeometry(0.13, 0.17, 0.14),
      ceramicArmorMat,
    );
    shin.position.set(0, -0.1, 0);
    shin.castShadow = true;
    knee.add(shin);

    const boot = new THREE.Mesh(
      new THREE.BoxGeometry(0.155, 0.09, 0.24),
      brushedTitaniumMat,
    );
    boot.position.set(0, -0.19, 0.035);
    boot.castShadow = true;
    knee.add(boot);

    const gravSole = new THREE.Mesh(
      new THREE.BoxGeometry(0.165, 0.036, 0.25),
      bootMat,
    );
    gravSole.position.set(0, -0.23, 0.035);
    knee.add(gravSole);

    pelvisGroup.add(hip);
    return { hip, knee };
  };
  const leftLeg = buildLeg(-1, bootMatL);
  const rightLeg = buildLeg(1, bootMatR);

  // 10. Orbiting Gravity Stabilizer Ring around waist
  const gravityRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.42, 0.02, 10, 32),
    ringMaterial,
  );
  gravityRing.rotation.x = Math.PI / 2;
  gravityRing.position.y = 0.02;
  pelvisGroup.add(gravityRing);

  // 11. Equippable Armor Set Attachments
  // Titan Bastion Plate: Reinforced shoulder guards & chest shield
  const titanArmorGroup = new THREE.Group();
  for (const sx of [-1, 1]) {
    const heavyPauldron = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 0.16, 0.26),
      ceramicArmorMat,
    );
    heavyPauldron.position.set(sx * 0.35, 0.45, 0);
    heavyPauldron.rotation.z = sx * -0.22;
    titanArmorGroup.add(heavyPauldron);

    const trimCap = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.04, 0.28),
      coreMaterial,
    );
    trimCap.position.set(sx * 0.36, 0.52, 0);
    trimCap.rotation.z = sx * -0.22;
    titanArmorGroup.add(trimCap);
  }
  const chestShield = new THREE.Mesh(
    new THREE.BoxGeometry(0.38, 0.24, 0.08),
    brushedTitaniumMat,
  );
  chestShield.position.set(0, 0.24, 0.14);
  titanArmorGroup.add(chestShield);
  torsoGroup.add(titanArmorGroup);

  // Aero-Vector Rig: Swept dorsal wings
  const aeroWingGroup = new THREE.Group();
  for (const sx of [-1, 1]) {
    const wing = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.14, 0.04),
      ceramicArmorMat,
    );
    wing.position.set(sx * 0.32, 0.36, -0.26);
    wing.rotation.z = sx * 0.36;
    wing.rotation.y = sx * -0.22;
    aeroWingGroup.add(wing);

    const wingEdge = new THREE.Mesh(
      new THREE.BoxGeometry(0.44, 0.03, 0.05),
      coreMaterial,
    );
    wingEdge.position.set(sx * 0.33, 0.42, -0.26);
    wingEdge.rotation.z = sx * 0.36;
    wingEdge.rotation.y = sx * -0.22;
    aeroWingGroup.add(wingEdge);
  }
  torsoGroup.add(aeroWingGroup);

  // Chrono Sentinel Halo: Floating dorsal gyro ring + flared shoulder emitters
  const sentinelArmorGroup = new THREE.Group();
  const dorsalRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.34, 0.024, 8, 28),
    coreMaterial,
  );
  dorsalRing.position.set(0, 0.42, -0.29);
  sentinelArmorGroup.add(dorsalRing);
  const dorsalCore = new THREE.Mesh(
    new THREE.TorusGeometry(0.24, 0.018, 8, 24),
    brushedTitaniumMat,
  );
  dorsalCore.position.set(0, 0.42, -0.29);
  sentinelArmorGroup.add(dorsalCore);
  for (const sx of [-1, 1]) {
    const flare = new THREE.Mesh(
      new THREE.ConeGeometry(0.08, 0.22, 6),
      brushedTitaniumMat,
    );
    flare.position.set(sx * 0.34, 0.48, -0.04);
    flare.rotation.z = sx * -0.45;
    sentinelArmorGroup.add(flare);
  }
  torsoGroup.add(sentinelArmorGroup);

  const rig: PlayerRig = {
    root,
    bodyGroup,
    pelvisGroup,
    torsoGroup,
    headGroup,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    coreReactor,
    gravityRing,
    leftThrusterFlame,
    rightThrusterFlame,
    coreMaterial,
    ringMaterial,
    thrusterMaterial,
    bootMaterials: [bootMatL, bootMatR],
    armorMaterial: ceramicArmorMat,
    titaniumMaterial: brushedTitaniumMat,
    undersuitMaterial: carbonUndersuitMat,
    visorMaterial: sapphireVisorMat,
    skinGroups: {
      vanguard: [crest],
      spectre: [spectreFins],
      solaris: [crest, solarisCrown],
      'crimson-valkyrie': [valkyrieVane],
      'emerald-warden': [crest, wardenHorns],
      'nova-archon': [crest, archonHalo],
    },
    armorGroups: {
      'standard-mk1': [],
      'titan-heavy': [titanArmorGroup],
      'aero-wing': [aeroWingGroup],
      'chrono-sentinel': [sentinelArmorGroup],
    },
  };

  applyPlayerAppearance(rig, appearance);
  return rig;
}

export function applyPlayerAppearance(
  rig: PlayerRig,
  appearance: PlayerAppearance = DEFAULT_APPEARANCE,
): void {
  const spec = resolveAppearanceSpec(appearance);

  rig.armorMaterial.color.setHex(spec.armorHex);
  rig.armorMaterial.metalness = spec.armorMetalness;
  rig.armorMaterial.roughness = spec.armorRoughness;

  rig.titaniumMaterial.color.setHex(spec.titaniumHex);
  rig.undersuitMaterial.color.setHex(spec.undersuitHex);

  rig.visorMaterial.color.setHex(spec.visorHex);
  rig.visorMaterial.emissive.setHex(spec.visorEmissiveHex);

  rig.coreMaterial.color.setHex(spec.energyHex);
  rig.coreMaterial.emissive.setHex(spec.energyEmissiveHex);
  rig.coreMaterial.emissiveIntensity = spec.energyIntensity;
  rig.thrusterMaterial.color.setHex(spec.energyEmissiveHex);

  Object.entries(rig.skinGroups).forEach(([skinId, objs]) => {
    const active = skinId === spec.skinId;
    objs.forEach((o) => {
      o.visible = active;
    });
  });

  Object.entries(rig.armorGroups).forEach(([armorId, objs]) => {
    const active = armorId === spec.armorId;
    objs.forEach((o) => {
      o.visible = active;
    });
  });
}

export function createPlatformMesh(
  platform: PlatformDef,
  textures: ProceduralTextureSet,
  isSoftwareGl: boolean,
): THREE.Group {
  const group = new THREE.Group();
  group.position.set(platform.pos.x, platform.pos.y, platform.pos.z);

  const { x: w, y: h, z: d } = platform.size;
  const isBridge = platform.style === 'bridge' || platform.kind === 'moving';
  const isSafePad = platform.style === 'safe-pad';
  const isTimed = platform.kind === 'timed';
  const isFalling = platform.kind === 'falling' || platform.kind === 'vanish';
  const isRotating = platform.kind === 'rotating';
  const isInvisible = Boolean(platform.invisible);
  const accent =
    platform.accentColor ??
    (isInvisible
      ? 0x818cf8
      : isFalling
        ? 0xf59e0b
        : isTimed
          ? 0xa78bfa
          : isRotating
            ? 0x22d3ee
            : isBridge
              ? 0x38bdf8
              : isSafePad
                ? 0x10b981
                : 0x06b6d4);

  const repeatX = Math.max(1, Math.round(w / 3.5));
  const repeatY = Math.max(1, Math.round(Math.max(h, d) / 3.5));

  const bracketMat = new THREE.MeshStandardMaterial({
    color: 0x475569,
    roughness: 0.28,
    metalness: 0.86,
    transparent: isInvisible,
    opacity: isInvisible ? 0.24 : 1,
  });

  const trimMat = new THREE.MeshStandardMaterial({
    color: accent,
    emissive: accent,
    emissiveIntensity: isBridge ? 2.0 : 1.15,
    roughness: 0.2,
    metalness: 0.4,
    transparent: isTimed || isFalling || isInvisible,
    opacity: isInvisible ? 0.34 : 1,
  });

  const coreGeo = new THREE.BoxGeometry(w, h, d);
  coreGeo.setAttribute('uv2', coreGeo.attributes.uv);

  let coreMat: THREE.Material;

  if (isBridge || isTimed) {
    // Glowing Blue or Violet Hard-Light Energy Span (cached shared repeat texture)
    const bridgeMap = textures.getRepeatedTexture(
      textures.energyBridgeMap,
      Math.max(1, Math.round(w / 2.2)),
      1,
    );

    const bridgeMat = new THREE.MeshPhysicalMaterial({
      color: isTimed ? 0xc4b5fd : 0x38bdf8,
      map: bridgeMap,
      emissive: isTimed ? 0x7c3aed : 0x0284c7,
      emissiveMap: bridgeMap,
      emissiveIntensity: isTimed ? 1.35 : 1.55,
      roughness: 0.18,
      metalness: 0.25,
      clearcoat: 0.85,
      clearcoatRoughness: 0.12,
      transparent: true,
      opacity: isInvisible ? 0.14 : isTimed ? 0.82 : 0.88,
    });
    coreMat = bridgeMat;

    const coreMesh = new THREE.Mesh(coreGeo, bridgeMat);
    coreMesh.receiveShadow = !isInvisible;
    group.add(coreMesh);

    // Side Hard-Light Emitter Rails (at ±z edges)
    const sideRailGeo = new THREE.BoxGeometry(w + 0.08, h * 0.65, 0.14);
    for (const sz of [-d * 0.5, d * 0.5]) {
      const rail = new THREE.Mesh(sideRailGeo, bracketMat);
      rail.position.set(0, 0, sz);
      group.add(rail);
    }

    // Back-edge emitter pylons framing the glowing bridge span
    for (const sx of [-w * 0.5 + 0.22, w * 0.5 - 0.22]) {
      const pylon = new THREE.Mesh(
        new THREE.CylinderGeometry(0.14, 0.2, h + 0.9, 8),
        bracketMat,
      );
      pylon.position.set(sx, 0.3, -d * 0.5 - 0.12);
      group.add(pylon);

      const orb = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.18, 0),
        trimMat,
      );
      orb.position.set(sx, h * 0.5 + 0.65, -d * 0.5 - 0.12);
      group.add(orb);
    }

    if (platform.kind === 'moving') {
      const podGeo = new THREE.CylinderGeometry(0.22, 0.3, 0.24, 12);
      for (const px of [-w * 0.32, w * 0.32]) {
        const pod = new THREE.Mesh(podGeo, trimMat);
        pod.position.set(px, -h * 0.5 - 0.1, 0);
        group.add(pod);
      }
    }
  } else {
    // Sci-Fi Armored Deck / Gravity Architecture with Cached Shared Panel Textures
    const panelMap = textures.getRepeatedTexture(textures.hullPanelMap, repeatX, repeatY);
    const roughMap = textures.getRepeatedTexture(textures.hullRoughnessMap, repeatX, repeatY);
    const aoMap = textures.getRepeatedTexture(textures.hullAoMap, repeatX, repeatY);

    const bodyMat = new THREE.MeshStandardMaterial({
      color: isFalling ? 0x3b2f26 : isSafePad ? 0x26384d : isInvisible ? 0x1e1b4b : 0x233046,
      map: isFalling ? textures.hazardStripeMap : panelMap,
      roughnessMap: roughMap,
      aoMap: aoMap,
      aoMapIntensity: 0.9,
      roughness: 0.5,
      metalness: 0.68,
      transparent: isFalling || isInvisible,
      opacity: isInvisible ? 0.14 : 1,
    });
    coreMat = bodyMat;

    const coreMesh = new THREE.Mesh(coreGeo, bodyMat);
    coreMesh.castShadow = !isSoftwareGl && !isInvisible;
    coreMesh.receiveShadow = !isInvisible;
    group.add(coreMesh);
  }

  // Central rotor hub for rotating platforms
  if (isRotating) {
    const hub = new THREE.Mesh(
      new THREE.CylinderGeometry(0.55, 0.55, d + 0.3, 18),
      bracketMat,
    );
    hub.rotation.x = Math.PI / 2;
    group.add(hub);

    const hubCore = new THREE.Mesh(
      new THREE.TorusGeometry(0.42, 0.06, 8, 24),
      trimMat,
    );
    hubCore.position.z = d * 0.5 + 0.16;
    group.add(hubCore);
  }

  group.userData = {
    coreMat,
    trimMat,
    bracketMat,
    baseAccent: accent,
    isInvisible,
  };

  // Front & Back Glowing Polarity Trim Rails
  const railThickness = 0.085;
  const railGeo = new THREE.BoxGeometry(w + 0.04, railThickness, railThickness);
  const offsetsY = [h / 2 - railThickness * 0.5, -h / 2 + railThickness * 0.5];
  const offsetsZ = [d / 2 + 0.01, -d / 2 - 0.01];

  for (const oy of offsetsY) {
    for (const oz of offsetsZ) {
      const rail = new THREE.Mesh(railGeo, trimMat);
      rail.position.set(0, oy, oz);
      group.add(rail);
    }
  }

  // Corner Structural Brackets
  const bSize = Math.min(0.28, Math.min(w, h) * 0.35);
  const bracketGeo = new THREE.BoxGeometry(bSize, bSize, d + 0.06);
  const corners = [
    [-w / 2 + bSize * 0.5, h / 2 - bSize * 0.5],
    [w / 2 - bSize * 0.5, h / 2 - bSize * 0.5],
    [-w / 2 + bSize * 0.5, -h / 2 + bSize * 0.5],
    [w / 2 - bSize * 0.5, -h / 2 + bSize * 0.5],
  ];
  for (const [cx, cy] of corners) {
    const b = new THREE.Mesh(bracketGeo, bracketMat);
    b.position.set(cx, cy, 0);
    group.add(b);
  }

  // Floating Island Tapered Rock & Anti-Gravity Thruster Underbelly
  // Applied only to floor/island bases where player does not walk inverted on the underside
  const shouldHaveIslandBase =
    !isInvisible &&
    (platform.hasIslandBase === true ||
      ((platform.style === 'island' || platform.style === 'safe-pad' || platform.kind === 'floor') &&
        platform.hasIslandBase !== false &&
        w >= 4.0));

  if (shouldHaveIslandBase && !isBridge) {
    const rockDepth = Math.min(5.8, Math.max(2.6, w * 0.38));
    const rockMat = new THREE.MeshStandardMaterial({
      map: textures.islandRockMap,
      color: 0x94a3b8,
      roughness: 0.88,
      metalness: 0.14,
    });

    // Sub-deck metallic collar
    const collar = new THREE.Mesh(
      new THREE.BoxGeometry(w * 0.9, 0.42, d * 0.9),
      bracketMat,
    );
    collar.position.set(0, -h * 0.5 - 0.2, 0);
    group.add(collar);

    // Tapered inverted cone sculpted as floating island bedrock
    const rockCone = new THREE.Mesh(
      new THREE.ConeGeometry(1, rockDepth, 9, 2),
      rockMat,
    );
    rockCone.rotation.x = Math.PI;
    rockCone.scale.set(w * 0.48, 1, d * 0.46);
    rockCone.position.set(0, -h * 0.5 - 0.38 - rockDepth * 0.5, 0);
    group.add(rockCone);

    // Glowing anti-gravity ring & bottom core crystal
    const gravHalo = new THREE.Mesh(
      new THREE.TorusGeometry(Math.min(w, d) * 0.42, 0.06, 8, 28),
      trimMat,
    );
    gravHalo.rotation.x = Math.PI / 2;
    gravHalo.position.set(0, -h * 0.5 - 0.44, 0);
    group.add(gravHalo);

    const coreTip = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.32, 0),
      trimMat,
    );
    coreTip.position.set(0, -h * 0.5 - 0.4 - rockDepth - 0.12, 0);
    group.add(coreTip);
  }

  // Safe Landing Area Perimeter Markers & Rear Beacon Posts
  if (isSafePad) {
    const padBeaconMat = new THREE.MeshStandardMaterial({
      color: 0x10b981,
      emissive: 0x10b981,
      emissiveIntensity: 1.5,
      roughness: 0.2,
      metalness: 0.3,
    });
    const padSurfaceMat = new THREE.MeshStandardMaterial({
      color: 0x10b981,
      emissive: 0x10b981,
      emissiveIntensity: 1.15,
      roughness: 0.2,
      metalness: 0.3,
      transparent: true,
      opacity: 0.22,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const padOutline = new THREE.Mesh(
      new THREE.PlaneGeometry(Math.max(1.2, w - 0.8), Math.max(1.0, d - 0.9)),
      padSurfaceMat,
    );
    padOutline.rotation.x = -Math.PI / 2;
    padOutline.position.set(0, h * 0.5 + 0.015, 0);
    group.add(padOutline);

    // Rear-edge landing beacons (kept behind play Z corridor so zero camera/movement occlusion)
    for (const bx of [-w * 0.42, w * 0.42]) {
      const post = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.12, 1.35, 8),
        bracketMat,
      );
      post.position.set(bx, h * 0.5 + 0.65, -d * 0.5 - 0.08);
      group.add(post);

      const lightCap = new THREE.Mesh(
        new THREE.SphereGeometry(0.14, 10, 8),
        padBeaconMat,
      );
      lightCap.position.set(bx, h * 0.5 + 1.38, -d * 0.5 - 0.08);
      group.add(lightCap);
    }
  }

  // Architectural Rear Ribs & Conduit Pipes on Towers, Walls & Ceilings
  if (platform.kind === 'wall' || platform.kind === 'ceiling' || platform.style === 'tower') {
    const isVert = platform.kind === 'wall';
    const span = isVert ? h : w;
    const ribCount = Math.max(2, Math.floor(span / 4.2));
    for (let i = 0; i < ribCount; i++) {
      const t = (i + 0.5) / ribCount - 0.5;
      const offset = t * span * 0.82;
      const rib = new THREE.Mesh(
        isVert
          ? new THREE.BoxGeometry(w + 0.14, 0.32, 0.28)
          : new THREE.BoxGeometry(0.32, h + 0.14, 0.28),
        bracketMat,
      );
      rib.position.set(isVert ? 0 : offset, isVert ? offset : 0, -d * 0.5 - 0.14);
      group.add(rib);

      const node = new THREE.Mesh(
        new THREE.BoxGeometry(0.16, 0.16, 0.36),
        trimMat,
      );
      node.position.copy(rib.position);
      group.add(node);
    }

    // Overhead gravity-conduit crown on ceiling spans
    if (platform.kind === 'ceiling' && w >= 8) {
      const crown = new THREE.Mesh(
        new THREE.BoxGeometry(w * 0.72, 0.7, d * 0.45),
        bracketMat,
      );
      crown.position.set(0, h * 0.5 + 0.35, 0);
      group.add(crown);

      const crownBeacon = new THREE.Mesh(
        new THREE.BoxGeometry(w * 0.65, 0.14, d * 0.5),
        trimMat,
      );
      crownBeacon.position.set(0, h * 0.5 + 0.72, 0);
      group.add(crownBeacon);
    }
  }

  return group;
}

export interface CrystalVisual {
  group: THREE.Group;
  core: THREE.Mesh;
  ringA: THREE.Mesh;
  ringB: THREE.Mesh;
  halo: THREE.Sprite;
}

export function createCrystalModel(
  crystal: CrystalDef,
  textures: ProceduralTextureSet,
  isSoftwareGl: boolean,
): CrystalVisual {
  const group = new THREE.Group();
  group.position.set(crystal.pos.x, crystal.pos.y, crystal.pos.z);

  const crystalMat = new THREE.MeshPhysicalMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 1.4,
    roughness: 0.08,
    metalness: 0.15,
    clearcoat: 1.0,
    transmission: isSoftwareGl ? 0 : 0.45,
    transparent: true,
    opacity: isSoftwareGl ? 0.9 : 1.0,
    ior: 1.75,
  });

  const innerMat = new THREE.MeshBasicMaterial({
    color: 0xe0f2fe,
  });

  const ringMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.3,
    roughness: 0.25,
    metalness: 0.8,
  });

  // 1. Faceted Crystal Prism
  const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), crystalMat);
  core.scale.set(0.78, 1.25, 0.78);
  group.add(core);

  // 2. Inner Glowing Heart
  const inner = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), innerMat);
  inner.scale.set(0.75, 1.2, 0.75);
  group.add(inner);

  // 3 & 4. Counter-rotating Orbital Energy Rings
  const ringA = new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.025, 8, 28), ringMat);
  ringA.rotation.x = Math.PI * 0.35;
  group.add(ringA);

  const ringB = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.02, 8, 24), ringMat);
  ringB.rotation.y = Math.PI * 0.4;
  group.add(ringB);

  // 5. Soft Radial Glow Halo
  const spriteMat = new THREE.SpriteMaterial({
    map: textures.glowSpriteMap,
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.72,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const halo = new THREE.Sprite(spriteMat);
  halo.scale.set(2.2, 2.2, 1);
  group.add(halo);

  return { group, core, ringA, ringB, halo };
}

export interface CoinVisual {
  group: THREE.Group;
  disc: THREE.Mesh;
  halo: THREE.Sprite;
}

export function createCoinModel(
  coin: CoinDef,
  textures: ProceduralTextureSet,
): CoinVisual {
  const group = new THREE.Group();
  group.position.set(coin.pos.x, coin.pos.y, coin.pos.z);

  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    emissive: 0xd97706,
    emissiveIntensity: 0.75,
    roughness: 0.2,
    metalness: 0.9,
  });

  const rimMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.9,
    roughness: 0.18,
    metalness: 0.95,
  });

  const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.08, 18), goldMat);
  disc.rotation.x = Math.PI / 2;
  group.add(disc);

  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.032, 8, 22), rimMat);
  disc.add(rim);
  rim.rotation.x = Math.PI / 2;

  const emblem = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), rimMat);
  emblem.scale.set(1, 0.45, 1);
  disc.add(emblem);

  const spriteMat = new THREE.SpriteMaterial({
    map: textures.glowSpriteMap,
    color: 0xfbbf24,
    transparent: true,
    opacity: 0.55,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const halo = new THREE.Sprite(spriteMat);
  halo.scale.set(1.55, 1.55, 1);
  group.add(halo);

  return { group, disc, halo };
}

export function createHazardModel(
  hazard: HazardDef,
  textures: ProceduralTextureSet,
): THREE.Group {
  const group = new THREE.Group();
  group.position.set(hazard.pos.x, hazard.pos.y, hazard.pos.z);

  const { x: w, y: h, z: d } = hazard.size;

  const baseMat = new THREE.MeshStandardMaterial({
    color: 0x1e222e,
    roughness: 0.45,
    metalness: 0.8,
  });
  const plasmaMat = new THREE.MeshStandardMaterial({
    color: 0xf43f5e,
    emissive: 0xe11d48,
    emissiveIntensity: 2.2,
    roughness: 0.15,
    metalness: 0.2,
  });

  if (hazard.kind === 'spikes') {
    const dir = hazard.normalDir ?? 'up';
    // Orientation: local +Y points along normalDir
    if (dir === 'down') group.rotation.z = Math.PI;
    else if (dir === 'left') group.rotation.z = Math.PI / 2;
    else if (dir === 'right') group.rotation.z = -Math.PI / 2;

    const spanX = dir === 'left' || dir === 'right' ? h : w;
    const spanY = dir === 'left' || dir === 'right' ? w : h;

    const basePlate = new THREE.Mesh(
      new THREE.BoxGeometry(spanX, Math.max(0.14, spanY * 0.25), d),
      baseMat,
    );
    basePlate.position.y = -spanY * 0.38;
    group.add(basePlate);

    const cols = Math.max(2, Math.floor(spanX / 0.65));
    const rows = Math.max(2, Math.floor(d / 0.75));
    const coneGeo = new THREE.ConeGeometry(0.18, Math.max(0.38, spanY * 0.85), 4);
    coneGeo.rotateY(Math.PI / 4);

    for (let ix = 0; ix < cols; ix++) {
      for (let iz = 0; iz < rows; iz++) {
        const spike = new THREE.Mesh(coneGeo, plasmaMat);
        const px = -spanX / 2 + ((ix + 0.5) / cols) * spanX;
        const pz = -d / 2 + ((iz + 0.5) / rows) * d;
        spike.position.set(px, 0.04, pz);
        group.add(spike);
      }
    }
  } else if (hazard.kind === 'laser') {
    // Two emitter pylons + glowing laser core (supports both horizontal and vertical barriers)
    const vertical = h > w * 1.35;
    const span = vertical ? h : w;
    const beamLen = Math.max(0.5, span - 0.4);

    const pylonGeo = new THREE.CylinderGeometry(0.22, 0.28, 0.5, 10);
    const pStart = new THREE.Mesh(pylonGeo, baseMat);
    const pEnd = new THREE.Mesh(pylonGeo, baseMat);
    if (vertical) {
      pStart.position.set(0, -h / 2 + 0.25, 0);
      pEnd.position.set(0, h / 2 - 0.25, 0);
    } else {
      pStart.rotation.z = Math.PI / 2;
      pStart.position.set(-w / 2 + 0.25, 0, 0);
      pEnd.rotation.z = Math.PI / 2;
      pEnd.position.set(w / 2 - 0.25, 0, 0);
    }
    group.add(pStart, pEnd);

    const beamGeo = new THREE.CylinderGeometry(0.12, 0.12, beamLen, 12);
    if (!vertical) beamGeo.rotateZ(Math.PI / 2);
    const beam = new THREE.Mesh(beamGeo, plasmaMat);
    group.add(beam);

    const sheathGeo = new THREE.CylinderGeometry(0.22, 0.22, beamLen, 12);
    if (!vertical) sheathGeo.rotateZ(Math.PI / 2);
    const sheathMat = new THREE.MeshBasicMaterial({
      color: 0xfb7185,
      transparent: true,
      opacity: 0.32,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const sheath = new THREE.Mesh(sheathGeo, sheathMat);
    group.add(sheath);
  } else if (hazard.kind === 'rotating-laser') {
    const beamLen = hazard.beamLength ?? Math.max(w, h, 4.4);
    const rotorGroup = new THREE.Group();

    const hub = new THREE.Mesh(
      new THREE.CylinderGeometry(0.42, 0.48, 0.65, 16),
      baseMat,
    );
    hub.rotation.x = Math.PI / 2;
    rotorGroup.add(hub);

    const coreRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.36, 0.06, 8, 24),
      plasmaMat,
    );
    coreRing.position.z = 0.34;
    rotorGroup.add(coreRing);

    const beamGeo = new THREE.CylinderGeometry(0.11, 0.11, beamLen, 10);
    beamGeo.rotateZ(Math.PI / 2);
    const beam = new THREE.Mesh(beamGeo, plasmaMat);
    rotorGroup.add(beam);

    const sheathGeo = new THREE.CylinderGeometry(0.22, 0.22, beamLen, 10);
    sheathGeo.rotateZ(Math.PI / 2);
    const sheathMat = new THREE.MeshBasicMaterial({
      color: 0xfb7185,
      transparent: true,
      opacity: 0.35,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const sheath = new THREE.Mesh(sheathGeo, sheathMat);
    rotorGroup.add(sheath);

    for (const sx of [-beamLen * 0.5, beamLen * 0.5]) {
      const nozzle = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.2, 0),
        plasmaMat,
      );
      nozzle.position.set(sx, 0, 0);
      rotorGroup.add(nozzle);
    }

    group.add(rotorGroup);
    group.userData = { rotorGroup };
  } else if (hazard.kind === 'spinner') {
    const rad = Math.max(w, h) * 0.46;
    const discGroup = new THREE.Group();

    const wheel = new THREE.Mesh(
      new THREE.CylinderGeometry(rad * 0.78, rad * 0.78, Math.max(0.22, d * 0.35), 16),
      baseMat,
    );
    wheel.rotation.x = Math.PI / 2;
    discGroup.add(wheel);

    const hub = new THREE.Mesh(
      new THREE.CylinderGeometry(rad * 0.28, rad * 0.28, Math.max(0.34, d * 0.5), 12),
      plasmaMat,
    );
    hub.rotation.x = Math.PI / 2;
    discGroup.add(hub);

    const bladeGeo = new THREE.ConeGeometry(rad * 0.16, rad * 0.46, 4);
    const bladeCount = 8;
    for (let i = 0; i < bladeCount; i++) {
      const ang = (i / bladeCount) * Math.PI * 2;
      const blade = new THREE.Mesh(bladeGeo, plasmaMat);
      blade.position.set(
        Math.cos(ang) * rad * 0.86,
        Math.sin(ang) * rad * 0.86,
        0,
      );
      blade.rotation.z = ang - Math.PI / 2;
      discGroup.add(blade);
    }

    group.add(discGroup);
    group.userData = { discGroup };
  } else if (hazard.kind === 'electric-floor') {
    const dir = hazard.normalDir ?? 'up';
    if (dir === 'down') group.rotation.z = Math.PI;
    else if (dir === 'left') group.rotation.z = Math.PI / 2;
    else if (dir === 'right') group.rotation.z = -Math.PI / 2;

    const spanX = dir === 'left' || dir === 'right' ? h : w;
    const spanY = dir === 'left' || dir === 'right' ? w : h;

    const plate = new THREE.Mesh(
      new THREE.BoxGeometry(spanX, Math.max(0.14, spanY * 0.35), d),
      baseMat,
    );
    plate.position.y = -spanY * 0.3;
    group.add(plate);

    const coilMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0ea5e9,
      emissiveIntensity: 1.5,
      roughness: 0.2,
      metalness: 0.5,
    });

    const coilCount = Math.max(2, Math.floor(spanX / 1.1));
    for (let i = 0; i < coilCount; i++) {
      const cx = -spanX * 0.42 + (i / Math.max(1, coilCount - 1)) * (spanX * 0.84);
      for (const cz of [-d * 0.32, d * 0.32]) {
        const cap = new THREE.Mesh(
          new THREE.CylinderGeometry(0.11, 0.14, 0.28, 8),
          coilMat,
        );
        cap.position.set(cx, 0, cz);
        group.add(cap);
      }
    }

    const arcGroup = new THREE.Group();
    const arcMat = new THREE.MeshBasicMaterial({
      color: 0xfacc15,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    const arcCount = Math.max(2, Math.floor(spanX / 0.9));
    for (let i = 0; i < arcCount; i++) {
      const ax = -spanX * 0.4 + (i / Math.max(1, arcCount - 1)) * (spanX * 0.8);
      const bolt = new THREE.Mesh(
        new THREE.BoxGeometry(0.1, 0.08, d * 0.68),
        arcMat,
      );
      bolt.position.set(ax, 0.1, 0);
      arcGroup.add(bolt);
    }

    const fieldMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.28,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const field = new THREE.Mesh(
      new THREE.PlaneGeometry(spanX * 0.94, d * 0.85),
      fieldMat,
    );
    field.rotation.x = -Math.PI / 2;
    field.position.y = 0.08;
    arcGroup.add(field);

    group.add(arcGroup);
    group.userData = { arcGroup, arcMat, fieldMat, coilMat };
  } else {
    // Crusher patrol block with caution stripes + glowing crimson vents
    const stripeMat = new THREE.MeshStandardMaterial({
      map: textures.hazardStripeMap,
      roughness: 0.4,
      metalness: 0.5,
    });
    const frame = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), stripeMat);
    group.add(frame);

    const coreVent = new THREE.Mesh(
      new THREE.BoxGeometry(w * 0.72, h * 0.42, d + 0.06),
      plasmaMat,
    );
    group.add(coreVent);

    const sideVent = new THREE.Mesh(
      new THREE.BoxGeometry(w + 0.06, h * 0.42, d * 0.72),
      plasmaMat,
    );
    group.add(sideVent);
  }

  return group;
}

export interface SwitchVisual {
  group: THREE.Group;
  pad: THREE.Mesh;
  ring: THREE.Mesh;
  mat: THREE.MeshStandardMaterial;
  activated: boolean;
  accentHex: number;
}

export function createPuzzleSwitchModel(sw: PuzzleSwitchDef): SwitchVisual {
  const group = new THREE.Group();
  group.position.set(sw.pos.x, sw.pos.y, sw.pos.z);

  if (sw.normalDir === 'down') group.rotation.z = Math.PI;
  else if (sw.normalDir === 'left') group.rotation.z = Math.PI / 2;
  else if (sw.normalDir === 'right') group.rotation.z = -Math.PI / 2;

  const isGravity = sw.kind === 'gravity';
  const accentHex = sw.accentColor ?? (isGravity ? 0xa78bfa : 0xf59e0b);

  const housingMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.3,
    metalness: 0.85,
  });

  const mat = new THREE.MeshStandardMaterial({
    color: accentHex,
    emissive: accentHex,
    emissiveIntensity: 0.9,
    roughness: 0.2,
    metalness: 0.35,
  });

  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(0.82, 0.92, 0.16, 18),
    housingMat,
  );
  base.position.y = 0.08;
  group.add(base);

  const pad = new THREE.Mesh(
    new THREE.CylinderGeometry(0.58, 0.64, 0.14, 16),
    mat,
  );
  pad.position.y = 0.21;
  group.add(pad);

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.74, 0.045, 8, 24),
    mat,
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.34;
  group.add(ring);

  if (isGravity) {
    // Floating directional indicator chevron showing required gravity
    const shape = new THREE.Shape();
    shape.moveTo(0, 0.38);
    shape.lineTo(0.32, 0.02);
    shape.lineTo(0.14, 0.02);
    shape.lineTo(0.14, -0.32);
    shape.lineTo(-0.14, -0.32);
    shape.lineTo(-0.14, 0.02);
    shape.lineTo(-0.32, 0.02);
    shape.closePath();

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.06,
      bevelEnabled: false,
    });
    geo.center();
    const emblem = new THREE.Mesh(geo, mat);
    emblem.position.set(0, 0.85, 0);
    group.add(emblem);
  }

  return { group, pad, ring, mat, activated: false, accentHex };
}

export interface DoorVisual {
  group: THREE.Group;
  barrierGroup: THREE.Group;
  lockRing: THREE.Mesh;
  barrierMat: THREE.MeshStandardMaterial;
  opened: boolean;
  openProgress: number;
}

export function createLockedDoorModel(door: LockedDoorDef): DoorVisual {
  const group = new THREE.Group();
  group.position.set(door.pos.x, door.pos.y, door.pos.z);

  const { x: w, y: h, z: d } = door.size;
  const accent = door.accentColor ?? 0xf43f5e;

  const frameMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.3,
    metalness: 0.85,
  });

  const barrierMat = new THREE.MeshStandardMaterial({
    color: accent,
    emissive: accent,
    emissiveIntensity: 1.85,
    roughness: 0.15,
    metalness: 0.3,
    transparent: true,
    opacity: 0.88,
  });

  // Outer frame rails
  for (const sz of [-d * 0.5, d * 0.5]) {
    const post = new THREE.Mesh(
      new THREE.BoxGeometry(w + 0.14, h + 0.12, 0.18),
      frameMat,
    );
    post.position.z = sz;
    group.add(post);
  }

  const barrierGroup = new THREE.Group();

  const barCount = Math.max(3, Math.floor(Math.max(w, h) / 1.1));
  const horizontal = h >= w;
  for (let i = 0; i < barCount; i++) {
    const t = (i + 0.5) / barCount - 0.5;
    const bar = new THREE.Mesh(
      horizontal
        ? new THREE.CylinderGeometry(0.08, 0.08, d * 0.9, 10)
        : new THREE.CylinderGeometry(0.08, 0.08, h * 0.92, 10),
      barrierMat,
    );
    if (horizontal) {
      bar.rotation.x = Math.PI / 2;
      bar.position.y = t * h * 0.85;
    } else {
      bar.position.x = t * w * 0.85;
    }
    barrierGroup.add(bar);
  }

  const shield = new THREE.Mesh(
    new THREE.BoxGeometry(w * 0.82, h * 0.9, d * 0.88),
    new THREE.MeshBasicMaterial({
      color: accent,
      transparent: true,
      opacity: 0.24,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  barrierGroup.add(shield);

  const lockRing = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.32, 0),
    barrierMat,
  );
  lockRing.position.z = d * 0.52;
  barrierGroup.add(lockRing);

  group.add(barrierGroup);

  return {
    group,
    barrierGroup,
    lockRing,
    barrierMat,
    opened: false,
    openProgress: 0,
  };
}

export interface PortalVisual {
  group: THREE.Group;
  outerRing: THREE.Mesh;
  innerRingA: THREE.Mesh;
  innerRingB: THREE.Mesh;
  vortexDisc: THREE.Mesh;
  lockGroup: THREE.Group;
  lockMat: THREE.MeshStandardMaterial;
  ringMatA: THREE.MeshStandardMaterial;
  vortexMat: THREE.MeshBasicMaterial;
  halo: THREE.Sprite;
  haloMat: THREE.SpriteMaterial;
}

export function createPortalModel(
  pos: { x: number; y: number; z: number },
  textures: ProceduralTextureSet,
): PortalVisual {
  const group = new THREE.Group();
  group.position.set(pos.x, pos.y, pos.z);

  const frameMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.25,
    metalness: 0.88,
  });
  const emeraldMat = new THREE.MeshStandardMaterial({
    color: 0x10b981,
    emissive: 0x059669,
    emissiveIntensity: 2.0,
    roughness: 0.15,
    metalness: 0.4,
  });
  const cyanMat = new THREE.MeshStandardMaterial({
    color: 0x22d3ee,
    emissive: 0x06b6d4,
    emissiveIntensity: 1.8,
    roughness: 0.2,
    metalness: 0.4,
  });

  // 1. Base Pedestal
  const pedestal = new THREE.Mesh(
    new THREE.CylinderGeometry(1.45, 1.65, 0.28, 24),
    frameMat,
  );
  pedestal.position.y = 0.14;
  group.add(pedestal);

  const pedTrim = new THREE.Mesh(
    new THREE.TorusGeometry(1.5, 0.04, 8, 32),
    emeraldMat,
  );
  pedTrim.rotation.x = Math.PI / 2;
  pedTrim.position.y = 0.28;
  group.add(pedTrim);

  // 2. Outer Containment Torus
  const outerRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.45, 0.14, 14, 40),
    frameMat,
  );
  outerRing.position.y = 1.65;
  group.add(outerRing);

  // 3 & 4. Inner Rotating Energy Rings
  const innerRingA = new THREE.Mesh(
    new THREE.TorusGeometry(1.24, 0.045, 10, 36),
    emeraldMat,
  );
  innerRingA.position.y = 1.65;
  group.add(innerRingA);

  const innerRingB = new THREE.Mesh(
    new THREE.TorusGeometry(1.04, 0.035, 10, 32),
    cyanMat,
  );
  innerRingB.position.y = 1.65;
  group.add(innerRingB);

  // 5. Swirling Vortex Disc
  const vortexMat = new THREE.MeshBasicMaterial({
    map: textures.portalVortexMap,
    transparent: true,
    opacity: 0.92,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const vortexDisc = new THREE.Mesh(new THREE.CircleGeometry(1.18, 32), vortexMat);
  vortexDisc.position.y = 1.65;
  group.add(vortexDisc);

  // 6 & 7. Twin Side Beacon Pylons
  for (const sx of [-1.55, 1.55]) {
    const pylon = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 1.4, 0.34),
      frameMat,
    );
    pylon.position.set(sx, 0.85, 0);
    group.add(pylon);

    const tip = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.14, 0),
      emeraldMat,
    );
    tip.position.set(sx, 1.68, 0);
    group.add(tip);
  }

  // 8. Containment Lock Shield (shown when portal awaits switch/crystal unlock)
  const lockGroup = new THREE.Group();
  lockGroup.position.y = 1.65;
  const lockMat = new THREE.MeshStandardMaterial({
    color: 0xf43f5e,
    emissive: 0xe11d48,
    emissiveIntensity: 1.9,
    roughness: 0.2,
    metalness: 0.4,
  });
  for (const ang of [Math.PI / 4, -Math.PI / 4]) {
    const bar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.06, 2.3, 10),
      lockMat,
    );
    bar.rotation.z = ang;
    lockGroup.add(bar);
  }
  const lockCore = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.32, 0),
    lockMat,
  );
  lockGroup.add(lockCore);
  lockGroup.visible = false;
  group.add(lockGroup);

  // 9. Soft Ambient Glow Halo
  const haloMat = new THREE.SpriteMaterial({
    map: textures.glowSpriteMap,
    color: 0x10b981,
    transparent: true,
    opacity: 0.65,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const halo = new THREE.Sprite(haloMat);
  halo.position.set(0, 1.65, -0.15);
  halo.scale.set(4.6, 4.6, 1);
  group.add(halo);

  return {
    group,
    outerRing,
    innerRingA,
    innerRingB,
    vortexDisc,
    lockGroup,
    lockMat,
    ringMatA: emeraldMat,
    vortexMat,
    halo,
    haloMat,
  };
}

export function createCheckpointModel(cp: CheckpointDef): {
  group: THREE.Group;
  ring: THREE.Mesh;
  mat: THREE.MeshStandardMaterial;
} {
  const group = new THREE.Group();
  group.position.set(cp.pos.x, cp.pos.y, cp.pos.z);

  if (cp.gravity === 'up') group.rotation.z = Math.PI;
  else if (cp.gravity === 'left') group.rotation.z = -Math.PI / 2;
  else if (cp.gravity === 'right') group.rotation.z = Math.PI / 2;

  const padMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.35,
    metalness: 0.8,
  });
  const mat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.4,
    roughness: 0.2,
    metalness: 0.4,
  });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.75, 0.12, 16), padMat);
  base.position.y = 0.06;
  group.add(base);

  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.04, 8, 24), mat);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.25;
  group.add(ring);

  return { group, ring, mat };
}

export function createTutorialCueModel(cue: TutorialCueDef): THREE.Group | null {
  if (!cue.arrowDir) return null;
  const group = new THREE.Group();
  group.position.set(cue.pos.x, cue.pos.y, cue.pos.z - 2.1);

  const arrowMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x06b6d4,
    emissiveIntensity: 1.8,
    roughness: 0.2,
    metalness: 0.3,
    transparent: true,
    opacity: 0.85,
  });

  // Chevron arrow shape
  const shape = new THREE.Shape();
  shape.moveTo(0, 0.55);
  shape.lineTo(0.48, 0.02);
  shape.lineTo(0.22, 0.02);
  shape.lineTo(0.22, -0.45);
  shape.lineTo(-0.22, -0.45);
  shape.lineTo(-0.22, 0.02);
  shape.lineTo(-0.48, 0.02);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.08,
    bevelEnabled: true,
    bevelSize: 0.02,
    bevelThickness: 0.02,
    bevelSegments: 2,
  });
  geo.center();

  const arrow = new THREE.Mesh(geo, arrowMat);
  if (cue.arrowDir === 'down') arrow.rotation.z = Math.PI;
  else if (cue.arrowDir === 'left') arrow.rotation.z = Math.PI / 2;
  else if (cue.arrowDir === 'right') arrow.rotation.z = -Math.PI / 2;

  group.add(arrow);
  return group;
}

export const GRAVITY_ACCENT_HEX: Record<GravityDir, number> = {
  down: 0x22d3ee,
  up: 0xa78bfa,
  left: 0x38bdf8,
  right: 0xfbbf24,
};

export interface BossVisual {
  group: THREE.Group;
  coreMesh: THREE.Mesh;
  ringA: THREE.Mesh;
  ringB: THREE.Mesh;
  satellites: THREE.Group[];
  coreMat: THREE.MeshStandardMaterial;
  accentMat: THREE.MeshStandardMaterial;
  hullMat: THREE.MeshPhysicalMaterial;
  auraSprite: THREE.Sprite;
}

export function createBossModel(
  boss: BossDef,
  textures: ProceduralTextureSet,
): BossVisual {
  const group = new THREE.Group();
  group.position.set(boss.homePos.x, boss.homePos.y, boss.homePos.z);

  const hullMat = new THREE.MeshPhysicalMaterial({
    color: 0x1e293b,
    roughness: 0.24,
    metalness: 0.88,
    clearcoat: 0.7,
    clearcoatRoughness: 0.14,
  });

  const darkMetalMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.42,
    metalness: 0.78,
  });

  const coreMat = new THREE.MeshStandardMaterial({
    color: boss.accentHex,
    emissive: boss.accentHex,
    emissiveIntensity: 2.35,
    roughness: 0.14,
    metalness: 0.25,
  });

  const accentMat = new THREE.MeshStandardMaterial({
    color: boss.secondaryHex,
    emissive: boss.secondaryHex,
    emissiveIntensity: 1.7,
    roughness: 0.2,
    metalness: 0.55,
  });

  let coreMesh: THREE.Mesh;
  let ringA: THREE.Mesh;
  let ringB: THREE.Mesh;
  const satellites: THREE.Group[] = [];

  if (boss.id === 'boss-valkyrie') {
    // VALKYRIE-09: Swept Twin-Wing Orbital Gunship Sentinel
    const chassis = new THREE.Mesh(
      new THREE.OctahedronGeometry(1.15, 1),
      hullMat,
    );
    chassis.scale.set(1.25, 0.78, 1.0);
    group.add(chassis);

    coreMesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), coreMat);
    coreMesh.position.z = 0.65;
    group.add(coreMesh);

    const visorBand = new THREE.Mesh(
      new THREE.BoxGeometry(1.2, 0.22, 0.35),
      accentMat,
    );
    visorBand.position.set(0, 0.22, 0.78);
    group.add(visorBand);

    for (const sx of [-1, 1]) {
      const wingGroup = new THREE.Group();
      const wing = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.34, 0.95), hullMat);
      wing.position.set(sx * 1.55, 0.12, -0.05);
      wing.rotation.z = sx * -0.24;
      wingGroup.add(wing);

      const trim = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.08, 1.02), coreMat);
      trim.position.set(sx * 1.55, 0.28, -0.05);
      trim.rotation.z = sx * -0.24;
      wingGroup.add(trim);

      const cannon = new THREE.Mesh(
        new THREE.CylinderGeometry(0.16, 0.22, 1.05, 10),
        darkMetalMat,
      );
      cannon.rotation.x = Math.PI / 2;
      cannon.position.set(sx * 2.15, -0.22, 0.32);
      wingGroup.add(cannon);

      const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), accentMat);
      muzzle.position.set(sx * 2.15, -0.22, 0.86);
      wingGroup.add(muzzle);

      group.add(wingGroup);
      satellites.push(wingGroup);
    }

    ringA = new THREE.Mesh(new THREE.TorusGeometry(1.45, 0.055, 8, 32), accentMat);
    ringA.rotation.x = Math.PI * 0.22;
    group.add(ringA);

    ringB = new THREE.Mesh(new THREE.TorusGeometry(1.12, 0.04, 8, 28), coreMat);
    ringB.rotation.y = Math.PI * 0.3;
    group.add(ringB);
  } else if (boss.id === 'boss-hydra') {
    // CHRONOS HYDRA: Temporal Core + 3 Orbiting Serpent Drone Heads
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(0.92, 1.15, 1.9, 8),
      hullMat,
    );
    group.add(body);

    coreMesh = new THREE.Mesh(new THREE.IcosahedronGeometry(0.68, 0), coreMat);
    coreMesh.position.z = 0.65;
    group.add(coreMesh);

    ringA = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.06, 10, 36), accentMat);
    group.add(ringA);

    ringB = new THREE.Mesh(new THREE.TorusGeometry(1.38, 0.048, 8, 32), coreMat);
    ringB.rotation.x = Math.PI / 3;
    group.add(ringB);

    for (let i = 0; i < 3; i++) {
      const headGroup = new THREE.Group();
      const ang = (i / 3) * Math.PI * 2;
      headGroup.position.set(Math.cos(ang) * 2.15, Math.sin(ang) * 1.45, 0.15);

      const skull = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.1, 6), hullMat);
      skull.rotation.x = Math.PI / 2;
      headGroup.add(skull);

      const eye = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), coreMat);
      eye.position.set(0, 0.1, 0.38);
      headGroup.add(eye);

      const collar = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.04, 6, 16), accentMat);
      collar.position.z = -0.1;
      headGroup.add(collar);

      group.add(headGroup);
      satellites.push(headGroup);
    }
  } else if (boss.id === 'boss-omega-core') {
    // OMEGA APEX: Sovereign Core with Obsidian Monolith, Triple Gyro Rings & 6 Orbiting Prism Shards
    const coreShell = new THREE.Mesh(
      new THREE.IcosahedronGeometry(1.42, 0),
      darkMetalMat,
    );
    coreShell.scale.set(1.08, 1.32, 0.96);
    group.add(coreShell);

    coreMesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.84, 1), coreMat);
    group.add(coreMesh);

    const crownRing = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.06, 8, 28), accentMat);
    crownRing.position.y = 1.48;
    crownRing.rotation.x = Math.PI / 2;
    group.add(crownRing);

    ringA = new THREE.Mesh(new THREE.TorusGeometry(2.35, 0.085, 12, 44), coreMat);
    ringA.rotation.x = Math.PI * 0.24;
    group.add(ringA);

    ringB = new THREE.Mesh(new THREE.TorusGeometry(1.88, 0.07, 10, 38), accentMat);
    ringB.rotation.y = Math.PI * 0.36;
    group.add(ringB);

    for (let i = 0; i < 6; i++) {
      const shardGroup = new THREE.Group();
      const ang = (i / 6) * Math.PI * 2;
      shardGroup.position.set(Math.cos(ang) * 2.55, Math.sin(ang) * 1.95, 0);

      const blade = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.05, 4), hullMat);
      blade.rotation.z = ang - Math.PI / 2;
      shardGroup.add(blade);

      const prism = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), i % 2 === 0 ? coreMat : accentMat);
      prism.position.z = 0.26;
      shardGroup.add(prism);

      group.add(shardGroup);
      satellites.push(shardGroup);
    }
  } else if (boss.id === 'boss-void-warden') {
    // VOID WARDEN: Dark Dimension Sentinel with Obsidian Faceted Core & 4 Orbiting Scythe Pylons
    const shell = new THREE.Mesh(
      new THREE.DodecahedronGeometry(1.25, 0),
      darkMetalMat,
    );
    shell.scale.set(1.1, 1.35, 0.95);
    group.add(shell);

    coreMesh = new THREE.Mesh(new THREE.IcosahedronGeometry(0.72, 0), coreMat);
    coreMesh.position.z = 0.45;
    group.add(coreMesh);

    ringA = new THREE.Mesh(new THREE.TorusGeometry(2.05, 0.075, 10, 40), coreMat);
    ringA.rotation.x = Math.PI * 0.28;
    group.add(ringA);

    ringB = new THREE.Mesh(new THREE.TorusGeometry(1.56, 0.06, 10, 32), accentMat);
    ringB.rotation.y = Math.PI * 0.34;
    group.add(ringB);

    for (let i = 0; i < 4; i++) {
      const scytheGroup = new THREE.Group();
      const ang = (i / 4) * Math.PI * 2;
      scytheGroup.position.set(Math.cos(ang) * 2.3, Math.sin(ang) * 1.75, 0.15);

      const blade = new THREE.Mesh(new THREE.ConeGeometry(0.28, 1.15, 4), hullMat);
      blade.rotation.z = ang - Math.PI / 2;
      scytheGroup.add(blade);

      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), i % 2 === 0 ? coreMat : accentMat);
      gem.position.z = 0.24;
      scytheGroup.add(gem);

      group.add(scytheGroup);
      satellites.push(scytheGroup);
    }
  } else if (boss.id === 'boss-aetherion') {
    // AETHERION INFINITY: Celestial Final Sovereign Core, Astral Wings, Triple Gyro Rings & 8 Monolith Shards
    const cage = new THREE.Mesh(
      new THREE.IcosahedronGeometry(1.58, 0),
      darkMetalMat,
    );
    cage.scale.set(1.12, 1.36, 0.98);
    group.add(cage);

    coreMesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.92, 1), coreMat);
    group.add(coreMesh);

    const crown = new THREE.Mesh(new THREE.TorusGeometry(1.65, 0.07, 10, 36), accentMat);
    crown.position.y = 1.68;
    crown.rotation.x = Math.PI / 2;
    group.add(crown);

    for (const sx of [-1, 1]) {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.36, 0.28), hullMat);
      wing.position.set(sx * 2.05, 0.35, -0.25);
      wing.rotation.z = sx * 0.38;
      group.add(wing);

      const wingEdge = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.1, 0.34), accentMat);
      wingEdge.position.set(sx * 2.1, 0.54, -0.25);
      wingEdge.rotation.z = sx * 0.38;
      group.add(wingEdge);
    }

    ringA = new THREE.Mesh(new THREE.TorusGeometry(2.55, 0.09, 12, 48), coreMat);
    ringA.rotation.x = Math.PI * 0.22;
    group.add(ringA);

    ringB = new THREE.Mesh(new THREE.TorusGeometry(2.05, 0.075, 10, 40), accentMat);
    ringB.rotation.y = Math.PI * 0.35;
    group.add(ringB);

    for (let i = 0; i < 8; i++) {
      const shardGroup = new THREE.Group();
      const ang = (i / 8) * Math.PI * 2;
      shardGroup.position.set(Math.cos(ang) * 2.85, Math.sin(ang) * 2.15, 0);

      const monolith = new THREE.Mesh(new THREE.ConeGeometry(0.28, 1.1, 4), hullMat);
      monolith.rotation.z = ang - Math.PI / 2;
      shardGroup.add(monolith);

      const prism = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.24, 0),
        i % 2 === 0 ? coreMat : accentMat,
      );
      prism.position.z = 0.24;
      shardGroup.add(prism);

      group.add(shardGroup);
      satellites.push(shardGroup);
    }
  } else {
    // OMEGA SINGULARITY: Apex Sovereign Dreadnought with Twin Event Horizon Rings
    const monolith = new THREE.Mesh(
      new THREE.OctahedronGeometry(1.35, 0),
      darkMetalMat,
    );
    monolith.scale.set(1.0, 1.28, 0.9);
    group.add(monolith);

    coreMesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.76, 1), coreMat);
    group.add(coreMesh);

    ringA = new THREE.Mesh(new THREE.TorusGeometry(2.15, 0.08, 12, 42), coreMat);
    ringA.rotation.x = Math.PI * 0.25;
    group.add(ringA);

    ringB = new THREE.Mesh(new THREE.TorusGeometry(1.68, 0.065, 10, 36), accentMat);
    ringB.rotation.y = Math.PI * 0.35;
    group.add(ringB);

    for (let i = 0; i < 4; i++) {
      const shardGroup = new THREE.Group();
      const ang = (i / 4) * Math.PI * 2 + Math.PI / 4;
      shardGroup.position.set(Math.cos(ang) * 2.35, Math.sin(ang) * 1.85, 0);

      const pylon = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.95, 0.42), hullMat);
      pylon.rotation.z = ang;
      shardGroup.add(pylon);

      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), accentMat);
      gem.position.z = 0.28;
      shardGroup.add(gem);

      group.add(shardGroup);
      satellites.push(shardGroup);
    }
  }

  const spriteMat = new THREE.SpriteMaterial({
    map: textures.glowSpriteMap,
    color: boss.accentHex,
    transparent: true,
    opacity: 0.65,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const auraSprite = new THREE.Sprite(spriteMat);
  auraSprite.scale.set(6.4, 6.4, 1);
  group.add(auraSprite);

  return {
    group,
    coreMesh,
    ringA,
    ringB,
    satellites,
    coreMat,
    accentMat,
    hullMat,
    auraSprite,
  };
}

export interface ResonanceNodeVisual {
  group: THREE.Group;
  pad: THREE.Mesh;
  ring: THREE.Mesh;
  orb: THREE.Mesh;
  mat: THREE.MeshStandardMaterial;
  cooldown: number;
}

export function createResonanceNodeModel(
  node: BossResonanceNodeDef,
): ResonanceNodeVisual {
  const group = new THREE.Group();
  group.position.set(node.pos.x, node.pos.y, node.pos.z);

  if (node.normalDir === 'down') group.rotation.z = Math.PI;
  else if (node.normalDir === 'left') group.rotation.z = Math.PI / 2;
  else if (node.normalDir === 'right') group.rotation.z = -Math.PI / 2;

  const baseMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.28,
    metalness: 0.85,
  });
  const mat = new THREE.MeshStandardMaterial({
    color: 0x10b981,
    emissive: 0x10b981,
    emissiveIntensity: 1.9,
    roughness: 0.16,
    metalness: 0.35,
  });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.08, 0.18, 20), baseMat);
  base.position.y = 0.09;
  group.add(base);

  const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.78, 0.14, 18), mat);
  pad.position.y = 0.22;
  group.add(pad);

  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.86, 0.055, 8, 28), mat);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.38;
  group.add(ring);

  const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.26, 0), mat);
  orb.position.y = 0.72;
  group.add(orb);

  return { group, pad, ring, orb, mat, cooldown: 0 };
}
