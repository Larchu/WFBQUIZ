import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { GamePhase, Team } from '../shared/types';
import { LOGO_ASSET_PATH } from '../shared/types';

export type CameraPreset = 'AUTO' | 'LOBBY' | 'SONG' | 'LIGHTHOUSE' | 'PODIUM';

export interface Stage3DProps {
  phase: GamePhase;
  isPlayingAudio: boolean;
  teams: Team[];
  activeBuzzerTeamId: string | null;
  activeBuzzerColor: string | null;
  stealActive: boolean;
  stealTargetTeamId: string | null;
  cameraPreset: CameraPreset;
  confettiTrigger: number;
  confettiColor: string | null;
  flashTrigger: number;
  reactionTrigger: number;
}

// Reusable scratch math objects (zero GC allocations inside render loop)
const _vec3 = new THREE.Vector3();
const _targetPos = new THREE.Vector3();
const _targetLook = new THREE.Vector3();
const _lookCurrent = new THREE.Vector3(0, 2.6, 0);
const _quat = new THREE.Quaternion();
const _euler = new THREE.Euler();
const _scale = new THREE.Vector3();
const _mat4 = new THREE.Matrix4();
const _color = new THREE.Color();
const _beamTargetColor = new THREE.Color();

function detectSoftwareWebGL(): boolean {
  if (typeof document === 'undefined') return true;
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function createGraniteBumpTexture(anisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);

  // Subtle ashlar stone blocks + fine grain
  const rows = 8;
  const rowH = size / rows;
  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * 32;
    for (let x = -32; x < size + 32; x += 64) {
      const shade = 112 + ((r * 37 + x * 13) % 44);
      ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
      ctx.fillRect(x + offset + 2, r * rowH + 2, 60, rowH - 4);
    }
  }
  for (let i = 0; i < 3200; i++) {
    const x = (i * 73) % size;
    const y = (i * 197) % size;
    const v = 90 + ((i * 29) % 85);
    ctx.fillStyle = `rgba(${v},${v},${v},0.35)`;
    ctx.fillRect(x, y, 2, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.anisotropy = anisotropy;
  return tex;
}

function createVinylTexture(anisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const cx = size / 2;
  const cy = size / 2;

  ctx.fillStyle = '#0B0F17';
  ctx.fillRect(0, 0, size, size);

  // Grooves
  for (let r = 88; r < 250; r += 2.2) {
    const alpha = 0.08 + ((Math.sin(r * 0.85) + 1) * 0.06);
    ctx.strokeStyle = `rgba(210, 224, 242, ${alpha.toFixed(3)})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Anisotropic vinyl sheen wedges
  const sheen = ctx.createConicGradient(0, cx, cy);
  sheen.addColorStop(0, 'rgba(255,215,150,0.0)');
  sheen.addColorStop(0.12, 'rgba(255,215,150,0.16)');
  sheen.addColorStop(0.24, 'rgba(255,215,150,0.0)');
  sheen.addColorStop(0.5, 'rgba(46,196,182,0.0)');
  sheen.addColorStop(0.62, 'rgba(255,215,150,0.15)');
  sheen.addColorStop(0.76, 'rgba(255,215,150,0.0)');
  sheen.addColorStop(1, 'rgba(255,215,150,0.0)');
  ctx.fillStyle = sheen;
  ctx.beginPath();
  ctx.arc(cx, cy, 250, 0, Math.PI * 2);
  ctx.fill();

  // Rainbow World Family center label
  const rings = [
    { r: 84, color: '#E85D3F' },
    { r: 72, color: '#F5A524' },
    { r: 60, color: '#22C55E' },
    { r: 48, color: '#2EC4B6' },
    { r: 36, color: '#3B82F6' },
    { r: 24, color: '#6D28D9' },
  ];
  for (const ring of rings) {
    ctx.fillStyle = ring.color;
    ctx.beginPath();
    ctx.arc(cx, cy, ring.r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Gold center spindle ring & hole
  ctx.fillStyle = '#07111F';
  ctx.beginPath();
  ctx.arc(cx, cy, 9, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  return tex;
}

function createSkyBackdropTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // SphereGeometry equator (horizon y=0) sits at v=0.5 (canvas y=256)
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0.0, '#040B16');
  grad.addColorStop(0.24, '#071428');
  grad.addColorStop(0.36, '#122746');
  grad.addColorStop(0.43, '#383250');
  grad.addColorStop(0.468, '#8C3E38');
  grad.addColorStop(0.495, '#E26A36');
  grad.addColorStop(0.515, '#F5A524');
  grad.addColorStop(0.545, '#132742');
  grad.addColorStop(1.0, '#07111F');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle golden-coral Fisterra sunset disc glow centered along -Z (u=0.5 with skyDome.rotation.y=PI/2)
  const sun = ctx.createRadialGradient(256, 258, 6, 256, 258, 165);
  sun.addColorStop(0, 'rgba(255, 232, 168, 0.82)');
  sun.addColorStop(0.22, 'rgba(245, 165, 36, 0.44)');
  sun.addColorStop(0.54, 'rgba(232, 93, 63, 0.16)');
  sun.addColorStop(1, 'rgba(9, 22, 40, 0)');
  ctx.fillStyle = sun;
  ctx.fillRect(0, 90, 512, 240);

  // Soft twilight cloud ribbons across the sunset band
  ctx.fillStyle = 'rgba(248, 185, 118, 0.08)';
  for (let i = 0; i < 6; i++) {
    const cx = 64 + i * 76;
    const cy = 222 + (i % 3) * 10;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 52 + (i % 2) * 20, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Quiet starfield in upper Atlantic night sky (strictly above horizon glow)
  for (let i = 0; i < 180; i++) {
    const x = (i * 97 + (i % 7) * 23) % 512;
    const y = 10 + ((i * 53) % 192);
    const fade = Math.max(0.12, 1 - y / 215);
    const alpha = (0.25 + ((i * 19) % 55) / 100) * fade;
    const r = i % 11 === 0 ? 1.45 : 0.85;
    ctx.fillStyle = `rgba(247, 243, 235, ${alpha.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const g = ctx.createRadialGradient(64, 64, 8, 64, 64, 62);
  g.addColorStop(0, 'rgba(2, 6, 14, 0.65)');
  g.addColorStop(0.55, 'rgba(2, 6, 14, 0.28)');
  g.addColorStop(1, 'rgba(2, 6, 14, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  return new THREE.CanvasTexture(canvas);
}

function createMilestoneLabelTexture(anisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#0F2A56';
  ctx.fillRect(0, 0, 256, 128);
  ctx.strokeStyle = '#F5A524';
  ctx.lineWidth = 6;
  ctx.strokeRect(6, 6, 244, 116);
  ctx.fillStyle = '#F5A524';
  ctx.font = 'bold 46px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('0,00 km', 128, 56);
  ctx.fillStyle = '#F7F3EB';
  ctx.font = '600 18px sans-serif';
  ctx.fillText('FISTERRA', 128, 98);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  return tex;
}

export function FisterraStage3D(props: Stage3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const propsRef = useRef<Stage3DProps>(props);
  propsRef.current = props;
  const [contextLost, setContextLost] = useState(false);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setContextLost(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    renderer.setSize(width, height);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';

    const maxAniso = renderer.capabilities.getMaxAnisotropy();

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const handleContextRestored = () => setContextLost(false);
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

    // Scene & horizon-matched fog
    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#0B1B31');
    scene.fog = new THREE.FogExp2('#10223A', 0.0115);

    // Studio environment reflection via RoomEnvironment (same on GPU and software GL)
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    scene.environmentIntensity = 0.45;
    pmrem.dispose();

    // Camera
    const camera = new THREE.PerspectiveCamera(44, width / height, 0.2, 180);
    camera.position.set(0, 6.3, 19.6);
    _lookCurrent.set(0, 4.3, -3.5);
    camera.lookAt(_lookCurrent);

    // Disposables registry
    const geometries: THREE.BufferGeometry[] = [];
    const materials: THREE.Material[] = [];
    const textures: THREE.Texture[] = [envTex];
    const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
      geometries.push(g);
      return g;
    };
    const trackMat = <T extends THREE.Material>(m: T): T => {
      materials.push(m);
      return m;
    };
    const trackTex = <T extends THREE.Texture>(t: T): T => {
      textures.push(t);
      return t;
    };

    const graniteBump = trackTex(createGraniteBumpTexture(maxAniso));
    const vinylTex = trackTex(createVinylTexture(maxAniso));
    const skyTex = trackTex(createSkyBackdropTexture());
    const contactShadowTex = trackTex(createContactShadowTexture());
    const milestoneTex = trackTex(createMilestoneLabelTexture(maxAniso));

    // Sky dome enclosing outdoor horizon
    const skyGeo = trackGeo(new THREE.SphereGeometry(95, 28, 20));
    const skyMat = trackMat(
      new THREE.MeshBasicMaterial({
        map: skyTex,
        side: THREE.BackSide,
        fog: false,
      })
    );
    const skyDome = new THREE.Mesh(skyGeo, skyMat);
    skyDome.position.y = 0.2;
    skyDome.rotation.y = Math.PI / 2;
    scene.add(skyDome);

    // 3-Point Warm/Cool Sunset Lighting Rig (1 shadow caster with tight frustum)
    const hemiLight = new THREE.HemisphereLight('#5C8FD1', '#0B1A2E', 0.85);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight('#FFC478', 1.9);
    keyLight.position.set(14, 18, 11);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.left = -16;
    keyLight.shadow.camera.right = 16;
    keyLight.shadow.camera.top = 16;
    keyLight.shadow.camera.bottom = -16;
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 48;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#E85D3F', 1.05);
    rimLight.position.set(-14, 7, -18);
    scene.add(rimLight);

    const lighthousePoint = new THREE.PointLight('#F5A524', 28, 42, 1.6);
    lighthousePoint.position.set(-6.4, 9.75, -7.2);
    scene.add(lighthousePoint);

    const stageAccentLight = new THREE.PointLight('#2EC4B6', 10, 26, 1.8);
    stageAccentLight.position.set(5.5, 4.2, 4.5);
    scene.add(stageAccentLight);

    // --- 1. ANIMATED ATLANTIC OCEAN ---
    const oceanGeo = trackGeo(new THREE.PlaneGeometry(160, 160, 44, 44));
    oceanGeo.rotateX(-Math.PI / 2);
    const oceanPos = oceanGeo.attributes.position as THREE.BufferAttribute;
    const oceanBaseY = new Float32Array(oceanPos.count);
    for (let i = 0; i < oceanPos.count; i++) {
      oceanBaseY[i] = oceanPos.getY(i);
    }
    const oceanMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#0C2642',
        roughness: 0.24,
        metalness: 0.55,
        flatShading: true,
      })
    );
    const oceanMesh = new THREE.Mesh(oceanGeo, oceanMat);
    oceanMesh.position.y = -0.6;
    oceanMesh.receiveShadow = true;
    scene.add(oceanMesh);

    // Sunset shimmer ribbon across the distant water
    const shimmerGeo = trackGeo(new THREE.PlaneGeometry(7.5, 68));
    shimmerGeo.rotateX(-Math.PI / 2);
    const shimmerMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: '#F5A524',
        transparent: true,
        opacity: 0.14,
        depthWrite: false,
      })
    );
    const shimmer = new THREE.Mesh(shimmerGeo, shimmerMat);
    shimmer.position.set(0, -0.45, -36);
    scene.add(shimmer);

    // --- 2. GRANITE HEADLAND TERRACE & ROCK OUTCROPS ---
    const graniteMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#344154',
        roughness: 0.88,
        metalness: 0.08,
        bumpMap: graniteBump,
        bumpScale: 0.12,
      })
    );
    const slateDeckMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#132238',
        roughness: 0.68,
        metalness: 0.18,
        bumpMap: graniteBump,
        bumpScale: 0.04,
      })
    );
    const brassMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#D8A24A',
        roughness: 0.26,
        metalness: 0.88,
      })
    );
    const driftwoodMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#5F4636',
        roughness: 0.82,
        metalness: 0.06,
        bumpMap: graniteBump,
        bumpScale: 0.09,
      })
    );

    const headlandGroup = new THREE.Group();
    const baseCliff = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(12.2, 16.5, 2.2, 12)),
      graniteMat
    );
    baseCliff.position.set(0, -0.5, -2.5);
    baseCliff.receiveShadow = true;
    headlandGroup.add(baseCliff);

    const upperTerrace = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(9.6, 10.6, 0.45, 24)),
      slateDeckMat
    );
    upperTerrace.position.set(0, 0.72, 0.6);
    upperTerrace.receiveShadow = true;
    headlandGroup.add(upperTerrace);

    const terraceTrim = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(9.55, 0.09, 10, 48)),
      brassMat
    );
    terraceTrim.rotation.x = Math.PI / 2;
    terraceTrim.position.set(0, 0.96, 0.6);
    headlandGroup.add(terraceTrim);

    // Lighthouse rocky promontory (back-left vista landmark)
    const faroCliff = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(4.4, 7.2, 3.2, 9)),
      graniteMat
    );
    faroCliff.position.set(-6.4, 0.8, -7.2);
    faroCliff.receiveShadow = true;
    headlandGroup.add(faroCliff);

    // Coastal rock outcrops (InstancedMesh with scale ±15% & tint variation)
    const rockGeo = trackGeo(new THREE.DodecahedronGeometry(1.15, 0));
    const rockMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#ffffff',
        roughness: 0.92,
        metalness: 0.04,
        flatShading: true,
      })
    );
    const rockCount = 26;
    const rockInst = new THREE.InstancedMesh(rockGeo, rockMat, rockCount);
    rockInst.receiveShadow = true;
    for (let i = 0; i < rockCount; i++) {
      const angle = (i / rockCount) * Math.PI * 2;
      const dist = 12.2 + (i % 4) * 2.1;
      const rx = Math.cos(angle) * dist;
      const rz = Math.sin(angle) * dist - 3;
      const s = 0.75 + ((i * 17) % 10) * 0.09;
      _vec3.set(rx, -0.45 + (i % 3) * 0.16, rz);
      _euler.set((i * 0.6) % 3, (i * 1.1) % 6, (i * 0.4) % 3);
      _quat.setFromEuler(_euler);
      _scale.set(s * 1.35, s * 0.68, s * 1.1);
      _mat4.compose(_vec3, _quat, _scale);
      rockInst.setMatrixAt(i, _mat4);
      const shade = 0.1 + ((i * 7) % 10) * 0.008;
      _color.setRGB(shade, shade * 1.15, shade * 1.4);
      rockInst.setColorAt(i, _color);
    }
    rockInst.instanceMatrix.needsUpdate = true;
    if (rockInst.instanceColor) rockInst.instanceColor.needsUpdate = true;
    rockInst.computeBoundingSphere();
    headlandGroup.add(rockInst);
    scene.add(headlandGroup);

    // --- 3. CABO FISTERRA OCTAGONAL LIGHTHOUSE (Composite 10-part THREE.Group) ---
    const lighthouse = new THREE.Group();
    lighthouse.position.set(-6.4, 2.38, -7.2); // grounded flush on faroCliff top

    // Keeper's granite house annex
    const houseMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#CFD5DE',
        roughness: 0.76,
        metalness: 0.05,
        bumpMap: graniteBump,
        bumpScale: 0.06,
      })
    );
    const roofMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#8C3F2D',
        roughness: 0.72,
        metalness: 0.1,
      })
    );
    const house = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.2, 1.5, 2.2)), houseMat);
    house.position.set(1.5, 0.75, 0.3);
    house.castShadow = !isSoftwareGl;
    house.receiveShadow = true;
    lighthouse.add(house);

    const houseRoof = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.45, 0.28, 2.45)), roofMat);
    houseRoof.position.set(1.5, 1.62, 0.3);
    lighthouse.add(houseRoof);

    // Warm glowing keeper's windows
    const winMat = trackMat(
      new THREE.MeshBasicMaterial({ color: '#FFD07A' })
    );
    for (const wx of [0.85, 2.15]) {
      const win = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.42, 0.56)), winMat);
      win.position.set(wx, 0.85, 1.42);
      lighthouse.add(win);
    }

    // Tower plinth (octagonal)
    const plinth = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(1.42, 1.65, 1.1, 8)),
      graniteMat
    );
    plinth.position.y = 0.55;
    plinth.castShadow = !isSoftwareGl;
    lighthouse.add(plinth);

    // Main octagonal granite tower
    const towerMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#8D99A8',
        roughness: 0.8,
        metalness: 0.08,
        bumpMap: graniteBump,
        bumpScale: 0.1,
      })
    );
    const tower = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(1.02, 1.34, 5.2, 8)),
      towerMat
    );
    tower.position.y = 3.65;
    tower.castShadow = !isSoftwareGl;
    tower.receiveShadow = true;
    lighthouse.add(tower);

    // Vertical warm stair-slit windows flush on the front-right octagonal face
    const faceAngle = Math.PI / 8;
    for (const wy of [2.45, 4.35]) {
      const t = (wy - 1.05) / 5.2;
      const rAtY = 1.34 - t * (1.34 - 1.02);
      const apothem = rAtY * Math.cos(Math.PI / 8) + 0.02;
      const slit = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(0.22, 0.5)), winMat);
      slit.position.set(Math.sin(faceAngle) * apothem, wy, Math.cos(faceAngle) * apothem);
      slit.rotation.y = faceAngle;
      slit.rotation.x = -0.055;
      lighthouse.add(slit);
    }

    // Gallery cornice & brass railing
    const cornice = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(1.48, 1.08, 0.42, 8)),
      graniteMat
    );
    cornice.position.y = 6.38;
    lighthouse.add(cornice);

    const railRing = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(1.38, 0.045, 8, 16)),
      brassMat
    );
    railRing.rotation.x = Math.PI / 2;
    railRing.position.y = 6.95;
    lighthouse.add(railRing);

    // Glass lantern cupola (depthWrite: false)
    const glassMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: '#FFF2CC',
        roughness: 0.1,
        metalness: 0.1,
        transparent: true,
        opacity: isSoftwareGl ? 0.36 : 0.42,
        depthWrite: false,
      })
    );
    const lanternGlass = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.86, 0.86, 1.2, 12)),
      glassMat
    );
    lanternGlass.position.y = 7.18;
    lanternGlass.renderOrder = 3;
    lighthouse.add(lanternGlass);

    // Inner bright Fresnel bulb core
    const bulbMat = trackMat(
      new THREE.MeshBasicMaterial({ color: '#FFE08A' })
    );
    const bulb = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.46, 16, 12)), bulbMat);
    bulb.position.y = 7.18;
    lighthouse.add(bulb);

    // Copper dome & finial
    const copperMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#2B5B57',
        roughness: 0.36,
        metalness: 0.72,
      })
    );
    const dome = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.92, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2)),
      copperMat
    );
    dome.position.y = 7.75;
    lighthouse.add(dome);

    const finial = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.11, 0.65, 8)), brassMat);
    finial.position.y = 8.95;
    lighthouse.add(finial);

    // Rotating double volumetric light beam cones
    const beamPivot = new THREE.Group();
    beamPivot.position.y = 7.22;
    const beamGeo = trackGeo(new THREE.ConeGeometry(3.4, 24, 18, 1, true));
    beamGeo.translate(0, -12, 0);
    beamGeo.rotateZ(Math.PI / 2);
    const beamMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: '#F5A524',
        transparent: true,
        opacity: 0.15,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    const beamA = new THREE.Mesh(beamGeo, beamMat);
    const beamB = new THREE.Mesh(beamGeo, beamMat);
    beamB.rotation.y = Math.PI;
    beamPivot.add(beamA, beamB);
    lighthouse.add(beamPivot);

    scene.add(lighthouse);

    // --- 4. 0,00 KM PILGRIM MILESTONE (right-rear terrace landmark) ---
    const milestone = new THREE.Group();
    milestone.position.set(6.9, 0.94, -3.4);
    milestone.rotation.y = -0.42;
    const msBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.1, 0.25, 0.7)), graniteMat);
    msBase.position.y = 0.125;
    const msBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.76, 1.65, 0.44)), graniteMat);
    msBody.position.y = 1.02;
    msBody.castShadow = !isSoftwareGl;
    const msPlaque = new THREE.Mesh(
      trackGeo(new THREE.PlaneGeometry(0.64, 0.34)),
      trackMat(new THREE.MeshStandardMaterial({ map: milestoneTex, roughness: 0.35, metalness: 0.2 }))
    );
    msPlaque.position.set(0, 1.38, 0.23);
    const msCap = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.45, 0.32, 4)), brassMat);
    msCap.rotation.y = Math.PI / 4;
    msCap.position.y = 2.0;
    milestone.add(msBase, msBody, msPlaque, msCap);
    scene.add(milestone);

    // --- 5. WORLD FAMILY DISCO-BALL & VIEIRA SCALLOP CREST (floating centerpiece backdrop) ---
    const crestGroup = new THREE.Group();
    crestGroup.position.set(0, 5.2, -6.5);

    const crestOuterRing = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(2.05, 0.11, 12, 48)),
      brassMat
    );
    crestGroup.add(crestOuterRing);

    // Vieira scallop golden rays behind the medallion
    for (let i = 0; i < 11; i++) {
      const a = ((i - 5) / 5) * (Math.PI * 0.46);
      const ray = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.11, 0.65, 0.06)),
        brassMat
      );
      ray.position.set(Math.sin(a) * 2.42, Math.cos(a) * 2.42 - 0.15, -0.08);
      ray.rotation.z = -a;
      crestGroup.add(ray);
    }

    const logoMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#ffffff',
        roughness: 0.22,
        metalness: 0.28,
      })
    );
    const texLoader = new THREE.TextureLoader();
    texLoader.load(
      LOGO_ASSET_PATH,
      (loaded) => {
        loaded.colorSpace = THREE.SRGBColorSpace;
        loaded.anisotropy = maxAniso;
        // Center-crop slightly to cover the circular brass medallion edge-to-edge without black corners
        const img = loaded.image as { width?: number; height?: number } | undefined;
        const aspect = img && img.width && img.height ? img.width / img.height : 1;
        loaded.center.set(0.5, 0.5);
        if (aspect > 1) {
          loaded.repeat.set(0.92 / aspect, 0.92);
        } else {
          loaded.repeat.set(0.92, 0.92 * aspect);
        }
        textures.push(loaded);
        logoMat.map = loaded;
        logoMat.needsUpdate = true;
      },
      undefined,
      () => {
        logoMat.color.set('#F5A524');
      }
    );
    // Brass medallion body + upright front/back CircleGeometry faces (avoids sideways CylinderGeometry cap UVs)
    const logoRim = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(1.94, 1.94, 0.16, 48)),
      brassMat
    );
    logoRim.rotation.x = Math.PI / 2;
    const logoFaceGeo = trackGeo(new THREE.CircleGeometry(1.92, 48));
    const logoFront = new THREE.Mesh(logoFaceGeo, logoMat);
    logoFront.position.z = 0.086;
    const logoBack = new THREE.Mesh(logoFaceGeo, logoMat);
    logoBack.position.z = -0.086;
    logoBack.rotation.y = Math.PI;
    crestGroup.add(logoRim, logoFront, logoBack);
    scene.add(crestGroup);

    // --- 6. 3D VINYL TURNTABLE + 48 INSTANCED EQUALIZER COLUMNS ---
    const turntableGroup = new THREE.Group();
    turntableGroup.position.set(0, 13.5, -0.5); // parked & hidden above camera, swoops in for Song mode
    turntableGroup.visible = false;

    // Contact shadow below turntable on stage deck
    const ttShadow = new THREE.Mesh(
      trackGeo(new THREE.CircleGeometry(3.8, 32)),
      trackMat(
        new THREE.MeshBasicMaterial({
          map: contactShadowTex,
          transparent: true,
          opacity: 0.42,
          depthWrite: false,
        })
      )
    );
    ttShadow.rotation.x = -Math.PI / 2;
    ttShadow.position.set(0, 0.97, -0.5);
    scene.add(ttShadow);

    const ttPlinth = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(3.25, 3.55, 0.42, 32)),
      driftwoodMat
    );
    ttPlinth.castShadow = !isSoftwareGl;
    ttPlinth.receiveShadow = true;
    turntableGroup.add(ttPlinth);

    const ttRim = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(3.28, 0.08, 12, 48)),
      brassMat
    );
    ttRim.rotation.x = Math.PI / 2;
    ttRim.position.y = 0.21;
    turntableGroup.add(ttRim);

    const ttPlatter = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(2.68, 2.74, 0.16, 40)),
      trackMat(new THREE.MeshStandardMaterial({ color: '#9BA8B8', roughness: 0.28, metalness: 0.85 }))
    );
    ttPlatter.position.y = 0.3;
    turntableGroup.add(ttPlatter);

    const vinylDisc = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(2.58, 2.58, 0.05, 44)),
      [
        trackMat(new THREE.MeshStandardMaterial({ color: '#0B0F17', roughness: 0.35 })),
        trackMat(new THREE.MeshStandardMaterial({ map: vinylTex, roughness: 0.22, metalness: 0.35 })),
        trackMat(new THREE.MeshStandardMaterial({ color: '#0B0F17', roughness: 0.35 })),
      ]
    );
    vinylDisc.position.y = 0.41;
    turntableGroup.add(vinylDisc);

    const spindle = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.06, 0.06, 0.24, 12)),
      brassMat
    );
    spindle.position.y = 0.5;
    turntableGroup.add(spindle);

    // Golden counterweighted tonearm
    const tonearmPivot = new THREE.Group();
    tonearmPivot.position.set(2.55, 0.46, -1.65);
    const armBase = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.32, 0.38, 0.36, 16)),
      brassMat
    );
    const armCounter = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.18, 0.18, 0.34, 12)),
      brassMat
    );
    armCounter.rotation.x = Math.PI / 2;
    armCounter.position.set(0, 0.22, -0.45);
    const armTube = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.045, 0.045, 2.55, 10)),
      brassMat
    );
    armTube.rotation.x = Math.PI / 2;
    armTube.position.set(0, 0.22, 1.0);
    const headShell = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.24, 0.12, 0.42)),
      trackMat(new THREE.MeshStandardMaterial({ color: '#E85D3F', roughness: 0.3, metalness: 0.5 }))
    );
    headShell.position.set(-0.08, 0.18, 2.28);
    headShell.rotation.y = -0.35;
    tonearmPivot.add(armBase, armCounter, armTube, headShell);
    turntableGroup.add(tonearmPivot);

    // 48 Instanced 3D Equalizer Bars orbiting the turntable
    const eqCount = 48;
    const eqGeo = trackGeo(new THREE.BoxGeometry(0.16, 1, 0.16));
    eqGeo.translate(0, 0.5, 0);
    const eqMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#ffffff',
        emissive: '#F5A524',
        emissiveIntensity: 0.35,
        roughness: 0.25,
        metalness: 0.6,
      })
    );
    const eqInst = new THREE.InstancedMesh(eqGeo, eqMat, eqCount);
    eqInst.frustumCulled = false;
    for (let i = 0; i < eqCount; i++) {
      const ratio = i / eqCount;
      _color.setHSL(0.06 + ratio * 0.42, 0.85, 0.56);
      eqInst.setColorAt(i, _color);
    }
    if (eqInst.instanceColor) eqInst.instanceColor.needsUpdate = true;
    turntableGroup.add(eqInst);

    // Steal countdown glowing 3D ring around turntable
    const stealRingMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: '#E85D3F',
        transparent: true,
        opacity: 0,
      })
    );
    const stealRing = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(4.45, 0.11, 10, 64)),
      stealRingMat
    );
    stealRing.rotation.x = Math.PI / 2;
    stealRing.position.y = 0.25;
    turntableGroup.add(stealRing);

    scene.add(turntableGroup);

    // --- 7. TEAM BUZZER PODIUMS (up to 6 composite 4-part pods) ---
    interface PodHandle {
      group: THREE.Group;
      columnMat: THREE.MeshStandardMaterial;
      cap: THREE.Mesh;
      capMat: THREE.MeshStandardMaterial;
      shadow: THREE.Mesh;
      pressDepth: number;
    }
    const maxPods = 6;
    const pods: PodHandle[] = [];
    const podBaseGeo = trackGeo(new THREE.CylinderGeometry(0.68, 0.82, 0.28, 12));
    const podTrimGeo = trackGeo(new THREE.TorusGeometry(0.62, 0.045, 8, 24));
    const podColGeo = trackGeo(new THREE.CylinderGeometry(0.46, 0.56, 1.12, 16));
    const podCapGeo = trackGeo(new THREE.CylinderGeometry(0.44, 0.48, 0.24, 20));
    const podShadowGeo = trackGeo(new THREE.CircleGeometry(0.95, 20));

    for (let i = 0; i < maxPods; i++) {
      const g = new THREE.Group();
      const base = new THREE.Mesh(podBaseGeo, slateDeckMat);
      base.position.y = 0.14;
      const trim = new THREE.Mesh(podTrimGeo, brassMat);
      trim.rotation.x = Math.PI / 2;
      trim.position.y = 0.28;
      const colMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: '#F5A524',
          emissive: '#F5A524',
          emissiveIntensity: 0.22,
          roughness: 0.28,
          metalness: 0.3,
        })
      );
      const col = new THREE.Mesh(podColGeo, colMat);
      col.position.y = 0.84;
      col.castShadow = !isSoftwareGl;

      const capMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: '#E85D3F',
          emissive: '#E85D3F',
          emissiveIntensity: 0.28,
          roughness: 0.18,
          metalness: 0.15,
        })
      );
      const cap = new THREE.Mesh(podCapGeo, capMat);
      cap.position.y = 1.52;

      const shadow = new THREE.Mesh(
        podShadowGeo,
        trackMat(
          new THREE.MeshBasicMaterial({
            map: contactShadowTex,
            transparent: true,
            opacity: 0.4,
            depthWrite: false,
          })
        )
      );
      shadow.rotation.x = -Math.PI / 2;
      shadow.position.y = 0.02;

      g.add(shadow, base, trim, col, cap);
      g.position.y = 0.945; // flush on terrace
      scene.add(g);
      pods.push({ group: g, columnMat: colMat, cap, capMat, shadow, pressDepth: 0 });
    }

    // --- 8. 3D WINNERS PODIUM (visible in PODIUM phase) ---
    const podiumGroup = new THREE.Group();
    podiumGroup.position.set(0, -4.5, 1.2);
    const stepSpecs = [
      { x: -2.4, h: 1.9, color: '#9FB1C8' }, // 2nd
      { x: 0, h: 2.75, color: '#F5A524' },   // 1st
      { x: 2.4, h: 1.35, color: '#C86D3B' }, // 3rd
    ];
    for (const s of stepSpecs) {
      const blk = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(2.1, s.h, 1.9)),
        slateDeckMat
      );
      blk.position.set(s.x, s.h / 2, 0);
      const top = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(2.18, 0.14, 1.98)),
        trackMat(
          new THREE.MeshStandardMaterial({
            color: s.color,
            emissive: s.color,
            emissiveIntensity: 0.25,
            roughness: 0.25,
            metalness: 0.78,
          })
        )
      );
      top.position.set(s.x, s.h + 0.07, 0);
      podiumGroup.add(blk, top);
    }
    scene.add(podiumGroup);

    // --- 9. ATMOSPHERIC FLOATING LANTERNS (InstancedMesh, 60 embers) ---
    const lanternCount = 60;
    const lanternGeo = trackGeo(new THREE.OctahedronGeometry(0.11, 0));
    const lanternMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: '#FFD07A',
        transparent: true,
        opacity: 0.78,
      })
    );
    const lanternInst = new THREE.InstancedMesh(lanternGeo, lanternMat, lanternCount);
    lanternInst.frustumCulled = false;
    const lanternSeeds = Array.from({ length: lanternCount }, (_, i) => ({
      x: ((i * 37) % 36) - 18,
      y: ((i * 19) % 14) + 0.6,
      z: ((i * 53) % 32) - 18,
      speed: 0.22 + ((i * 13) % 10) * 0.045,
      phase: i * 0.7,
      scale: 0.65 + (i % 5) * 0.22,
    }));
    scene.add(lanternInst);

    // --- 10. POOLED 3D CONFETTI BURST (140 shards, zero-GC) ---
    const confettiCount = 140;
    const confettiGeo = trackGeo(new THREE.PlaneGeometry(0.24, 0.13));
    const confettiMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: '#ffffff',
        side: THREE.DoubleSide,
      })
    );
    const confettiInst = new THREE.InstancedMesh(confettiGeo, confettiMat, confettiCount);
    confettiInst.frustumCulled = false;
    const confettiPalette = ['#F5A524', '#E85D3F', '#2EC4B6', '#22C55E', '#F7F3EB', '#A78BFA'];
    const cPos = new Float32Array(confettiCount * 3);
    const cVel = new Float32Array(confettiCount * 3);
    const cRot = new Float32Array(confettiCount * 3);
    const cLife = new Float32Array(confettiCount);

    const spawnConfetti = (accentHex?: string | null, small = false) => {
      const count = small ? 36 : confettiCount;
      for (let i = 0; i < count; i++) {
        const idx = small ? (Math.floor(Math.random() * confettiCount)) : i;
        cPos[idx * 3] = (Math.random() - 0.5) * (small ? 10 : 4);
        cPos[idx * 3 + 1] = small ? 1.5 : 4.2 + Math.random() * 2.5;
        cPos[idx * 3 + 2] = (Math.random() - 0.5) * 4;
        const angle = Math.random() * Math.PI * 2;
        const speed = (small ? 2.5 : 4.5) + Math.random() * 5.2;
        cVel[idx * 3] = Math.cos(angle) * speed;
        cVel[idx * 3 + 1] = (small ? 5.5 : 7.5) + Math.random() * 6.5;
        cVel[idx * 3 + 2] = Math.sin(angle) * speed;
        cRot[idx * 3] = Math.random() * 6;
        cRot[idx * 3 + 1] = Math.random() * 6;
        cRot[idx * 3 + 2] = Math.random() * 6;
        cLife[idx] = small ? 1.8 + Math.random() * 1.1 : 3.2 + Math.random() * 1.6;

        const hex =
          accentHex && idx % 3 === 0
            ? accentHex
            : confettiPalette[idx % confettiPalette.length];
        _color.set(hex);
        confettiInst.setColorAt(idx, _color);
      }
      if (confettiInst.instanceColor) confettiInst.instanceColor.needsUpdate = true;
    };

    // Hide confetti initially
    for (let i = 0; i < confettiCount; i++) {
      _mat4.makeScale(0, 0, 0);
      confettiInst.setMatrixAt(i, _mat4);
    }
    confettiInst.instanceMatrix.needsUpdate = true;
    scene.add(confettiInst);

    // Pre-warm shaders on real GPUs
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    let lastConfetti = propsRef.current.confettiTrigger;
    let lastFlash = propsRef.current.flashTrigger;
    let lastReaction = propsRef.current.reactionTrigger;
    let flashEnergy = 0;

    // Resize observer
    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const ro = new ResizeObserver(handleResize);
    ro.observe(container);
    window.addEventListener('resize', handleResize);

    // Software-WebGL fence-synced pacing helper
    let frameId = 0;
    let disposed = false;
    let lastTime = performance.now();
    let elapsed = 0;

    const afterDraw = (cb: () => void) => {
      if (disposed) return;
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl && typeof gl.fenceSync === 'function'
        ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)
        : null;
      if (gl) gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync && gl) gl.deleteSync(sync);
          return;
        }
        const status = sync && gl ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (status === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 8);
        } else {
          if (sync && gl) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 85);
        }
      };
      frameId = window.setTimeout(poll, 8);
    };

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const rawDt = (now - lastTime) / 1000;
      lastTime = now;
      const dt = Math.min(Math.max(rawDt, 0.001), 0.05);
      const motionScale = reducedMotion ? 0.15 : 1;
      elapsed += dt * motionScale;

      const p = propsRef.current;

      // Detect imperative triggers
      if (p.confettiTrigger !== lastConfetti) {
        lastConfetti = p.confettiTrigger;
        spawnConfetti(p.confettiColor, false);
      }
      if (p.flashTrigger !== lastFlash) {
        lastFlash = p.flashTrigger;
        flashEnergy = 1;
      }
      if (p.reactionTrigger !== lastReaction) {
        lastReaction = p.reactionTrigger;
        spawnConfetti('#F5A524', true);
      }
      flashEnergy = THREE.MathUtils.damp(flashEnergy, 0, 3.2, dt);

      // 1. Animate Atlantic waves (low CPU cost)
      for (let i = 0; i < oceanPos.count; i++) {
        const ox = oceanPos.getX(i);
        const oz = oceanPos.getZ(i);
        const wave =
          Math.sin(ox * 0.14 + elapsed * 0.9) * 0.24 +
          Math.cos(oz * 0.12 + elapsed * 0.72) * 0.2;
        oceanPos.setY(i, oceanBaseY[i] + wave);
      }
      oceanPos.needsUpdate = true;

      // 2. Rotate lighthouse beam & shift beam tint on buzz / steal
      const beamSpeed = p.stealActive ? 2.4 : p.phase === 'BUZZED' ? 0.25 : 0.52;
      beamPivot.rotation.y += dt * beamSpeed * motionScale;

      if (p.stealActive) {
        _beamTargetColor.set('#E85D3F');
      } else if (p.phase === 'BUZZED' && p.activeBuzzerColor) {
        _beamTargetColor.set(p.activeBuzzerColor);
      } else {
        _beamTargetColor.set('#F5A524');
      }
      beamMat.color.lerp(_beamTargetColor, 1 - Math.exp(-5 * dt));
      beamMat.opacity =
        (p.stealActive ? 0.22 + Math.sin(elapsed * 12) * 0.07 : 0.15) + flashEnergy * 0.28;
      lighthousePoint.color.copy(beamMat.color);
      lighthousePoint.intensity = 28 + flashEnergy * 60;

      // 3. Crest gentle levitation
      crestGroup.position.y = 5.3 + Math.sin(elapsed * 0.8) * 0.22;
      crestGroup.rotation.y = Math.sin(elapsed * 0.35) * 0.18;

      // 4. Turntable descend/raise & spinning vinyl + 48 EQ bars
      const showTurntable =
        p.phase === 'SONG_PLAYING' || p.phase === 'BUZZED' || p.phase === 'STEAL_WINDOW';
      const targetTtY = showTurntable ? 2.15 : 13.5;
      turntableGroup.position.y = THREE.MathUtils.damp(turntableGroup.position.y, targetTtY, 8.0, dt);
      turntableGroup.visible = showTurntable || turntableGroup.position.y < 12.6;
      turntableGroup.rotation.x = THREE.MathUtils.damp(
        turntableGroup.rotation.x,
        showTurntable ? 0.22 : 0,
        3.5,
        dt
      );
      (ttShadow.material as THREE.MeshBasicMaterial).opacity = THREE.MathUtils.damp(
        (ttShadow.material as THREE.MeshBasicMaterial).opacity,
        showTurntable ? 0.45 : 0,
        4,
        dt
      );

      if (p.isPlayingAudio && p.phase === 'SONG_PLAYING') {
        vinylDisc.rotation.y -= dt * 2.2 * motionScale;
      }
      const targetArmAngle = p.isPlayingAudio && p.phase === 'SONG_PLAYING' ? 0.46 : -0.1;
      tonearmPivot.rotation.y = THREE.MathUtils.damp(tonearmPivot.rotation.y, targetArmAngle, 4.5, dt);

      // Update 48 EQ bars around the turntable
      for (let i = 0; i < eqCount; i++) {
        const a = (i / eqCount) * Math.PI * 2;
        const radius = 3.85;
        let h = 0.22;
        if (p.phase === 'SONG_PLAYING' && p.isPlayingAudio) {
          h =
            0.35 +
            Math.abs(Math.sin(elapsed * 6.5 + i * 0.55)) * 1.15 +
            Math.abs(Math.cos(elapsed * 3.8 - i * 0.28)) * 0.65;
        } else if (p.stealActive) {
          h = 0.35 + Math.abs(Math.sin(elapsed * 11 + i * 0.4)) * 0.85;
        } else if (p.phase === 'BUZZED') {
          h = 0.45 + Math.sin(i * 0.5) * 0.12;
        }
        _vec3.set(Math.cos(a) * radius, 0.08, Math.sin(a) * radius);
        _euler.set(0, -a, 0);
        _quat.setFromEuler(_euler);
        _scale.set(1, h, 1);
        _mat4.compose(_vec3, _quat, _scale);
        eqInst.setMatrixAt(i, _mat4);
      }
      eqInst.instanceMatrix.needsUpdate = true;

      // Steal ring glow
      stealRingMat.opacity = THREE.MathUtils.damp(
        stealRingMat.opacity,
        p.stealActive ? 0.72 + Math.sin(elapsed * 14) * 0.22 : 0,
        8,
        dt
      );
      if (p.stealActive) {
        const pulse = 1 + Math.sin(elapsed * 10) * 0.04;
        stealRing.scale.set(pulse, pulse, 1);
      }

      // 5. Team Buzzer Podiums
      const visibleTeams = p.teams.slice(0, maxPods);
      const count = visibleTeams.length;
      const showPods = p.phase !== 'PODIUM';
      for (let i = 0; i < maxPods; i++) {
        const pod = pods[i];
        if (!showPods || i >= count) {
          pod.group.visible = false;
          continue;
        }
        pod.group.visible = true;
        const team = visibleTeams[i];
        const spread = count <= 2 ? 4.8 : count <= 4 ? 7.6 : 9.4;
        const ratio = count === 1 ? 0 : (i / (count - 1)) * 2 - 1;
        const px = ratio * (spread / 2);
        const pz = 4.6 - Math.abs(ratio) * 1.15;
        pod.group.position.x = THREE.MathUtils.damp(pod.group.position.x, px, 6, dt);
        pod.group.position.z = THREE.MathUtils.damp(pod.group.position.z, pz, 6, dt);
        pod.columnMat.color.set(team.color);
        pod.columnMat.emissive.set(team.color);

        const isWinner = p.phase === 'BUZZED' && p.activeBuzzerTeamId === team.id;
        const isStealTarget = p.stealActive && (!p.stealTargetTeamId || p.stealTargetTeamId === team.id);
        pod.columnMat.emissiveIntensity = isWinner
          ? 1.15
          : isStealTarget
            ? 0.6 + Math.sin(elapsed * 12) * 0.25
            : 0.22;
        pod.capMat.color.set(isWinner ? '#FFFFFF' : isStealTarget ? '#F5A524' : '#E85D3F');
        pod.capMat.emissive.set(isWinner ? team.color : isStealTarget ? '#F5A524' : '#E85D3F');
        pod.capMat.emissiveIntensity = isWinner ? 1.4 : 0.3;

        pod.pressDepth = THREE.MathUtils.damp(pod.pressDepth, isWinner ? 0.14 : 0, 14, dt);
        pod.cap.position.y = 1.52 - pod.pressDepth;
      }

      // 6. 3D Winners Podium lift
      const targetPodY = p.phase === 'PODIUM' ? 0.94 : -4.8;
      podiumGroup.position.y = THREE.MathUtils.damp(podiumGroup.position.y, targetPodY, 3.6, dt);

      // 7. Drifting floating lanterns
      for (let i = 0; i < lanternCount; i++) {
        const s = lanternSeeds[i];
        const y = ((s.y + elapsed * s.speed) % 15) + 0.5;
        const x = s.x + Math.sin(elapsed * 0.45 + s.phase) * 0.6;
        const z = s.z + Math.cos(elapsed * 0.35 + s.phase) * 0.5;
        _vec3.set(x, y, z);
        _euler.set(elapsed * 0.4 + s.phase, elapsed * 0.6, 0);
        _quat.setFromEuler(_euler);
        const sc = s.scale * (0.85 + Math.sin(elapsed * 2 + s.phase) * 0.18);
        _scale.set(sc, sc * 1.2, sc);
        _mat4.compose(_vec3, _quat, _scale);
        lanternInst.setMatrixAt(i, _mat4);
      }
      lanternInst.instanceMatrix.needsUpdate = true;

      // 8. Pooled 3D Confetti physics
      let confettiDirty = false;
      for (let i = 0; i < confettiCount; i++) {
        if (cLife[i] <= 0) continue;
        confettiDirty = true;
        cLife[i] -= dt;
        if (cLife[i] <= 0) {
          _mat4.makeScale(0, 0, 0);
          confettiInst.setMatrixAt(i, _mat4);
          continue;
        }
        cVel[i * 3 + 1] -= 9.5 * dt; // gravity
        cVel[i * 3] *= 0.985;
        cVel[i * 3 + 2] *= 0.985;
        cPos[i * 3] += cVel[i * 3] * dt;
        cPos[i * 3 + 1] += cVel[i * 3 + 1] * dt;
        cPos[i * 3 + 2] += cVel[i * 3 + 2] * dt;
        cRot[i * 3] += 4.2 * dt;
        cRot[i * 3 + 1] += 3.1 * dt;
        _vec3.set(cPos[i * 3], cPos[i * 3 + 1], cPos[i * 3 + 2]);
        _euler.set(cRot[i * 3], cRot[i * 3 + 1], cRot[i * 3 + 2]);
        _quat.setFromEuler(_euler);
        const fade = Math.min(1, cLife[i] * 1.5);
        _scale.set(fade, fade, fade);
        _mat4.compose(_vec3, _quat, _scale);
        confettiInst.setMatrixAt(i, _mat4);
      }
      if (confettiDirty) confettiInst.instanceMatrix.needsUpdate = true;

      // 9. Smooth damped camera choreography
      const effectiveCam =
        p.cameraPreset !== 'AUTO'
          ? p.cameraPreset
          : p.phase === 'PODIUM'
            ? 'PODIUM'
            : showTurntable
              ? 'SONG'
              : 'LOBBY';

      if (effectiveCam === 'SONG') {
        _targetPos.set(Math.sin(elapsed * 0.22) * 1.4, 6.2, 11.4);
        _targetLook.set(0, 2.35, -0.5);
      } else if (effectiveCam === 'LIGHTHOUSE') {
        _targetPos.set(-1.5, 5.4, 7.2);
        _targetLook.set(-6.0, 6.5, -7.2);
      } else if (effectiveCam === 'PODIUM') {
        _targetPos.set(Math.sin(elapsed * 0.28) * 1.6, 4.4, 11.2);
        _targetLook.set(0, 2.6, 0.5);
      } else {
        // LOBBY / QUESTION / WIDE scenic Fisterra framing with generous headroom above lighthouse finial
        _targetPos.set(Math.sin(elapsed * 0.14) * 1.6, 6.3, 19.6);
        _targetLook.set(0, 4.3, -3.5);
      }

      camera.position.x = THREE.MathUtils.damp(camera.position.x, _targetPos.x, 2.4, dt);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, _targetPos.y, 2.4, dt);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, _targetPos.z, 2.4, dt);

      _lookCurrent.x = THREE.MathUtils.damp(_lookCurrent.x, _targetLook.x, 2.8, dt);
      _lookCurrent.y = THREE.MathUtils.damp(_lookCurrent.y, _targetLook.y, 2.8, dt);
      _lookCurrent.z = THREE.MathUtils.damp(_lookCurrent.z, _targetLook.z, 2.8, dt);
      camera.lookAt(_lookCurrent);

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = window.requestAnimationFrame(tick);
      }
    };

    tick();

    return () => {
      disposed = true;
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      ro.disconnect();
      window.removeEventListener('resize', handleResize);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);
      for (const g of geometries) g.dispose();
      for (const m of materials) m.dispose();
      for (const t of textures) t.dispose();
      renderer.dispose();
    };
  }, []);

  if (contextLost) {
    return (
      <div
        className="fixed inset-0 flex flex-col items-center justify-center bg-gradient-to-b from-[#07111F] via-[#0F1E33] to-[#2B2028] text-center p-8"
        data-testid="stage-3d-fallback"
      >
        <img
          src={LOGO_ASSET_PATH}
          alt="World Family Bar Fisterra"
          className="h-44 w-44 rounded-full object-cover border border-warm-strong"
        />
        <p className="mt-4 font-display text-2xl font-semibold text-[#F7F3EB]">
          World Family Bar · Cabo Fisterra
        </p>
      </div>
    );
  }

  return (
    <div
      ref={mountRef}
      className="fixed inset-0 z-0 overflow-hidden bg-[#07111F]"
      data-testid="stage-3d-canvas"
      aria-hidden="true"
    />
  );
}
