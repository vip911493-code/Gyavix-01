import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { resolveAppearanceSpec } from '../game/economy';
import { applyPlayerAppearance, createPlayerModel, PlayerRig } from '../game/models';
import { PlayerAppearance } from '../game/types';

interface CharacterPreviewCanvasProps {
  appearance: PlayerAppearance;
}

export const CharacterPreviewCanvas: React.FC<CharacterPreviewCanvasProps> = ({
  appearance,
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const rigRef = useRef<PlayerRig | null>(null);
  const pedestalRingMatRef = useRef<THREE.MeshBasicMaterial | null>(null);
  const dragYawRef = useRef(0.35);
  const pointerDownRef = useRef<{ id: number; x: number } | null>(null);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));

    const w = Math.max(80, mount.clientWidth || 180);
    const h = Math.max(80, mount.clientHeight || 120);
    renderer.setSize(w, h, false);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, w / h, 0.1, 40);
    camera.position.set(0, 0.42, 3.15);
    camera.lookAt(0, 0.16, 0);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTex = pmrem.fromScene(roomEnv, 0.04).texture;
    roomEnv.dispose();
    scene.environment = envTex;
    scene.environmentIntensity = 0.9;
    pmrem.dispose();

    const hemi = new THREE.HemisphereLight(0xa5d8ff, 0x0f172a, 0.9);
    scene.add(hemi);

    const key = new THREE.DirectionalLight(0xffe6cc, 2.0);
    key.position.set(2.8, 4.2, 3.5);
    scene.add(key);

    const rim = new THREE.DirectionalLight(0x38bdf8, 1.15);
    rim.position.set(-3.0, 1.2, -2.8);
    scene.add(rim);

    // Holographic Hangar Pedestal
    const pedestal = new THREE.Group();
    pedestal.position.y = -0.58;
    const baseDisc = new THREE.Mesh(
      new THREE.CylinderGeometry(0.74, 0.86, 0.1, 32),
      new THREE.MeshStandardMaterial({
        color: 0x0f172a,
        metalness: 0.85,
        roughness: 0.25,
      }),
    );
    pedestal.add(baseDisc);

    const spec = resolveAppearanceSpec(appearance);
    const ringMat = new THREE.MeshBasicMaterial({
      color: spec.energyEmissiveHex,
      transparent: true,
      opacity: 0.85,
    });
    pedestalRingMatRef.current = ringMat;

    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.022, 8, 36), ringMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.06;
    pedestal.add(ring);
    scene.add(pedestal);

    const rig = createPlayerModel(appearance);
    rig.root.position.set(0, -0.04, 0);
    scene.add(rig.root);
    rigRef.current = rig;

    let rafId = 0;
    const startMs = performance.now();
    const tick = () => {
      const t = (performance.now() - startMs) * 0.001;
      if (!pointerDownRef.current) {
        dragYawRef.current += 0.0065;
      }
      rig.bodyGroup.rotation.y = dragYawRef.current;
      rig.pelvisGroup.position.y = 0.48 + Math.sin(t * 2.2) * 0.022;
      rig.coreReactor.rotation.y = t * 1.9;
      rig.coreReactor.rotation.x = Math.sin(t * 1.4) * 0.3;
      rig.gravityRing.rotation.z = t * 1.5;
      rig.leftThrusterFlame.scale.set(0.65, 0.45 + Math.sin(t * 14) * 0.12, 0.65);
      rig.rightThrusterFlame.scale.set(0.65, 0.45 + Math.cos(t * 14) * 0.12, 0.65);
      ring.rotation.z = -t * 0.6;

      renderer?.render(scene, camera);
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);

    const resize = () => {
      if (!mount || !renderer) return;
      const nw = Math.max(80, mount.clientWidth);
      const nh = Math.max(80, mount.clientHeight);
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh, false);
    };
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    ro?.observe(mount);

    return () => {
      cancelAnimationFrame(rafId);
      ro?.disconnect();
      rigRef.current = null;
      pedestalRingMatRef.current = null;
      scene.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.geometry) mesh.geometry.dispose();
        if (mesh.material) {
          const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          mats.forEach((m) => m.dispose());
        }
      });
      envTex.dispose();
      renderer?.dispose();
      if (renderer && renderer.domElement.parentElement === mount) {
        mount.removeChild(renderer.domElement);
      }
    };
    // Mount preview WebGL scene once
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const rig = rigRef.current;
    if (!rig) return;
    applyPlayerAppearance(rig, appearance);
    const spec = resolveAppearanceSpec(appearance);
    rig.ringMaterial.color.setHex(spec.energyEmissiveHex);
    rig.ringMaterial.emissive.setHex(spec.energyEmissiveHex);
    rig.bootMaterials.forEach((m) => {
      m.color.setHex(spec.energyEmissiveHex);
      m.emissive.setHex(spec.energyEmissiveHex);
    });
    pedestalRingMatRef.current?.color.setHex(spec.energyEmissiveHex);
  }, [appearance]);

  return (
    <div
      ref={mountRef}
      onPointerDown={(e) => {
        const rotated = window.matchMedia?.('(orientation: portrait)').matches ?? false;
        pointerDownRef.current = { id: e.pointerId, x: rotated ? e.clientY : e.clientX };
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        if (pointerDownRef.current?.id !== e.pointerId) return;
        const rotated = window.matchMedia?.('(orientation: portrait)').matches ?? false;
        const pos = rotated ? e.clientY : e.clientX;
        const dx = pos - pointerDownRef.current.x;
        pointerDownRef.current.x = pos;
        dragYawRef.current += dx * 0.014;
      }}
      onPointerUp={(e) => {
        if (pointerDownRef.current?.id === e.pointerId) {
          pointerDownRef.current = null;
        }
      }}
      onPointerCancel={() => {
        pointerDownRef.current = null;
      }}
      aria-label="3D character customization preview, drag to rotate"
      className="w-full h-full min-h-0 cursor-grab active:cursor-grabbing touch-none select-none"
    />
  );
};
