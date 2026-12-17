import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export interface BotVex3DBotProps {
  mode: 'idle' | 'waiting';
  reducedMotion?: boolean;
  active?: boolean;
  className?: string;
}

function detectSoftwareWebGL(): boolean {
  if (typeof document === 'undefined') return false;
  try {
    const probeCanvas = document.createElement('canvas');
    const gl =
      probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function createRoundedHexagonShape(radius: number, cornerRadius: number): THREE.Shape {
  const shape = new THREE.Shape();
  const points: THREE.Vector2[] = [];
  for (let i = 0; i < 6; i++) {
    // Flat-top / pointy-top vertical hex like reference crystal
    const angle = (Math.PI / 3) * i + Math.PI / 6;
    points.push(
      new THREE.Vector2(Math.cos(angle) * radius, Math.sin(angle) * radius),
    );
  }

  for (let i = 0; i < 6; i++) {
    const prev = points[(i + 5) % 6];
    const curr = points[i];
    const next = points[(i + 1) % 6];

    const v1 = new THREE.Vector2().subVectors(prev, curr).normalize();
    const v2 = new THREE.Vector2().subVectors(next, curr).normalize();

    const pStart = new THREE.Vector2()
      .copy(curr)
      .addScaledVector(v1, cornerRadius);
    const pEnd = new THREE.Vector2()
      .copy(curr)
      .addScaledVector(v2, cornerRadius);

    if (i === 0) {
      shape.moveTo(pStart.x, pStart.y);
    } else {
      shape.lineTo(pStart.x, pStart.y);
    }
    shape.quadraticCurveTo(curr.x, curr.y, pEnd.x, pEnd.y);
  }
  shape.closePath();
  return shape;
}

function createRoundedRectShape(
  width: number,
  height: number,
  radius: number,
): THREE.Shape {
  const x = -width / 2;
  const y = -height / 2;
  const r = Math.min(radius, width / 2, height / 2);
  const shape = new THREE.Shape();
  shape.moveTo(x + r, y);
  shape.lineTo(x + width - r, y);
  shape.quadraticCurveTo(x + width, y, x + width, y + r);
  shape.lineTo(x + width, y + height - r);
  shape.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  shape.lineTo(x + r, y + height);
  shape.quadraticCurveTo(x, y + height, x, y + height - r);
  shape.lineTo(x, y + r);
  shape.quadraticCurveTo(x, y, x + r, y);
  shape.closePath();
  return shape;
}

function createBrandCoreTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Rich translucent inner aura blending BotVex Emerald + Electric Sapphire
    const baseGrad = ctx.createLinearGradient(0, 0, 256, 256);
    baseGrad.addColorStop(0, '#a7f3d0'); // Soft Mint Ice
    baseGrad.addColorStop(0.32, '#10b981'); // BotVex Emerald
    baseGrad.addColorStop(0.68, '#2563eb'); // Brand Sapphire Blue
    baseGrad.addColorStop(1, '#1d4ed8'); // Deep Cobalt
    ctx.fillStyle = baseGrad;
    ctx.fillRect(0, 0, 256, 256);

    const emeraldBloom = ctx.createRadialGradient(78, 86, 8, 78, 86, 130);
    emeraldBloom.addColorStop(0, 'rgba(110, 231, 183, 0.92)');
    emeraldBloom.addColorStop(0.55, 'rgba(16, 185, 129, 0.35)');
    emeraldBloom.addColorStop(1, 'rgba(16, 185, 129, 0)');
    ctx.fillStyle = emeraldBloom;
    ctx.fillRect(0, 0, 256, 256);

    const sapphireBloom = ctx.createRadialGradient(184, 174, 10, 184, 174, 135);
    sapphireBloom.addColorStop(0, 'rgba(96, 165, 250, 0.92)');
    sapphireBloom.addColorStop(0.55, 'rgba(37, 99, 235, 0.35)');
    sapphireBloom.addColorStop(1, 'rgba(37, 99, 235, 0)');
    ctx.fillStyle = sapphireBloom;
    ctx.fillRect(0, 0, 256, 256);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createGroundShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(128, 128, 12, 128, 128, 120);
    grad.addColorStop(0, 'rgba(37, 99, 235, 0.22)');
    grad.addColorStop(0.45, 'rgba(16, 185, 129, 0.11)');
    grad.addColorStop(0.75, 'rgba(15, 23, 42, 0.04)');
    grad.addColorStop(1, 'rgba(15, 23, 42, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

export function BotVex3DBot({
  mode,
  reducedMotion = false,
  active = true,
  className = '',
}: BotVex3DBotProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const modeRef = useRef<'idle' | 'waiting'>(mode);
  const reducedMotionRef = useRef<boolean>(reducedMotion);
  const activeRef = useRef<boolean>(active);
  const scheduleLoopRef = useRef<(() => void) | null>(null);
  const [webglFailed, setWebglFailed] = useState(false);

  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);

  useEffect(() => {
    reducedMotionRef.current = reducedMotion;
  }, [reducedMotion]);

  useEffect(() => {
    activeRef.current = active;
    if (active) {
      scheduleLoopRef.current?.();
    }
  }, [active]);

  useEffect(() => {
    if (webglFailed) return;
    const host = containerRef.current;
    if (!host) return;

    const isSoftwareGl = detectSoftwareWebGL();
    let renderer: THREE.WebGLRenderer;

    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'default',
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setClearColor(0x000000, 0);
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 1.5),
    );

    const width = Math.max(host.clientWidth || 240, 120);
    const height = Math.max(host.clientHeight || 240, 120);
    renderer.setSize(width, height, false);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 50);
    camera.position.set(0, 0.08, 6.2);

    // Procedural Studio RoomEnvironment for realistic frosted-glass & metallic lens reflections
    let envRenderTarget: THREE.WebGLRenderTarget | null = null;
    try {
      const roomEnv = new RoomEnvironment();
      const pmremGenerator = new THREE.PMREMGenerator(renderer);
      envRenderTarget = pmremGenerator.fromScene(roomEnv, 0.04);
      scene.environment = envRenderTarget.texture;
      pmremGenerator.dispose();
      roomEnv.dispose();
    } catch {
      // Continue cleanly with direct studio lights if PMREM isn't supported
    }

    // Three-point studio lighting tuned for frosted crystal + emerald/sapphire glow
    const ambientLight = new THREE.AmbientLight(0xf8fafc, 0.85);
    scene.add(ambientLight);

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.9);
    keyLight.position.set(3.2, 4.4, 5.2);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0x93c5fd, 1.05);
    fillLight.position.set(-4.2, 1.6, 3.2);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0x6ee7b7, 1.35);
    rimLight.position.set(2.4, -1.8, -4.0);
    scene.add(rimLight);

    // Track disposables cleanly
    const geometries: THREE.BufferGeometry[] = [];
    const materials: THREE.Material[] = [];
    const textures: THREE.Texture[] = [];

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

    // Root assembly
    const botRoot = new THREE.Group();
    scene.add(botRoot);

    const headChassisGroup = new THREE.Group();
    botRoot.add(headChassisGroup);

    // 1. Inner luminous emerald-sapphire gradient core
    const coreTex = trackTex(createBrandCoreTexture());
    const coreShape = createRoundedHexagonShape(0.84, 0.2);
    const coreGeo = trackGeo(
      new THREE.ExtrudeGeometry(coreShape, {
        depth: 0.36,
        bevelEnabled: true,
        bevelThickness: 0.14,
        bevelSize: 0.1,
        bevelSegments: 8,
        curveSegments: 24,
      }),
    );
    coreGeo.center();
    const coreMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: coreTex,
        emissiveMap: coreTex,
        emissive: new THREE.Color(0xffffff),
        emissiveIntensity: 0.72,
        roughness: 0.4,
        metalness: 0.05,
        transparent: true,
        opacity: 0.92,
      }),
    );
    const coreMesh = new THREE.Mesh(coreGeo, coreMat);
    headChassisGroup.add(coreMesh);

    // 2. Outer frosted translucent glass crystal shell (reference quality)
    const shellShape = createRoundedHexagonShape(1.02, 0.24);
    const shellGeo = trackGeo(
      new THREE.ExtrudeGeometry(shellShape, {
        depth: 0.46,
        bevelEnabled: true,
        bevelThickness: 0.2,
        bevelSize: 0.16,
        bevelSegments: 10,
        curveSegments: 28,
      }),
    );
    shellGeo.center();
    const shellMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0xf4f9ff,
        roughness: 0.18,
        metalness: 0.04,
        clearcoat: 1.0,
        clearcoatRoughness: 0.08,
        ior: 1.48,
        sheen: 0.75,
        sheenRoughness: 0.25,
        sheenColor: new THREE.Color(0xbae6fd),
        envMapIntensity: 1.65,
        transparent: true,
        opacity: 0.46,
        depthWrite: false,
      }),
    );
    const shellMesh = new THREE.Mesh(shellGeo, shellMat);
    headChassisGroup.add(shellMesh);

    // 3. Subtle luminous specular rim shell
    const rimGeo = trackGeo(
      new THREE.ExtrudeGeometry(createRoundedHexagonShape(1.055, 0.25), {
        depth: 0.48,
        bevelEnabled: true,
        bevelThickness: 0.2,
        bevelSize: 0.16,
        bevelSegments: 8,
        curveSegments: 24,
      }),
    );
    rimGeo.center();
    const rimMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0x99f6e4,
        transparent: true,
        opacity: 0.16,
        side: THREE.BackSide,
        depthWrite: false,
      }),
    );
    const rimMesh = new THREE.Mesh(rimGeo, rimMat);
    headChassisGroup.add(rimMesh);

    // 4. Signature luminous vertical pill eyes ("||" frosted crystal eyes)
    const eyesGroup = new THREE.Group();
    eyesGroup.position.set(0, 0.04, 0.45);
    headChassisGroup.add(eyesGroup);

    const eyeGeo = trackGeo(new THREE.CapsuleGeometry(0.068, 0.22, 8, 16));
    const eyeMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        emissive: 0xf0fdfa,
        emissiveIntensity: 1.25,
        roughness: 0.12,
        metalness: 0.0,
      }),
    );
    const leftEye = new THREE.Mesh(eyeGeo, eyeMat);
    leftEye.position.set(-0.2, 0, 0);
    const rightEye = new THREE.Mesh(eyeGeo, eyeMat);
    rightEye.position.set(0.2, 0, 0);
    eyesGroup.add(leftEye, rightEye);

    // 5. Little articulated frosted-glass hands ("manitas")
    const handOuterGeo = trackGeo(
      new THREE.CapsuleGeometry(0.145, 0.22, 10, 20),
    );
    const handCoreGeo = trackGeo(new THREE.CapsuleGeometry(0.085, 0.14, 8, 16));
    const handCoreLeftMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x34d399,
        emissive: 0x10b981,
        emissiveIntensity: 0.65,
        roughness: 0.3,
      }),
    );
    const handCoreRightMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x60a5fa,
        emissive: 0x2563eb,
        emissiveIntensity: 0.65,
        roughness: 0.3,
      }),
    );

    const leftHandGroup = new THREE.Group();
    const leftHandShell = new THREE.Mesh(handOuterGeo, shellMat);
    const leftHandCore = new THREE.Mesh(handCoreGeo, handCoreLeftMat);
    leftHandGroup.add(leftHandCore, leftHandShell);
    leftHandGroup.position.set(-1.32, -0.34, 0.24);
    botRoot.add(leftHandGroup);

    const rightHandGroup = new THREE.Group();
    const rightHandShell = new THREE.Mesh(handOuterGeo, shellMat);
    const rightHandCore = new THREE.Mesh(handCoreGeo, handCoreRightMat);
    rightHandGroup.add(rightHandCore, rightHandShell);
    rightHandGroup.position.set(1.32, -0.34, 0.24);
    botRoot.add(rightHandGroup);

    // 6. Sleek compact 3D Camera held by the bot's hands
    const cameraGroup = new THREE.Group();
    cameraGroup.position.set(0, -0.58, 0.92);
    botRoot.add(cameraGroup);

    const camBodyGeo = trackGeo(
      new THREE.ExtrudeGeometry(createRoundedRectShape(0.84, 0.54, 0.13), {
        depth: 0.24,
        bevelEnabled: true,
        bevelThickness: 0.045,
        bevelSize: 0.04,
        bevelSegments: 6,
        curveSegments: 16,
      }),
    );
    camBodyGeo.center();
    const camBodyMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x0f172a,
        roughness: 0.28,
        metalness: 0.65,
      }),
    );
    const camBodyMesh = new THREE.Mesh(camBodyGeo, camBodyMat);
    cameraGroup.add(camBodyMesh);

    // Top brushed platinum trim plate
    const camTopGeo = trackGeo(new THREE.BoxGeometry(0.68, 0.06, 0.24));
    const silverTrimMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xe2e8f0,
        roughness: 0.22,
        metalness: 0.88,
      }),
    );
    const camTopPlate = new THREE.Mesh(camTopGeo, silverTrimMat);
    camTopPlate.position.set(0, 0.29, 0);
    cameraGroup.add(camTopPlate);

    // Anodized emerald shutter button
    const shutterGeo = trackGeo(new THREE.CylinderGeometry(0.065, 0.065, 0.06, 20));
    const shutterMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x10b981,
        emissive: 0x059669,
        emissiveIntensity: 0.45,
        roughness: 0.22,
        metalness: 0.35,
      }),
    );
    const shutterBtn = new THREE.Mesh(shutterGeo, shutterMat);
    shutterBtn.position.set(0.24, 0.34, 0.02);
    cameraGroup.add(shutterBtn);

    // Brushed chrome lens barrel + sapphire glass optic
    const barrelOuterGeo = trackGeo(
      new THREE.CylinderGeometry(0.21, 0.23, 0.16, 28),
    );
    barrelOuterGeo.rotateX(Math.PI / 2);
    const barrelOuterMesh = new THREE.Mesh(barrelOuterGeo, silverTrimMat);
    barrelOuterMesh.position.set(0, -0.01, 0.19);
    cameraGroup.add(barrelOuterMesh);

    const barrelInnerGeo = trackGeo(
      new THREE.CylinderGeometry(0.165, 0.165, 0.18, 24),
    );
    barrelInnerGeo.rotateX(Math.PI / 2);
    const barrelInnerMesh = new THREE.Mesh(barrelInnerGeo, camBodyMat);
    barrelInnerMesh.position.set(0, -0.01, 0.2);
    cameraGroup.add(barrelInnerMesh);

    const lensGlassGeo = trackGeo(
      new THREE.SphereGeometry(0.155, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2),
    );
    lensGlassGeo.rotateX(Math.PI / 2);
    const lensGlassMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x2563eb,
        emissive: 0x1d4ed8,
        emissiveIntensity: 0.38,
        roughness: 0.06,
        metalness: 0.15,
        clearcoat: 1.0,
        clearcoatRoughness: 0.04,
        envMapIntensity: 1.8,
      }),
    );
    const lensGlassMesh = new THREE.Mesh(lensGlassGeo, lensGlassMat);
    lensGlassMesh.position.set(0, -0.01, 0.22);
    cameraGroup.add(lensGlassMesh);

    // Tiny flash window on top-left corner of camera front
    const flashWindowGeo = trackGeo(new THREE.BoxGeometry(0.14, 0.08, 0.04));
    const flashWindowMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xe0f2fe,
        emissive: 0xa7f3d0,
        emissiveIntensity: 0.4,
        roughness: 0.15,
      }),
    );
    const flashWindow = new THREE.Mesh(flashWindowGeo, flashWindowMat);
    flashWindow.position.set(-0.27, 0.18, 0.15);
    cameraGroup.add(flashWindow);

    // Expanding soft luminous photo-capture pulse ring
    const pulseRingGeo = trackGeo(new THREE.RingGeometry(0.22, 0.3, 40));
    const pulseRingMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0x6ee7b7,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    const pulseRing = new THREE.Mesh(pulseRingGeo, pulseRingMat);
    pulseRing.position.set(0, -0.01, 0.35);
    cameraGroup.add(pulseRing);

    const flashGlowGeo = trackGeo(new THREE.CircleGeometry(0.32, 32));
    const flashGlowMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xecfeff,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      }),
    );
    const flashGlow = new THREE.Mesh(flashGlowGeo, flashGlowMat);
    flashGlow.position.set(-0.27, 0.18, 0.2);
    cameraGroup.add(flashGlow);

    // 7. Ambient ground shadow directly below bot
    const shadowTex = trackTex(createGroundShadowTexture());
    const shadowGeo = trackGeo(new THREE.PlaneGeometry(2.8, 0.85));
    const shadowMat = trackMat(
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        opacity: 0.8,
        depthWrite: false,
      }),
    );
    const groundShadow = new THREE.Mesh(shadowGeo, shadowMat);
    groundShadow.rotation.x = -Math.PI / 2.35;
    groundShadow.position.set(0, -1.62, -0.15);
    scene.add(groundShadow);

    // ResizeObserver for sharp framing at any container size
    const updateSize = () => {
      if (!host) return;
      const w = Math.max(host.clientWidth, 1);
      const h = Math.max(host.clientHeight, 1);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };
    const resizeObserver = new ResizeObserver(updateSize);
    resizeObserver.observe(host);

    // Context loss & visibility pause safety
    let disposed = false;
    let contextLost = false;
    let rafId = 0;
    let contextLostFallbackTimer: number | null = null;

    const stopLoop = () => {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const startLoop = () => {
      if (disposed || contextLost || !activeRef.current || document.hidden || rafId) {
        return;
      }
      rafId = window.requestAnimationFrame(renderFrame);
    };

    scheduleLoopRef.current = startLoop;

    const onContextLost = (e: Event) => {
      e.preventDefault();
      contextLost = true;
      stopLoop();
      if (contextLostFallbackTimer !== null) {
        window.clearTimeout(contextLostFallbackTimer);
      }
      contextLostFallbackTimer = window.setTimeout(() => {
        contextLostFallbackTimer = null;
        if (!disposed && contextLost) {
          setWebglFailed(true);
        }
      }, 350);
    };

    const onContextRestored = () => {
      contextLost = false;
      if (contextLostFallbackTimer !== null) {
        window.clearTimeout(contextLostFallbackTimer);
        contextLostFallbackTimer = null;
      }
      startLoop();
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        stopLoop();
      } else {
        startLoop();
      }
    };

    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener(
      'webglcontextrestored',
      onContextRestored,
    );
    document.addEventListener('visibilitychange', onVisibilityChange);

    // Autonomous Animation Loop
    const startTime = performance.now();
    let waitingBlend = modeRef.current === 'waiting' ? 1 : 0;

    const renderFrame = (now: number) => {
      rafId = 0;
      if (disposed || contextLost || !activeRef.current || document.hidden) {
        return;
      }
      rafId = window.requestAnimationFrame(renderFrame);

      const isReduced = reducedMotionRef.current;
      const isWaiting = modeRef.current === 'waiting';
      waitingBlend += ((isWaiting ? 1 : 0) - waitingBlend) * 0.12;

      const elapsed = isReduced ? 0.45 : (now - startTime) / 1000;

      // Autonomous 5.4s photo-snap cycle when idle
      const cycleDuration = 5.4;
      const cycleT = isReduced ? 0.6 : elapsed % cycleDuration;

      // Camera raise/aim/snap envelope (peaks between 1.9s and 3.9s)
      const raiseIn = smoothstep(1.75, 2.55, cycleT);
      const lowerOut = 1 - smoothstep(3.95, 4.85, cycleT);
      const photoPose = Math.max(0, raiseIn * lowerOut) * (1 - waitingBlend);

      // Shutter snap pulse at t = 3.15s..3.75s
      const snapStart = 3.12;
      const snapProgress =
        !isReduced &&
        !isWaiting &&
        cycleT >= snapStart &&
        cycleT <= snapStart + 0.65
          ? (cycleT - snapStart) / 0.65
          : -1;
      const flashEnvelope =
        snapProgress >= 0 ? Math.sin(Math.min(1, snapProgress) * Math.PI) : 0;
      const recoil =
        snapProgress >= 0
          ? Math.sin(Math.min(1, snapProgress * 2.2) * Math.PI) *
            (snapProgress < 0.45 ? 1 : 0)
          : 0;

      // Autonomous floating & curious 3D head tilt
      const floatY =
        Math.sin(elapsed * (1.75 + waitingBlend * 1.4)) *
        (0.11 - waitingBlend * 0.04);
      const idleYaw =
        Math.sin(elapsed * 0.92) * 0.22 * (1 - photoPose * 0.65) +
        Math.sin(elapsed * 2.3) * 0.08 * waitingBlend;
      const idlePitch =
        Math.sin(elapsed * 1.15 + 0.7) * 0.08 + photoPose * 0.07 - recoil * 0.08;
      const idleRoll = Math.sin(elapsed * 0.75 + 1.4) * 0.065;

      botRoot.position.set(0, floatY + 0.06, 0);
      headChassisGroup.rotation.set(idlePitch, idleYaw, idleRoll);

      // Subtle eye look tracking & natural autonomous blink
      const lookX = Math.sin(elapsed * 1.2) * 0.045 * (1 - photoPose * 0.7);
      const lookY = Math.cos(elapsed * 0.85) * 0.028;
      eyesGroup.position.set(lookX, 0.04 + lookY, 0.45);

      // Blink every ~3.9s (and brief squint on camera snap)
      const blinkCycle = elapsed % 3.9;
      let blinkScale = 1;
      if (!isReduced && blinkCycle > 3.66 && blinkCycle < 3.84) {
        const b = (blinkCycle - 3.66) / 0.18;
        blinkScale = 1 - Math.sin(b * Math.PI) * 0.9;
      } else if (recoil > 0.05) {
        blinkScale = Math.max(0.22, 1 - recoil * 0.75);
      }
      leftEye.scale.set(1, blinkScale, 1);
      rightEye.scale.set(1, blinkScale, 1);

      // Core intensity brightens softly while waiting or snapping
      coreMat.emissiveIntensity =
        0.72 + waitingBlend * 0.35 + flashEnvelope * 0.45;
      rimMat.opacity = 0.16 + waitingBlend * 0.16 + flashEnvelope * 0.22;

      // Hands: rest floating at sides -> smoothly lift inward to hold & aim camera
      const leftRestX = -1.32;
      const leftRestY = -0.34 + Math.sin(elapsed * 2.0) * 0.08;
      const leftRestZ = 0.24;

      const rightRestX = 1.32;
      const rightRestY = -0.34 + Math.sin(elapsed * 2.0 + 1.1) * 0.08;
      const rightRestZ = 0.24;

      const holdCamX = 0.56;
      const holdCamY = -0.22 + recoil * 0.03;
      const holdCamZ = 0.92 - recoil * 0.06;

      // In waiting mode, tuck hands neatly closer & hide camera down cleanly
      const waitScale = 1 - waitingBlend * 0.22;
      leftHandGroup.position.set(
        THREE.MathUtils.lerp(leftRestX, -holdCamX, photoPose) *
          (1 - waitingBlend * 0.14),
        THREE.MathUtils.lerp(leftRestY, holdCamY, photoPose),
        THREE.MathUtils.lerp(leftRestZ, holdCamZ, photoPose),
      );
      leftHandGroup.rotation.set(
        photoPose * -0.45,
        photoPose * 0.35,
        THREE.MathUtils.lerp(0.22, 0.08, photoPose),
      );
      leftHandGroup.scale.setScalar(waitScale);

      rightHandGroup.position.set(
        THREE.MathUtils.lerp(rightRestX, holdCamX, photoPose) *
          (1 - waitingBlend * 0.14),
        THREE.MathUtils.lerp(rightRestY, holdCamY, photoPose),
        THREE.MathUtils.lerp(rightRestZ, holdCamZ, photoPose),
      );
      rightHandGroup.rotation.set(
        photoPose * -0.45,
        photoPose * -0.35,
        THREE.MathUtils.lerp(-0.22, -0.08, photoPose),
      );
      rightHandGroup.scale.setScalar(waitScale);

      // Camera movement: rests calmly below chest -> rises smoothly to take photo
      const camScale = (1 - waitingBlend * 0.92) * 1;
      cameraGroup.visible = camScale > 0.08;
      cameraGroup.scale.setScalar(Math.max(0.01, camScale));
      cameraGroup.position.set(
        0,
        THREE.MathUtils.lerp(-0.68, -0.22, photoPose) +
          Math.sin(elapsed * 2.0 + 0.5) * 0.035 * (1 - photoPose),
        THREE.MathUtils.lerp(0.74, 0.96 - recoil * 0.08, photoPose),
      );
      cameraGroup.rotation.set(
        THREE.MathUtils.lerp(0.22, -0.04 + recoil * 0.08, photoPose),
        THREE.MathUtils.lerp(0.12, idleYaw * 0.35, photoPose),
        THREE.MathUtils.lerp(-0.04, 0, photoPose),
      );

      // Shutter button depress & lens flash feedback
      shutterBtn.position.y = 0.34 - recoil * 0.035;
      flashWindowMat.emissiveIntensity = 0.4 + flashEnvelope * 3.2;
      lensGlassMat.emissiveIntensity = 0.38 + flashEnvelope * 1.4;

      if (snapProgress >= 0) {
        pulseRingMat.opacity = (1 - snapProgress) * 0.72;
        const ringScale = 0.5 + snapProgress * 2.2;
        pulseRing.scale.setScalar(ringScale);
        flashGlowMat.opacity = flashEnvelope * 0.65;
        flashGlow.scale.setScalar(0.8 + flashEnvelope * 1.15);
      } else {
        pulseRingMat.opacity = 0;
        flashGlowMat.opacity = 0;
      }

      // Ground shadow subtly tracks bot height & hides smoothly in compact top waiting mode
      groundShadow.visible = waitingBlend < 0.7;
      shadowMat.opacity =
        (0.78 - floatY * 1.1 + flashEnvelope * 0.15) * (1 - waitingBlend);
      const shadowScale = 1 - floatY * 0.4;
      groundShadow.scale.set(shadowScale, shadowScale, 1);

      try {
        renderer.render(scene, camera);
      } catch {
        contextLost = true;
        stopLoop();
        if (!disposed) {
          setWebglFailed(true);
        }
      }
    };

    startLoop();

    return () => {
      disposed = true;
      scheduleLoopRef.current = null;
      stopLoop();
      if (contextLostFallbackTimer !== null) {
        window.clearTimeout(contextLostFallbackTimer);
        contextLostFallbackTimer = null;
      }
      resizeObserver.disconnect();
      document.removeEventListener('visibilitychange', onVisibilityChange);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener(
        'webglcontextrestored',
        onContextRestored,
      );
      envRenderTarget?.dispose();
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
      renderer.dispose();
      if (renderer.domElement.parentNode === host) {
        host.removeChild(renderer.domElement);
      }
    };
  }, [webglFailed]);

  if (webglFailed) {
    // Graceful frosted-glass CSS/SVG fallback if WebGL is disabled or context is lost
    return (
      <div
        className={`relative w-full h-full flex items-center justify-center ${className}`}
        aria-hidden="true"
      >
        <div className="relative w-3/4 h-3/4 rounded-[28%] bg-gradient-to-br from-emerald-400 via-teal-400 to-blue-600 p-[2px] shadow-[0_18px_40px_-14px_rgba(37,99,235,0.45)]">
          <div className="w-full h-full rounded-[26%] bg-white/35 backdrop-blur-md flex items-center justify-center gap-3.5">
            <span className="w-3 h-8 rounded-full bg-white shadow-sm" />
            <span className="w-3 h-8 rounded-full bg-white shadow-sm" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className={`relative w-full h-full select-none ${className}`}
      aria-hidden="true"
    />
  );
}
