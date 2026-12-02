import * as THREE from 'three';
import { ProceduralTextureSet } from './textures';

const _vec3 = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _euler = new THREE.Euler();
const _scale = new THREE.Vector3();
const _mat4 = new THREE.Matrix4();
const _color = new THREE.Color();

interface HeroIslandSlot {
  group: THREE.Group;
  baseY: number;
  bobAmp: number;
  bobSpeed: number;
  phase: number;
  waterfall?: THREE.Mesh;
  haloRing?: THREE.Mesh;
}

interface ShardTransform {
  baseX: number;
  baseY: number;
  baseZ: number;
  rotX: number;
  rotY: number;
  scale: number;
  phase: number;
}

interface CloudTransform {
  baseX: number;
  baseY: number;
  baseZ: number;
  scaleX: number;
  scaleY: number;
  speed: number;
  phase: number;
}

export type WorldAtmosphere = 'standard' | 'dark-dimension' | 'legendary';

export interface FloatingWorldEnvironment {
  group: THREE.Group;
  update: (totalTime: number) => void;
  setAtmosphere: (mode: WorldAtmosphere) => void;
}

function createTaperedRockGeometry(
  topRadius: number,
  height: number,
  seed: number,
): THREE.BufferGeometry {
  const geo = new THREE.CylinderGeometry(topRadius, topRadius * 0.14, height, 10, 4);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const vy = pos.getY(i);
    const vz = pos.getZ(i);
    // Keep top rim mostly clean so sci-fi collar sits flush
    const normY = (vy + height * 0.5) / height; // 0 bottom .. 1 top
    if (normY < 0.92) {
      const ang = Math.atan2(vz, vx);
      const disp =
        1 +
        0.16 * Math.sin(ang * 3 + seed + normY * 4) +
        0.1 * Math.cos(ang * 5 - seed * 1.7 + vy * 0.7);
      pos.setX(i, vx * disp);
      pos.setZ(i, vz * disp);
    }
  }
  geo.computeVertexNormals();
  geo.setAttribute('uv2', geo.attributes.uv);
  return geo;
}

