"use client";

import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";

/**
 * Subtle architectural Three.js Motorsport Telemetry Horizon.
 * - Renders sweeping racing-line splines over a perspective technical grid.
 * - Respects prefers-reduced-motion (renders one crisp static frame and stops).
 * - Gracefully degrades if WebGL is unavailable.
 */
export function TelemetryHeroCanvas() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglFailed, setWebglFailed] = useState(false);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
    renderer.setSize(width, height);
    renderer.setClearColor(0x000000, 0);
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x07080a, 0.036);

    const camera = new THREE.PerspectiveCamera(48, width / height, 0.1, 120);
    camera.position.set(0, 5.2, 16);
    camera.lookAt(0, 0.2, -6);

    // Architectural dark perspective grid
    const grid = new THREE.GridHelper(90, 48, 0x3b4252, 0x1a1e29);
    grid.position.set(0, -1.6, -12);
    scene.add(grid);

    // Primary crimson racing-line spline (inspired by high-speed circuit chicane)
    const racingLinePoints: THREE.Vector3[] = [];
    const secondaryLinePoints: THREE.Vector3[] = [];
    for (let i = 0; i <= 140; i++) {
      const t = i / 140;
      const z = 14 - t * 56;
      const x =
        Math.sin(t * Math.PI * 2.1) * 5.2 +
        Math.cos(t * Math.PI * 4.3) * 1.4;
      const y = -1.45 + Math.sin(t * Math.PI * 2.0) * 0.32;
      racingLinePoints.push(new THREE.Vector3(x, y, z));
      secondaryLinePoints.push(new THREE.Vector3(x + 1.55, y - 0.05, z));
    }

    const primaryCurve = new THREE.CatmullRomCurve3(racingLinePoints);
    const primaryGeo = new THREE.BufferGeometry().setFromPoints(primaryCurve.getPoints(260));
    const primaryMat = new THREE.LineBasicMaterial({
      color: 0xe10600,
      transparent: true,
      opacity: 0.9,
    });
    const primaryLine = new THREE.Line(primaryGeo, primaryMat);
    scene.add(primaryLine);

    const secondaryCurve = new THREE.CatmullRomCurve3(secondaryLinePoints);
    const secondaryGeo = new THREE.BufferGeometry().setFromPoints(secondaryCurve.getPoints(220));
    const secondaryMat = new THREE.LineBasicMaterial({
      color: 0xf5f7fa,
      transparent: true,
      opacity: 0.44,
    });
    const secondaryLine = new THREE.Line(secondaryGeo, secondaryMat);
    scene.add(secondaryLine);

    // Subtle glowing telemetry apex nodes travelling along the racing line
    const nodeCount = 14;
    const nodeGeo = new THREE.SphereGeometry(0.11, 12, 12);
    const nodeMat = new THREE.MeshBasicMaterial({ color: 0xff2b24 });
    const nodes: { mesh: THREE.Mesh; offset: number }[] = [];
    for (let i = 0; i < nodeCount; i++) {
      const mesh = new THREE.Mesh(nodeGeo, nodeMat);
      const offset = i / nodeCount;
      const pos = primaryCurve.getPoint(offset);
      mesh.position.copy(pos);
      scene.add(mesh);
      nodes.push({ mesh, offset });
    }

    // Subtle elevation dust/telemetry sparks
    const sparkCount = 160;
    const sparkPositions = new Float32Array(sparkCount * 3);
    for (let i = 0; i < sparkCount; i++) {
      sparkPositions[i * 3] = (Math.random() - 0.5) * 44;
      sparkPositions[i * 3 + 1] = -1.2 + Math.random() * 7.5;
      sparkPositions[i * 3 + 2] = 10 - Math.random() * 52;
    }
    const sparkGeo = new THREE.BufferGeometry();
    sparkGeo.setAttribute("position", new THREE.BufferAttribute(sparkPositions, 3));
    const sparkMat = new THREE.PointsMaterial({
      color: 0x9ca3af,
      size: 0.065,
      transparent: true,
      opacity: 0.4,
    });
    const sparks = new THREE.Points(sparkGeo, sparkMat);
    scene.add(sparks);

    let targetX = 0;
    let targetY = 5.2;

    const onPointerMove = (e: PointerEvent) => {
      if (prefersReducedMotion) return;
      const nx = (e.clientX / window.innerWidth - 0.5) * 2;
      const ny = (e.clientY / window.innerHeight - 0.5) * 2;
      targetX = nx * 1.4;
      targetY = 5.2 - ny * 0.45;
    };

    const onResize = () => {
      if (!container || !renderer) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("resize", onResize);

    // Render initial frame immediately
    renderer.render(scene, camera);

    let rafId = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      rafId = window.requestAnimationFrame(animate);
      const elapsed = clock.getElapsedTime();

      camera.position.x += (targetX - camera.position.x) * 0.03;
      camera.position.y += (targetY - camera.position.y) * 0.03;
      camera.lookAt(0, 0.2, -6);

      // Gentle forward telemetry pulse along the circuit spline
      for (const item of nodes) {
        const u = (item.offset + elapsed * 0.045) % 1;
        item.mesh.position.copy(primaryCurve.getPoint(u));
      }
      grid.position.z = -12 + ((elapsed * 1.4) % 1.875);

      renderer?.render(scene, camera);
    };

    if (!prefersReducedMotion) {
      rafId = window.requestAnimationFrame(animate);
    }

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("resize", onResize);
      primaryGeo.dispose();
      primaryMat.dispose();
      secondaryGeo.dispose();
      secondaryMat.dispose();
      nodeGeo.dispose();
      nodeMat.dispose();
      sparkGeo.dispose();
      sparkMat.dispose();
      renderer?.dispose();
    };
  }, []);

  if (webglFailed) {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-telemetry-grid opacity-50"
      />
    );
  }

  return (
    <div
      ref={mountRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full opacity-85"
    />
  );
}
