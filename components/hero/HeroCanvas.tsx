'use client';

/**
 * The hero's architectural volume.
 *
 * Three.js is used here for the one thing CSS cannot fake: a real structure in
 * real space, so the slow push-in produces genuine perspective shear across the
 * frame — near mullions sweep past while the far mass barely moves — and a
 * light band travels over the geometry in world space rather than across a
 * flat gradient.
 *
 * Everything photographic stays in the DOM layers behind this canvas. Nothing
 * here is textured, so the whole scene is a single draw call of line segments.
 */

import { useEffect, useRef } from 'react';
import * as THREE from 'three';

import { gsap } from '@/lib/motion/gsap';

export type HeroSceneState = {
  /** 0 → 1 across the first-scroll transition. Drives the dolly. */
  progress: number;
  /** 0 → 1 during the intro hand-off. Drives the emergence from darkness. */
  opacity: number;
};

const VERT = /* glsl */ `
  varying float vDepth;
  varying vec3 vWorld;
  void main() {
    vec4 world = modelMatrix * vec4(position, 1.0);
    vWorld = world.xyz;
    vec4 mv = viewMatrix * world;
    vDepth = -mv.z;
    gl_Position = projectionMatrix * mv;
  }
`;

const FRAG = /* glsl */ `
  precision mediump float;
  uniform float uSweep;
  uniform float uOpacity;
  uniform vec3 uColor;
  uniform vec3 uHot;
  varying float vDepth;
  varying vec3 vWorld;

  void main() {
    // Diagonal band travelling through world space — reads as a light source
    // passing the structure rather than a gradient sliding over the image.
    float axis = vWorld.x + vWorld.y * 0.5;
    float band = 1.0 - smoothstep(0.0, 7.0, abs(axis - uSweep));

    // Depth falloff stands in for atmosphere; far geometry dissolves.
    float fade = 1.0 - smoothstep(10.0, 44.0, vDepth);

    // Lower floors sit in the dark so the mass feels grounded.
    float lift = smoothstep(-1.0, 7.0, vWorld.y);

    float alpha = uOpacity * fade * (0.10 + lift * 0.20 + band * 0.62);
    vec3 color = mix(uColor, uHot, band * 0.85);
    gl_FragColor = vec4(color, alpha);
  }
`;

/** A rectangular floor-plate outline plus its vertical mullions. */
function pushMass(
  out: number[],
  { cx, cz, w, d, floors, fh, bays }: { cx: number; cz: number; w: number; d: number; floors: number; fh: number; bays: number },
) {
  const x0 = cx - w / 2;
  const x1 = cx + w / 2;
  const z0 = cz - d / 2;
  const z1 = cz + d / 2;
  const top = floors * fh;

  const seg = (ax: number, ay: number, az: number, bx: number, by: number, bz: number) =>
    out.push(ax, ay, az, bx, by, bz);

  for (let f = 0; f <= floors; f += 1) {
    const y = f * fh;
    seg(x0, y, z0, x1, y, z0);
    seg(x1, y, z0, x1, y, z1);
    seg(x1, y, z1, x0, y, z1);
    seg(x0, y, z1, x0, y, z0);
  }

  for (let b = 0; b <= bays; b += 1) {
    const x = x0 + (w / bays) * b;
    seg(x, 0, z0, x, top, z0);
    seg(x, 0, z1, x, top, z1);
  }
  seg(x0, 0, z0, x0, top, z0);
  seg(x1, 0, z1, x1, top, z1);
}

function buildGeometry(): THREE.BufferGeometry {
  const pts: number[] = [];

  // Principal mass, right of frame — mirrors the reference composition.
  pushMass(pts, { cx: 4.4, cz: -7, w: 6.4, d: 5, floors: 13, fh: 0.92, bays: 6 });
  // Secondary mass, further back and left, for parallax separation.
  pushMass(pts, { cx: -6.2, cz: -15, w: 4.4, d: 4, floors: 9, fh: 0.92, bays: 3 });

  // Ground plan grid — sparse, and it stops short so it never draws a horizon.
  for (let i = -14; i <= 14; i += 2) {
    pts.push(i, -0.02, -26, i, -0.02, 6);
    pts.push(-14, -0.02, i - 10, 14, -0.02, i - 10);
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  return geometry;
}

export default function HeroCanvas({ state }: { state: React.RefObject<HeroSceneState> }) {
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = host.current;
    if (!el) return;

    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'high-performance' });
    renderer.setClearAlpha(0);
    // Capped: past 2× the extra pixels buy nothing on line-work and cost a lot.
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 120);

    const uniforms = {
      uSweep: { value: -14 },
      uOpacity: { value: 0 },
      uColor: { value: new THREE.Color('#7d6a42') },
      uHot: { value: new THREE.Color('#efdcb4') },
    };

    const material = new THREE.ShaderMaterial({
      vertexShader: VERT,
      fragmentShader: FRAG,
      uniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const geometry = buildGeometry();
    const lines = new THREE.LineSegments(geometry, material);
    scene.add(lines);

    const resize = () => {
      const { clientWidth: w, clientHeight: h } = el;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    resize();

    const observer = new ResizeObserver(resize);
    observer.observe(el);

    // The light band loops independently of scroll — the building keeps
    // breathing even when the page is still.
    const sweep = gsap.to(uniforms.uSweep, {
      value: 22,
      duration: 9,
      ease: 'sine.inOut',
      repeat: -1,
      repeatDelay: 2.4,
    });

    let visible = true;
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      // Pausing the sweep as well means an offscreen hero costs nothing at all.
      if (visible) sweep.play();
      else sweep.pause();
    });
    io.observe(el);

    const tick = () => {
      if (!visible) return;
      const s = state.current;
      const p = s?.progress ?? 0;

      // Dolly in and tilt up very slightly. Matching the CSS plate scale keeps
      // the DOM layers and the WebGL layer reading as one camera.
      camera.position.set(0.4 + p * 0.6, 5.2 + p * 1.5, 15.5 - p * 6.2);
      camera.lookAt(2.2, 5.4 + p * 0.8, -6);

      uniforms.uOpacity.value = s?.opacity ?? 0;
      renderer.render(scene, camera);
    };

    gsap.ticker.add(tick);

    return () => {
      gsap.ticker.remove(tick);
      sweep.kill();
      io.disconnect();
      observer.disconnect();
      geometry.dispose();
      material.dispose();
      renderer.dispose();
      el.removeChild(renderer.domElement);
    };
  }, [state]);

  return <div ref={host} style={{ position: 'absolute', inset: 0 }} aria-hidden="true" />;
}