export function createFloatingIslandEnvironment(
  textures: ProceduralTextureSet,
  isSoftwareGl: boolean,
): FloatingWorldEnvironment {
  const group = new THREE.Group();

  // 1. Procedural Cosmic Twilight Skybox Dome (inside-out sphere)
  const skyGeo = new THREE.SphereGeometry(132, 28, 18);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      uTime: { value: 0 },
      uZenith: { value: new THREE.Color(0.028, 0.048, 0.13) },
      uMid: { value: new THREE.Color(0.085, 0.145, 0.34) },
      uHorizon: { value: new THREE.Color(0.14, 0.36, 0.58) },
    },
    vertexShader: `
      varying vec3 vWorldDir;
      void main() {
        vWorldDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      varying vec3 vWorldDir;
      uniform float uTime;
      uniform vec3 uZenith;
      uniform vec3 uMid;
      uniform vec3 uHorizon;

      float hash(vec3 p) {
        p = fract(p * 0.3183099 + 0.1);
        p *= 17.0;
        return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
      }

      void main() {
        vec3 dir = normalize(vWorldDir);
        float h = dir.y;

        vec3 lowerMist = uZenith * 0.85;

        vec3 col = mix(uHorizon, uMid, smoothstep(-0.02, 0.28, h));
        col = mix(col, uZenith, smoothstep(0.24, 0.78, h));
        if (h < 0.0) {
          col = mix(uHorizon, lowerMist, smoothstep(0.0, -0.35, h));
        }

        // Warm sunset/stellar horizon glow toward +X / -Z
        vec3 sunDir = normalize(vec3(0.55, 0.14, -0.82));
        float sunAmt = max(0.0, dot(dir, sunDir));
        col += vec3(0.95, 0.56, 0.35) * pow(sunAmt, 7.0) * 0.55;
        col += vec3(0.35, 0.78, 1.0) * pow(sunAmt, 2.5) * 0.22;

        // Subtle atmospheric nebula bands
        float band = sin(dir.x * 4.5 + dir.y * 3.0 + uTime * 0.03) * cos(dir.z * 3.5 - dir.y * 2.5);
        col += vec3(0.14, 0.22, 0.48) * max(0.0, band) * smoothstep(-0.1, 0.5, h) * 0.22;

        // Crisp procedural stars in upper hemisphere
        vec3 starCell = floor(dir * 190.0);
        float s = hash(starCell);
        if (s > 0.9935 && h > -0.05) {
          float twinkle = 0.65 + 0.35 * sin(uTime * 1.8 + s * 100.0);
          col += vec3(0.82, 0.92, 1.0) * twinkle * smoothstep(-0.05, 0.2, h) * 0.95;
        }

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const skyDome = new THREE.Mesh(skyGeo, skyMat);
  group.add(skyDome);

  // 2. Distant Ringed Planet & Companion Moon
  const planetGroup = new THREE.Group();
  planetGroup.position.set(-24, 24, -76);
  const planetMat = new THREE.MeshStandardMaterial({
    color: 0x6366f1,
    emissive: 0x1e1b4b,
    emissiveIntensity: 0.45,
    roughness: 0.72,
    metalness: 0.15,
  });
  const planetMesh = new THREE.Mesh(new THREE.SphereGeometry(7.2, 24, 18), planetMat);
  planetGroup.add(planetMesh);

  const ringMat = new THREE.MeshBasicMaterial({
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.28,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const planetRing = new THREE.Mesh(new THREE.RingGeometry(9.4, 14.2, 48), ringMat);
  planetRing.rotation.x = Math.PI * 0.41;
  planetRing.rotation.y = 0.28;
  planetGroup.add(planetRing);

  const moon = new THREE.Mesh(
    new THREE.SphereGeometry(1.75, 16, 12),
    new THREE.MeshStandardMaterial({
      color: 0xfde68a,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.25,
      roughness: 0.8,
    }),
  );
  moon.position.set(12.5, -3.5, 4);
  planetGroup.add(moon);
  group.add(planetGroup);

  // 3. Giant Distant Orbital Horizon Arch
  const orbitalArch = new THREE.Mesh(
    new THREE.TorusGeometry(46, 0.32, 10, 72, Math.PI * 1.15),
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 1.2,
      roughness: 0.25,
      metalness: 0.7,
      transparent: true,
      opacity: 0.55,
    }),
  );
  orbitalArch.position.set(6, -12, -52);
  orbitalArch.rotation.z = -0.22;
  orbitalArch.rotation.x = 0.14;
  group.add(orbitalArch);

  // Shared materials for Distant Floating Island Archipelago (minimal draw state switches)
  const rockMat = new THREE.MeshStandardMaterial({
    map: textures.islandRockMap,
    color: 0x94a3b8,
    roughness: 0.88,
    metalness: 0.14,
  });
  const deckMetalMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.38,
    metalness: 0.78,
  });
  const neonBlueMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0ea5e9,
    emissiveIntensity: 2.1,
    roughness: 0.2,
    metalness: 0.3,
  });
  const waterfallMat = new THREE.MeshBasicMaterial({
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.36,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  // 4. Hero Distant Floating Islands with Sci-Fi Spires, Glowing Rim Rings & Energy Cascades
  const islandSpecs = [
    { x: -28, y: 1.5, z: -24, r: 5.4, h: 9.2, spires: 3, waterfall: true, halo: true, seed: 1.1 },
    { x: -10, y: 8.5, z: -34, r: 6.8, h: 11.5, spires: 4, waterfall: true, halo: false, seed: 2.4 },
    { x: 12, y: -3.2, z: -22, r: 4.6, h: 8.0, spires: 2, waterfall: true, halo: true, seed: 3.7 },
    { x: 29, y: 5.4, z: -29, r: 6.4, h: 11.2, spires: 4, waterfall: true, halo: true, seed: 4.9 },
    { x: 46, y: -0.8, z: -38, r: 7.4, h: 13.0, spires: 3, waterfall: true, halo: false, seed: 6.2 },
    { x: -42, y: 9.0, z: -42, r: 6.2, h: 11.0, spires: 2, waterfall: false, halo: true, seed: 7.5 },
    { x: 2, y: -9.5, z: -46, r: 8.0, h: 12.5, spires: 5, waterfall: false, halo: true, seed: 8.8 },
    { x: 22, y: 14.2, z: -50, r: 5.5, h: 9.0, spires: 3, waterfall: true, halo: false, seed: 9.4 },
  ];

  const heroIslands: HeroIslandSlot[] = [];

  for (let i = 0; i < islandSpecs.length; i++) {
    const spec = islandSpecs[i];
    const island = new THREE.Group();
    island.position.set(spec.x, spec.y, spec.z);

    // Tapered faceted rock base
    const rockGeo = createTaperedRockGeometry(spec.r, spec.h, spec.seed);
    const rock = new THREE.Mesh(rockGeo, rockMat);
    rock.position.y = -spec.h * 0.5;
    island.add(rock);

    // Armored sci-fi top cap plate
    const cap = new THREE.Mesh(
      new THREE.CylinderGeometry(spec.r * 0.96, spec.r * 1.03, 0.75, 12),
      deckMetalMat,
    );
    cap.position.y = 0.35;
    island.add(cap);

    // Glowing blue energy rim encircling the island shelf
    const rimRing = new THREE.Mesh(
      new THREE.TorusGeometry(spec.r * 1.04, 0.11, 8, 28),
      neonBlueMat,
    );
    rimRing.rotation.x = Math.PI / 2;
    rimRing.position.y = 0.12;
    island.add(rimRing);

    // Futuristic architectural spires / energy towers on the island surface
    for (let s = 0; s < spec.spires; s++) {
      const ang = (s / spec.spires) * Math.PI * 2 + spec.seed;
      const dist = spec.r * (0.28 + (s % 2) * 0.24);
      const th = 2.4 + ((s * 1.3 + spec.seed) % 3.4);
      const tower = new THREE.Mesh(
        new THREE.CylinderGeometry(0.32, 0.52, th, 8),
        deckMetalMat,
      );
      tower.position.set(Math.cos(ang) * dist, 0.7 + th * 0.5, Math.sin(ang) * dist);
      island.add(tower);

      const beacon = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.28, 0),
        neonBlueMat,
      );
      beacon.position.set(tower.position.x, 0.7 + th + 0.35, tower.position.z);
      island.add(beacon);
    }

    let haloRing: THREE.Mesh | undefined;
    if (spec.halo) {
      haloRing = new THREE.Mesh(
        new THREE.TorusGeometry(spec.r * 0.7, 0.08, 8, 24),
        neonBlueMat,
      );
      haloRing.position.y = 4.2;
      haloRing.rotation.x = 0.35;
      island.add(haloRing);
    }

    let waterfall: THREE.Mesh | undefined;
    if (spec.waterfall) {
      const wfHeight = 14 + (i % 3) * 3;
      waterfall = new THREE.Mesh(
        new THREE.PlaneGeometry(0.95, wfHeight),
        waterfallMat,
      );
      waterfall.position.set(spec.r * 0.72, -wfHeight * 0.5 + 0.2, spec.r * 0.45);
      island.add(waterfall);
    }

    group.add(island);
    heroIslands.push({
      group: island,
      baseY: spec.y,
      bobAmp: 0.35 + (i % 3) * 0.14,
      bobSpeed: 0.45 + (i % 4) * 0.08,
      phase: spec.seed,
      waterfall,
      haloRing,
    });
  }

  // 5. Instanced Floating Rock Islets & Sky Debris (40 shards, single draw call)
  const shardCount = 40;
  const shardGeo = new THREE.DodecahedronGeometry(0.85, 0);
  const shardMat = new THREE.MeshStandardMaterial({
    map: textures.islandRockMap,
    color: 0xffffff,
    roughness: 0.85,
    metalness: 0.18,
  });
  const shardInst = new THREE.InstancedMesh(shardGeo, shardMat, shardCount);
  const shardSlots: ShardTransform[] = [];

  for (let i = 0; i < shardCount; i++) {
    const slot: ShardTransform = {
      baseX: -48 + (i / shardCount) * 105 + (Math.random() - 0.5) * 8,
      baseY: -8 + Math.random() * 24,
      baseZ: -15 - Math.random() * 34,
      rotX: Math.random() * Math.PI,
      rotY: Math.random() * Math.PI,
      scale: 0.65 + Math.random() * 1.45,
      phase: Math.random() * Math.PI * 2,
    };
    shardSlots.push(slot);

    _vec3.set(slot.baseX, slot.baseY, slot.baseZ);
    _euler.set(slot.rotX, slot.rotY, 0);
    _quat.setFromEuler(_euler);
    _scale.set(slot.scale, slot.scale * 1.45, slot.scale);
    _mat4.compose(_vec3, _quat, _scale);
    shardInst.setMatrixAt(i, _mat4);

    // Subtle cool stone tint variation
    const tint = 0.55 + Math.random() * 0.35;
    _color.setRGB(tint * 0.8, tint * 0.88, tint);
    shardInst.setColorAt(i, _color);
  }
  shardInst.instanceMatrix.needsUpdate = true;
  if (shardInst.instanceColor) shardInst.instanceColor.needsUpdate = true;
  shardInst.computeBoundingSphere();
  shardInst.frustumCulled = false;
  group.add(shardInst);

  // 6. Volumetric-Style Lower Sky Cloud Sea (34 instanced soft cloud layers)
  const cloudCount = isSoftwareGl ? 24 : 34;
  const cloudGeo = new THREE.PlaneGeometry(18, 11);
  const cloudMat = new THREE.MeshBasicMaterial({
    map: textures.cloudBankMap,
    color: 0xa5b4fc,
    transparent: true,
    opacity: 0.24,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const cloudInst = new THREE.InstancedMesh(cloudGeo, cloudMat, cloudCount);
  const cloudSlots: CloudTransform[] = [];

  for (let i = 0; i < cloudCount; i++) {
    const slot: CloudTransform = {
      baseX: -54 + (i / cloudCount) * 118 + (Math.random() - 0.5) * 10,
      baseY: -12.5 - Math.random() * 6.5,
      baseZ: -6 - Math.random() * 44,
      scaleX: 0.9 + Math.random() * 1.2,
      scaleY: 0.8 + Math.random() * 0.7,
      speed: 0.25 + Math.random() * 0.35,
      phase: Math.random() * Math.PI * 2,
    };
    cloudSlots.push(slot);

    _vec3.set(slot.baseX, slot.baseY, slot.baseZ);
    _euler.set(-0.22, 0, 0);
    _quat.setFromEuler(_euler);
    _scale.set(slot.scaleX, slot.scaleY, 1);
    _mat4.compose(_vec3, _quat, _scale);
    cloudInst.setMatrixAt(i, _mat4);
  }
  cloudInst.instanceMatrix.needsUpdate = true;
  cloudInst.computeBoundingSphere();
  cloudInst.frustumCulled = false;
  group.add(cloudInst);

  const update = (totalTime: number) => {
    skyMat.uniforms.uTime.value = totalTime;
    orbitalArch.rotation.z = -0.22 + Math.sin(totalTime * 0.12) * 0.04;

    // Gentle floating bob for distant islands
    for (let i = 0; i < heroIslands.length; i++) {
      const slot = heroIslands[i];
      slot.group.position.y =
        slot.baseY + Math.sin(totalTime * slot.bobSpeed + slot.phase) * slot.bobAmp;
      if (slot.haloRing) {
        slot.haloRing.rotation.y = totalTime * 0.55 + slot.phase;
        slot.haloRing.rotation.z = Math.sin(totalTime * 0.5 + slot.phase) * 0.18;
      }
      if (slot.waterfall) {
        const pulse = 0.92 + Math.sin(totalTime * 3.2 + slot.phase) * 0.08;
        slot.waterfall.scale.x = pulse;
      }
    }

    // Gentle hover drift for floating rock shards
    for (let i = 0; i < shardSlots.length; i++) {
      const s = shardSlots[i];
      _vec3.set(
        s.baseX,
        s.baseY + Math.sin(totalTime * 0.65 + s.phase) * 0.45,
        s.baseZ,
      );
      _euler.set(s.rotX + totalTime * 0.08, s.rotY + totalTime * 0.12, 0);
      _quat.setFromEuler(_euler);
      _scale.set(s.scale, s.scale * 1.45, s.scale);
      _mat4.compose(_vec3, _quat, _scale);
      shardInst.setMatrixAt(i, _mat4);
    }
    shardInst.instanceMatrix.needsUpdate = true;

    // Slow atmospheric drift for lower cloud banks
    for (let i = 0; i < cloudSlots.length; i++) {
      const c = cloudSlots[i];
      _vec3.set(
        c.baseX + Math.sin(totalTime * 0.08 * c.speed + c.phase) * 3.5,
        c.baseY + Math.cos(totalTime * 0.25 + c.phase) * 0.25,
        c.baseZ,
      );
      _euler.set(-0.22, 0, 0);
      _quat.setFromEuler(_euler);
      _scale.set(c.scaleX, c.scaleY, 1);
      _mat4.compose(_vec3, _quat, _scale);
      cloudInst.setMatrixAt(i, _mat4);
    }
    cloudInst.instanceMatrix.needsUpdate = true;
  };

  const setAtmosphere = (mode: WorldAtmosphere) => {
    if (mode === 'dark-dimension') {
      (skyMat.uniforms.uZenith.value as THREE.Color).setRGB(0.015, 0.012, 0.055);
      (skyMat.uniforms.uMid.value as THREE.Color).setRGB(0.075, 0.035, 0.17);
      (skyMat.uniforms.uHorizon.value as THREE.Color).setRGB(0.16, 0.065, 0.28);
      neonBlueMat.color.setHex(0xc084fc);
      neonBlueMat.emissive.setHex(0x7c3aed);
      ringMat.color.setHex(0xc084fc);
      cloudMat.color.setHex(0x6d28d9);
    } else if (mode === 'legendary') {
      (skyMat.uniforms.uZenith.value as THREE.Color).setRGB(0.04, 0.02, 0.12);
      (skyMat.uniforms.uMid.value as THREE.Color).setRGB(0.18, 0.08, 0.24);
      (skyMat.uniforms.uHorizon.value as THREE.Color).setRGB(0.36, 0.22, 0.14);
      neonBlueMat.color.setHex(0xfbbf24);
      neonBlueMat.emissive.setHex(0xd97706);
      ringMat.color.setHex(0xfde68a);
      cloudMat.color.setHex(0xf59e0b);
    } else {
      (skyMat.uniforms.uZenith.value as THREE.Color).setRGB(0.028, 0.048, 0.13);
      (skyMat.uniforms.uMid.value as THREE.Color).setRGB(0.085, 0.145, 0.34);
      (skyMat.uniforms.uHorizon.value as THREE.Color).setRGB(0.14, 0.36, 0.58);
      neonBlueMat.color.setHex(0x38bdf8);
      neonBlueMat.emissive.setHex(0x0ea5e9);
      ringMat.color.setHex(0x7dd3fc);
      cloudMat.color.setHex(0xa5b4fc);
    }
  };

  return { group, update, setAtmosphere };
}
