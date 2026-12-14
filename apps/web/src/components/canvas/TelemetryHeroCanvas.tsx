"use client";

import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";

export function TelemetryHeroCanvas() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglFailed, setWebglFailed] = useState(false);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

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
    scene.fog = new THREE.FogExp2(0x151517, 0.036);

    const camera = new THREE.PerspectiveCamera(48, width / height, 0.1, 120);
    camera.position.set(0, 5.2, 16);
    camera.lookAt(0, 0.2, -6);

    // Architectural dark perspective grid
    const grid = new THREE.GridHelper(90, 48, 0x3c3c3f, 0x252527);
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
      opacity: 0.75,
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

    // Mark the apexes on the circuit line.
    const nodeCount = 14;
    const nodeGeo = new THREE.SphereGeometry(0.11, 12, 12);
    const nodeMat = new THREE.MeshBasicMaterial({ color: 0xe10600 });
    for (let i = 0; i < nodeCount; i++) {
      const mesh = new THREE.Mesh(nodeGeo, nodeMat);
      const offset = i / nodeCount;
      const pos = primaryCurve.getPoint(offset);
      mesh.position.copy(pos);
      scene.add(mesh);
    }

    const onResize = () => {
      if (!container || !renderer) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      renderer.render(scene, camera);
    };

    window.addEventListener("resize", onResize);

    // Render initial frame immediately
    renderer.render(scene, camera);

    return () => {
      window.removeEventListener("resize", onResize);
      primaryGeo.dispose();
      primaryMat.dispose();
      secondaryGeo.dispose();
      secondaryMat.dispose();
      nodeGeo.dispose();
      nodeMat.dispose();
      grid.dispose();
      renderer?.dispose();
    };
  }, []);

  if (webglFailed) {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-asrt-surface"
      />
    );
  }

  return (
    <div
      ref={mountRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
    />
  );
}
