"use client";

import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

export default function CatlinBiotech3D() {
  const containerRef = useRef(null);
  const canvasRef = useRef(null);
  const [isSupported, setIsSupported] = useState(true);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    // Check WebGL Support
    try {
      const testCanvas = document.createElement('canvas');
      const gl = testCanvas.getContext('webgl') || testCanvas.getContext('experimental-webgl');
      if (!gl) {
        setIsSupported(false);
        return;
      }
    } catch (e) {
      setIsSupported(false);
      return;
    }

    // Check prefers-reduced-motion
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mediaQuery.matches);
    const handleMotionChange = (e) => setReducedMotion(e.matches);
    mediaQuery.addEventListener?.('change', handleMotionChange);

    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    let width = container.clientWidth;
    let height = container.clientHeight;

    // ----------------------------------------------------
    // SCENE & RENDERER SETUP
    // ----------------------------------------------------
    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.set(0, 0, 8.5);

    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;

    // ----------------------------------------------------
    // LIGHTING SYSTEM (Navy / Cyan / Crisp White Palette)
    // ----------------------------------------------------
    const ambientLight = new THREE.AmbientLight(0xdbeafe, 1.4);
    scene.add(ambientLight);

    // Key Directional Light (Top Left Soft White)
    const keyLight = new THREE.DirectionalLight(0xffffff, 2.4);
    keyLight.position.set(-6, 8, 6);
    scene.add(keyLight);

    // Cyan Accent Fill Light (Bottom Right)
    const fillLight = new THREE.DirectionalLight(0x00d2ff, 1.8);
    fillLight.position.set(6, -4, 4);
    scene.add(fillLight);

    // Navy Rim Light (Behind Objects)
    const rimLight = new THREE.DirectionalLight(0x0b2545, 1.5);
    rimLight.position.set(0, 3, -6);
    scene.add(rimLight);

    // Energetic Pulse Point Light (Near Capsule)
    const heroPulseLight = new THREE.PointLight(0x00e5ff, 2.0, 10);
    heroPulseLight.position.set(-0.8, 0.2, 2);
    scene.add(heroPulseLight);

    // ----------------------------------------------------
    // PROCEDURAL TEXTURES (Soft Glow Particles & Reflection Environment)
    // ----------------------------------------------------
    const createParticleTexture = () => {
      const pCanvas = document.createElement('canvas');
      pCanvas.width = 64;
      pCanvas.height = 64;
      const ctx = pCanvas.getContext('2d');
      const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
      grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
      grad.addColorStop(0.3, 'rgba(0, 210, 255, 0.8)');
      grad.addColorStop(0.7, 'rgba(32, 184, 176, 0.3)');
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 64, 64);
      const texture = new THREE.CanvasTexture(pCanvas);
      texture.needsUpdate = true;
      return texture;
    };
    const particleTexture = createParticleTexture();

    // ----------------------------------------------------
    // 1. MAIN 3D CAPSULE (Navy & White Glossy Pill)
    // ----------------------------------------------------
    const capsuleGroup = new THREE.Group();
    capsuleGroup.position.set(-0.9, 0.1, 0.2);
    // Base 3D orientation matching reference design (tilted diagonally)
    capsuleGroup.rotation.set(0.35, -0.4, 0.65);
    scene.add(capsuleGroup);

    const radius = 0.72;
    const halfHeight = 0.65;

    // Materials
    const navyMaterial = new THREE.MeshPhysicalMaterial({
      color: 0x0b2046,
      roughness: 0.12,
      metalness: 0.15,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      reflectivity: 0.9,
    });

    const whiteMaterial = new THREE.MeshPhysicalMaterial({
      color: 0xf8fafc,
      roughness: 0.15,
      metalness: 0.08,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      reflectivity: 0.85,
    });

    const seamMaterial = new THREE.MeshStandardMaterial({
      color: 0x00d2ff,
      emissive: 0x00b4d8,
      emissiveIntensity: 0.8,
      roughness: 0.2,
      metalness: 0.8,
    });

    // Top Navy Half (Cylinder + Dome)
    const topCylGeo = new THREE.CylinderGeometry(radius, radius, halfHeight, 48, 1, true);
    const topCylMesh = new THREE.Mesh(topCylGeo, navyMaterial);
    topCylMesh.position.y = halfHeight / 2;
    capsuleGroup.add(topCylMesh);

    const topDomeGeo = new THREE.SphereGeometry(radius, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2);
    const topDomeMesh = new THREE.Mesh(topDomeGeo, navyMaterial);
    topDomeMesh.position.y = halfHeight;
    capsuleGroup.add(topDomeMesh);

    // Bottom White Half (Cylinder + Dome)
    const botCylGeo = new THREE.CylinderGeometry(radius, radius, halfHeight, 48, 1, true);
    const botCylMesh = new THREE.Mesh(botCylGeo, whiteMaterial);
    botCylMesh.position.y = -halfHeight / 2;
    capsuleGroup.add(botCylMesh);

    const botDomeGeo = new THREE.SphereGeometry(radius, 48, 24, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2);
    const botDomeMesh = new THREE.Mesh(botDomeGeo, whiteMaterial);
    botDomeMesh.position.y = -halfHeight;
    capsuleGroup.add(botDomeMesh);

    // Middle Seam Accent Ring
    const ringGeo = new THREE.TorusGeometry(radius + 0.008, 0.022, 16, 64);
    ringGeo.rotateX(Math.PI / 2);
    const ringMesh = new THREE.Mesh(ringGeo, seamMaterial);
    capsuleGroup.add(ringMesh);

    // Inner Glow Ring around Capsule Seam
    const innerGlowGeo = new THREE.TorusGeometry(radius + 0.03, 0.015, 16, 64);
    innerGlowGeo.rotateX(Math.PI / 2);
    const innerGlowMat = new THREE.MeshBasicMaterial({
      color: 0x00e5ff,
      transparent: true,
      opacity: 0.75,
    });
    const innerGlowMesh = new THREE.Mesh(innerGlowGeo, innerGlowMat);
    capsuleGroup.add(innerGlowMesh);

    // ----------------------------------------------------
    // 2. DNA HELIX STRUCTURE (Right Side)
    // ----------------------------------------------------
    const dnaGroup = new THREE.Group();
    dnaGroup.position.set(2.4, -0.2, -0.4);
    dnaGroup.rotation.z = -0.15; // Elegant slight slant
    scene.add(dnaGroup);

    const dnaHeight = 7.2;
    const dnaTurns = 2.6;
    const dnaRadius = 0.85;
    const basePairCount = 32;

    const strand1Points = [];
    const strand2Points = [];

    for (let i = 0; i <= 120; i++) {
      const t = i / 120;
      const angle = t * Math.PI * 2 * dnaTurns;
      const y = (t - 0.5) * dnaHeight;

      strand1Points.push(new THREE.Vector3(Math.cos(angle) * dnaRadius, y, Math.sin(angle) * dnaRadius));
      strand2Points.push(new THREE.Vector3(Math.cos(angle + Math.PI) * dnaRadius, y, Math.sin(angle + Math.PI) * dnaRadius));
    }

    const strand1Curve = new THREE.CatmullRomCurve3(strand1Points);
    const strand2Curve = new THREE.CatmullRomCurve3(strand2Points);

    // Strand 1: Deep Navy Metallic
    const strand1Geo = new THREE.TubeGeometry(strand1Curve, 120, 0.06, 12, false);
    const strand1Mat = new THREE.MeshPhysicalMaterial({
      color: 0x0b2545,
      roughness: 0.2,
      metalness: 0.3,
      clearcoat: 0.8,
    });
    const strand1Mesh = new THREE.Mesh(strand1Geo, strand1Mat);
    dnaGroup.add(strand1Mesh);

    // Strand 2: Electric Turquoise Glossy
    const strand2Geo = new THREE.TubeGeometry(strand2Curve, 120, 0.06, 12, false);
    const strand2Mat = new THREE.MeshPhysicalMaterial({
      color: 0x20b8b0,
      emissive: 0x00a896,
      emissiveIntensity: 0.35,
      roughness: 0.15,
      metalness: 0.2,
      clearcoat: 1.0,
    });
    const strand2Mesh = new THREE.Mesh(strand2Geo, strand2Mat);
    dnaGroup.add(strand2Mesh);

    // Base Pairs & Nucleotide Nodes
    const basePairGroup = new THREE.Group();
    dnaGroup.add(basePairGroup);

    const rungGeo = new THREE.CylinderGeometry(0.025, 0.025, 1, 8);
    const rungMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      emissive: 0x00d2ff,
      emissiveIntensity: 0.4,
      roughness: 0.3,
      transparent: true,
      opacity: 0.9,
    });

    const nodeGeo = new THREE.SphereGeometry(0.08, 12, 12);
    const navyNodeMat = new THREE.MeshStandardMaterial({ color: 0x0b2545, roughness: 0.2 });
    const cyanNodeMat = new THREE.MeshStandardMaterial({ color: 0x00d2ff, emissive: 0x00b4d8, emissiveIntensity: 0.5 });

    const rungs = [];

    for (let i = 0; i < basePairCount; i++) {
      const t = i / (basePairCount - 1);
      const angle = t * Math.PI * 2 * dnaTurns;
      const y = (t - 0.5) * dnaHeight;

      const p1 = new THREE.Vector3(Math.cos(angle) * dnaRadius, y, Math.sin(angle) * dnaRadius);
      const p2 = new THREE.Vector3(Math.cos(angle + Math.PI) * dnaRadius, y, Math.sin(angle + Math.PI) * dnaRadius);

      // Single Rung Mesh
      const rungMesh = new THREE.Mesh(rungGeo, rungMat);
      const midPoint = new THREE.Vector3().addVectors(p1, p2).multiplyScalar(0.5);
      rungMesh.position.copy(midPoint);

      const distance = p1.distanceTo(p2);
      rungMesh.scale.set(1, distance, 1);

      // Orient cylinder between p1 and p2
      const dir = new THREE.Vector3().subVectors(p2, p1).normalize();
      rungMesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);

      basePairGroup.add(rungMesh);
      rungs.push(rungMesh);

      // Spheres at joints
      const node1 = new THREE.Mesh(nodeGeo, navyNodeMat);
      node1.position.copy(p1);
      basePairGroup.add(node1);

      const node2 = new THREE.Mesh(nodeGeo, cyanNodeMat);
      node2.position.copy(p2);
      basePairGroup.add(node2);
    }

    // Traveling Light Highlight along DNA
    const dnaLightPulse = new THREE.PointLight(0x00e5ff, 2.5, 3.0);
    dnaGroup.add(dnaLightPulse);

    // ----------------------------------------------------
    // 3. ENERGY ORBIT RINGS & FLOWING TRAILS
    // ----------------------------------------------------
    const orbitGroup = new THREE.Group();
    orbitGroup.position.copy(capsuleGroup.position);
    scene.add(orbitGroup);

    const orbitRings = [];

    const createOrbit = (radiusX, radiusY, rotX, rotZ, colorHex) => {
      const curve = new THREE.EllipseCurve(0, 0, radiusX, radiusY, 0, Math.PI * 2, false, 0);
      const points = curve.getPoints(80);
      const orbitGeo = new THREE.BufferGeometry().setFromPoints(points);

      const orbitMat = new THREE.LineBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: 0.5,
      });

      const line = new THREE.LineLoop(orbitGeo, orbitMat);
      line.rotation.x = rotX;
      line.rotation.z = rotZ;
      orbitGroup.add(line);

      // Glowing trail particles on orbit
      const trailCount = 8;
      const trailGeo = new THREE.BufferGeometry();
      const positions = new Float32Array(trailCount * 3);
      const sizes = new Float32Array(trailCount);

      for (let i = 0; i < trailCount; i++) {
        sizes[i] = (1 - i / trailCount) * 0.22 + 0.08;
      }
      trailGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      trailGeo.setAttribute('size', new THREE.BufferAttribute(sizes, 1));

      const trailMat = new THREE.PointsMaterial({
        color: colorHex,
        size: 0.2,
        map: particleTexture,
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });

      const trailPoints = new THREE.Points(trailGeo, trailMat);
      orbitGroup.add(trailPoints);

      return { line, curve, rotX, rotZ, trailPoints, trailPositions: positions };
    };

    orbitRings.push(createOrbit(2.1, 1.4, Math.PI * 0.4, Math.PI * 0.15, 0x00e5ff));
    orbitRings.push(createOrbit(2.5, 1.7, -Math.PI * 0.3, -Math.PI * 0.25, 0x20b8b0));
    orbitRings.push(createOrbit(1.8, 2.2, Math.PI * 0.2, Math.PI * 0.55, 0x00d2ff));

    // ----------------------------------------------------
    // 4. FLOATING MOLECULAR STRUCTURES
    // ----------------------------------------------------
    const molecules = [];

    const createMolecule = (atomConfigs, bondPairs, basePos, scale = 1, depthFactor = 1) => {
      const molGroup = new THREE.Group();
      molGroup.position.copy(basePos);
      molGroup.scale.setScalar(scale);

      const sphereGeo = new THREE.SphereGeometry(0.2, 24, 24);
      const navyMat = new THREE.MeshPhysicalMaterial({ color: 0x0b2545, roughness: 0.15, clearcoat: 0.8 });
      const cyanMat = new THREE.MeshPhysicalMaterial({ color: 0x00d2ff, emissive: 0x00b4d8, emissiveIntensity: 0.4, roughness: 0.1 });
      const whiteMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.1, clearcoat: 1.0 });

      const atomMeshes = [];

      atomConfigs.forEach((cfg) => {
        let mat = navyMat;
        if (cfg.type === 'cyan') mat = cyanMat;
        if (cfg.type === 'white') mat = whiteMat;

        const mesh = new THREE.Mesh(sphereGeo, mat);
        mesh.position.set(cfg.x, cfg.y, cfg.z);
        mesh.scale.setScalar(cfg.r || 1);
        molGroup.add(mesh);
        atomMeshes.push(mesh);
      });

      const bondGeo = new THREE.CylinderGeometry(0.035, 0.035, 1, 8);
      const bondMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.3, transparent: true, opacity: 0.8 });

      bondPairs.forEach(([idx1, idx2]) => {
        const p1 = atomMeshes[idx1].position;
        const p2 = atomMeshes[idx2].position;
        const bondMesh = new THREE.Mesh(bondGeo, bondMat);

        const mid = new THREE.Vector3().addVectors(p1, p2).multiplyScalar(0.5);
        bondMesh.position.copy(mid);
        const dist = p1.distanceTo(p2);
        bondMesh.scale.set(1, dist, 1);

        const dir = new THREE.Vector3().subVectors(p2, p1).normalize();
        bondMesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
        molGroup.add(bondMesh);
      });

      scene.add(molGroup);
      molecules.push({ group: molGroup, basePos, depthFactor, rotSpeed: (Math.random() - 0.5) * 0.015 });
    };

    // Molecule 1: Left Foreground
    createMolecule(
      [
        { x: 0, y: 0, z: 0, type: 'navy', r: 1.2 },
        { x: -0.7, y: 0.6, z: 0.3, type: 'cyan', r: 0.85 },
        { x: 0.7, y: -0.5, z: -0.2, type: 'white', r: 0.9 },
        { x: -0.4, y: -0.7, z: 0.5, type: 'cyan', r: 0.75 },
        { x: 0.6, y: 0.7, z: -0.4, type: 'navy', r: 0.8 },
      ],
      [[0, 1], [0, 2], [0, 3], [0, 4]],
      new THREE.Vector3(-3.4, 1.1, 1.2),
      0.9,
      1.4
    );

    // Molecule 2: Top Center/Right
    createMolecule(
      [
        { x: 0, y: 0, z: 0, type: 'cyan', r: 1.0 },
        { x: -0.5, y: 0.5, z: -0.2, type: 'white', r: 0.75 },
        { x: 0.6, y: 0.3, z: 0.3, type: 'navy', r: 0.8 },
      ],
      [[0, 1], [0, 2]],
      new THREE.Vector3(-0.6, 2.4, -1.2),
      0.75,
      0.8
    );

    // Molecule 3: Bottom Right Foreground
    createMolecule(
      [
        { x: 0, y: 0, z: 0, type: 'navy', r: 1.1 },
        { x: 0.8, y: -0.4, z: 0.4, type: 'cyan', r: 0.85 },
        { x: -0.6, y: -0.6, z: -0.3, type: 'white', r: 0.9 },
        { x: 0.3, y: 0.8, z: -0.2, type: 'navy', r: 0.7 },
      ],
      [[0, 1], [0, 2], [0, 3]],
      new THREE.Vector3(3.6, -1.8, 1.4),
      0.85,
      1.5
    );

    // Molecule 4: Deep Background Left
    createMolecule(
      [
        { x: 0, y: 0, z: 0, type: 'white', r: 1.0 },
        { x: -0.6, y: 0.4, z: 0, type: 'cyan', r: 0.7 },
        { x: 0.5, y: -0.5, z: 0, type: 'navy', r: 0.75 },
      ],
      [[0, 1], [0, 2]],
      new THREE.Vector3(-2.8, -1.7, -2.8),
      0.65,
      0.5
    );

    // ----------------------------------------------------
    // 5. 3D PARTICLE FIELD (Navy, Cyan, White Sparkling Drift)
    // ----------------------------------------------------
    const particleCount = 180;
    const pGeo = new THREE.BufferGeometry();
    const pPositions = new Float32Array(particleCount * 3);
    const pScales = new Float32Array(particleCount);
    const pVelocities = [];

    for (let i = 0; i < particleCount; i++) {
      pPositions[i * 3] = (Math.random() - 0.5) * 12;
      pPositions[i * 3 + 1] = (Math.random() - 0.5) * 8;
      pPositions[i * 3 + 2] = (Math.random() - 0.5) * 10 - 1;

      pScales[i] = Math.random() * 0.18 + 0.05;

      pVelocities.push({
        x: (Math.random() - 0.5) * 0.005,
        y: Math.random() * 0.006 + 0.002,
        z: (Math.random() - 0.5) * 0.004,
        sparkle: Math.random() * Math.PI * 2,
      });
    }

    pGeo.setAttribute('position', new THREE.BufferAttribute(pPositions, 3));

    const pMat = new THREE.PointsMaterial({
      color: 0x00d2ff,
      size: 0.22,
      map: particleTexture,
      transparent: true,
      opacity: 0.75,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    const particleSystem = new THREE.Points(pGeo, pMat);
    scene.add(particleSystem);

    // ----------------------------------------------------
    // 6. BOTTOM DIGITAL SCIENTIFIC WAVE SURFACE
    // ----------------------------------------------------
    const gridWidth = 14;
    const gridDepth = 6;
    const gridSegX = 36;
    const gridSegY = 18;

    const waveGeo = new THREE.PlaneGeometry(gridWidth, gridDepth, gridSegX, gridSegY);
    waveGeo.rotateX(-Math.PI / 2.3);

    const waveMat = new THREE.MeshStandardMaterial({
      color: 0x0b2545,
      emissive: 0x0052cc,
      emissiveIntensity: 0.35,
      wireframe: true,
      transparent: true,
      opacity: 0.38,
    });

    const waveMesh = new THREE.Mesh(waveGeo, waveMat);
    waveMesh.position.set(0, -3.2, -0.5);
    scene.add(waveMesh);

    const initialPositions = waveGeo.attributes.position.clone();

    // ----------------------------------------------------
    // MOUSE INTERACTION & CURSOR PARALLAX
    // ----------------------------------------------------
    const targetMouse = { x: 0, y: 0 };
    const currentMouse = { x: 0, y: 0 };

    const handleMouseMove = (e) => {
      const rect = container.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const y = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
      targetMouse.x = x;
      targetMouse.y = y;
    };

    const handleMouseLeave = () => {
      targetMouse.x = 0;
      targetMouse.y = 0;
    };

    container.addEventListener('mousemove', handleMouseMove);
    container.addEventListener('mouseleave', handleMouseLeave);

    // ----------------------------------------------------
    // RESPONSIVE RESIZE & MOBILE ADAPTATION
    // ----------------------------------------------------
    const handleResize = () => {
      if (!container || !renderer || !camera) return;
      width = container.clientWidth;
      height = container.clientHeight;

      camera.aspect = width / height;

      // Adapt camera & element layout on smaller screens
      if (width < 640) {
        camera.position.set(0, 0, 10.5);
        capsuleGroup.position.set(0, 0.4, 0.5);
        dnaGroup.position.set(1.8, -0.5, -1.0);
        dnaGroup.scale.setScalar(0.75);
      } else if (width < 1024) {
        camera.position.set(0, 0, 9.2);
        capsuleGroup.position.set(-0.6, 0.2, 0.2);
        dnaGroup.position.set(2.1, -0.2, -0.6);
        dnaGroup.scale.setScalar(0.88);
      } else {
        camera.position.set(0, 0, 8.5);
        capsuleGroup.position.set(-0.9, 0.1, 0.2);
        dnaGroup.position.set(2.4, -0.2, -0.4);
        dnaGroup.scale.setScalar(1.0);
      }

      camera.updateProjectionMatrix();
      renderer.setSize(width, height);
    };

    window.addEventListener('resize', handleResize);
    handleResize();

    // ----------------------------------------------------
    // MAIN ANIMATION LOOP (60 FPS & Hero Moment Orchestration)
    // ----------------------------------------------------
    let animationFrameId;
    let clock = new THREE.Clock();

    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);

      const elapsedTime = clock.getElapsedTime();

      // Smooth mouse lerping
      currentMouse.x += (targetMouse.x - currentMouse.x) * 0.05;
      currentMouse.y += (targetMouse.y - currentMouse.y) * 0.05;

      // ------------------------------------------
      // HERO MOMENT PULSE SEQUENCE (Every 8-10 Seconds)
      // ------------------------------------------
      const pulseCycle = 9.0;
      const pulseTime = elapsedTime % pulseCycle;
      let heroIntensity = 0;

      if (pulseTime < 1.8) {
        // Smooth sine bell curve for 1.8 second pulse
        heroIntensity = Math.sin((pulseTime / 1.8) * Math.PI);
      }

      // 1. Capsule Animation
      if (!reducedMotion) {
        // Gentle vertical floating motion + subtle forward/backward sway
        const floatY = Math.sin(elapsedTime * 1.2) * 0.12;
        const floatZ = Math.cos(elapsedTime * 0.9) * 0.08 + heroIntensity * 0.35;

        capsuleGroup.position.y = 0.1 + floatY;
        capsuleGroup.position.z = 0.2 + floatZ;

        // Slow rotation around vertical axis + subtle tilt changes every 6-8s
        const subtleTilt = Math.sin(elapsedTime * 0.35) * 0.08;
        capsuleGroup.rotation.y = -0.4 + elapsedTime * 0.15 + currentMouse.x * 0.25;
        capsuleGroup.rotation.x = 0.35 + subtleTilt + currentMouse.y * 0.2;
        capsuleGroup.rotation.z = 0.65 + Math.cos(elapsedTime * 0.4) * 0.05;
      }

      // Hero moment light sweep & cyan intensity surge
      heroPulseLight.intensity = 2.0 + heroIntensity * 3.5;
      innerGlowMat.opacity = 0.65 + heroIntensity * 0.35;
      seamMaterial.emissiveIntensity = 0.8 + heroIntensity * 1.2;

      // 2. DNA Helix Animation
      if (!reducedMotion) {
        dnaGroup.rotation.y = elapsedTime * 0.25 + currentMouse.x * 0.15;

        // Subtle wave-like vertical movement
        dnaGroup.position.y = -0.2 + Math.sin(elapsedTime * 1.4) * 0.06;

        // Soft travelling light reflection along DNA
        const dnaLightY = ((elapsedTime * 1.8) % dnaHeight) - dnaHeight / 2;
        dnaLightPulse.position.set(0, dnaLightY, 0);
        strand2Mat.emissiveIntensity = 0.35 + heroIntensity * 0.4;
      }

      // 3. Energy Orbit Rings & Flowing Trails
      orbitGroup.position.copy(capsuleGroup.position);
      if (!reducedMotion) {
        orbitGroup.rotation.y = elapsedTime * 0.1;
      }

      orbitRings.forEach((orb, orbIdx) => {
        const speed = (0.3 + orbIdx * 0.1) * (1 + heroIntensity * 0.5);
        const trailPos = orb.trailPositions;

        for (let i = 0; i < 8; i++) {
          const t = ((elapsedTime * speed - i * 0.025) % 1 + 1) % 1;
          const pt = orb.curve.getPoint(t);

          // Transform 2D curve point into 3D tilted orbit plane
          const vec = new THREE.Vector3(pt.x, pt.y, 0);
          vec.applyAxisAngle(new THREE.Vector3(1, 0, 0), orb.rotX);
          vec.applyAxisAngle(new THREE.Vector3(0, 0, 1), orb.rotZ);

          trailPos[i * 3] = vec.x;
          trailPos[i * 3 + 1] = vec.y;
          trailPos[i * 3 + 2] = vec.z;
        }

        orb.trailPoints.geometry.attributes.position.needsUpdate = true;
      });

      // 4. Molecular Structures Floating & Depth Parallax
      molecules.forEach((mol, idx) => {
        if (!reducedMotion) {
          mol.group.rotation.x += mol.rotSpeed;
          mol.group.rotation.y += mol.rotSpeed * 1.2;

          const floatOffsetY = Math.sin(elapsedTime * 1.1 + idx) * 0.08;
          mol.group.position.y = mol.basePos.y + floatOffsetY;
        }

        // Parallax cursor response based on depth factor
        mol.group.position.x = mol.basePos.x + currentMouse.x * 0.35 * mol.depthFactor;
        mol.group.position.z = mol.basePos.z + currentMouse.y * 0.25 * mol.depthFactor;
      });

      // 5. Particle System Drift & Sparkle
      const posAttr = pGeo.attributes.position;
      for (let i = 0; i < particleCount; i++) {
        const vel = pVelocities[i];
        if (!reducedMotion) {
          posAttr.setY(i, posAttr.getY(i) + vel.y);

          // Wrap particles vertically
          if (posAttr.getY(i) > 4.5) {
            posAttr.setY(i, -4.5);
          }
        }
      }
      posAttr.needsUpdate = true;

      // 6. Bottom Scientific Digital Wave
      const wavePos = waveGeo.attributes.position;
      const initPos = initialPositions;

      for (let i = 0; i < wavePos.count; i++) {
        const u = initPos.getX(i);
        const v = initPos.getY(i);
        const zWave = Math.sin(u * 0.7 + elapsedTime * 1.5) * Math.cos(v * 0.8 + elapsedTime) * 0.18;
        wavePos.setZ(i, zWave);
      }
      waveGeo.computeVertexNormals();
      waveGeo.attributes.position.needsUpdate = true;

      // 7. Camera Parallax & Hero Push-In
      const baseFov = 42;
      camera.fov = baseFov - heroIntensity * 1.8; // 3-5% camera push-in
      camera.updateProjectionMatrix();

      camera.position.x = currentMouse.x * 0.35;
      camera.position.y = currentMouse.y * 0.25;

      renderer.render(scene, camera);
    };

    animate();

    // ----------------------------------------------------
    // CLEANUP ON UNMOUNT
    // ----------------------------------------------------
    return () => {
      window.removeEventListener('resize', handleResize);
      mediaQuery.removeEventListener?.('change', handleMotionChange);
      container.removeEventListener('mousemove', handleMouseMove);
      container.removeEventListener('mouseleave', handleMouseLeave);
      cancelAnimationFrame(animationFrameId);

      scene.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m) => m.dispose());
          } else {
            obj.material.dispose();
          }
        }
      });

      renderer.dispose();
    };
  }, [reducedMotion]);

  // WebGL Fallback if WebGL is not supported on device
  if (!isSupported) {
    return (
      <div className="relative w-full max-w-[580px] aspect-[16/10.5] rounded-3xl overflow-hidden bg-gradient-to-br from-[#0B2046] via-[#10243F] to-[#0A1931] border border-cyan-500/20 shadow-2xl flex items-center justify-center p-6 text-center text-white">
        <div className="space-y-3">
          <div className="w-12 h-12 rounded-full bg-cyan-500/20 text-[#00D2FF] flex items-center justify-center mx-auto">
            <span className="material-symbols-outlined text-2xl">biotech</span>
          </div>
          <h3 className="text-lg font-bold text-white">Catlin Biotech 3D Environment</h3>
          <p className="text-xs text-cyan-100/70 max-w-xs">
            Precision science and pharmaceutical innovation.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="relative w-full max-w-[620px] aspect-[16/10.5] rounded-3xl overflow-hidden bg-gradient-to-br from-[#FAFBFD]/90 via-[#F0F6FA]/70 to-[#E2EEF7]/50 border border-white/80 shadow-[0_20px_50px_rgba(11,32,70,0.08)] flex items-center justify-center select-none group"
    >
      {/* Subtle Background Radial Ambient Glows matching exact palette */}
      <div className="absolute top-1/4 left-1/4 w-72 h-72 bg-[radial-gradient(circle,rgba(0,210,255,0.12)_0%,transparent_70%)] pointer-events-none z-0" />
      <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-[radial-gradient(circle,rgba(32,184,176,0.14)_0%,transparent_70%)] pointer-events-none z-0" />
      <div className="absolute top-1/2 left-1/3 w-64 h-64 bg-[radial-gradient(circle,rgba(11,37,69,0.06)_0%,transparent_70%)] pointer-events-none z-0" />

      {/* 3D WebGL Canvas */}
      <canvas ref={canvasRef} className="w-full h-full block relative z-10 cursor-grab active:cursor-grabbing" />

      {/* Subtle Bottom Haze Overlay */}
      <div className="absolute bottom-0 inset-x-0 h-16 bg-gradient-to-t from-[#FAFBFD]/60 to-transparent pointer-events-none z-20" />
    </div>
  );
}
