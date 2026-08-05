'use client';

/**
 * The particle dome at the centre of the partner orbit.
 *
 * A shell of points on a sphere, half of it below the horizon. Depth decides
 * everything visible about it: points on the far side dim toward nothing, so
 * the shell reads as a lit volume rather than a ring of dots, and the slow turn
 * produces real occlusion instead of a texture sliding past.
 *
 * One draw call, no textures, no post-processing — the same budget the hero
 * canvas runs on. The DOM wireframe underneath carries the composition on its
 * own wherever this cannot mount.
 */

import { useEffect, useRef } from 'react';
import * as THREE from 'three';

import { gsap } from '@/lib/motion/gsap';
import { EASE, ORBIT } from '@/lib/motion/tokens';

const RADIUS = 1.7;
const CAMERA_Z = 5.4;
/** Dense enough to read as a surface rather than a scatter. Still one draw
 *  call of untextured points, which is why the number can be this high. */
const COUNT = 11000;

const VERT = /* glsl */ `
  attribute float aSeed;
  uniform float uSize;
  uniform float uOpacity;
  varying float vAlpha;
  varying float vHue;

  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    float depth = -mv.z;

    // Far hemisphere falls back but is not erased — a trace of the far side is
    // what makes the shell read as a body you can see into rather than a disc.
    float front = smoothstep(${(CAMERA_Z + RADIUS).toFixed(2)}, ${(CAMERA_Z - RADIUS * 0.55).toFixed(2)}, depth);

    vAlpha = uOpacity * (0.1 + front * 0.9) * (0.3 + aSeed * 0.7);
    // Hash of aSeed, decorrelated from the alpha/size use above so colour
    // variance doesn't just track brightness variance — that would read as
    // "big particles are gold" rather than a genuine scatter of hue.
    vHue = fract(sin(aSeed * 91.345) * 47453.7);
    gl_PointSize = uSize * (0.55 + aSeed * 0.75) * (${CAMERA_Z.toFixed(2)} / depth);
    gl_Position = projectionMatrix * mv;
  }
`;

const FRAG = /* glsl */ `
  precision mediump float;
  uniform vec3 uColor;
  uniform vec3 uGold;
  uniform vec3 uHot;
  varying float vAlpha;
  varying float vHue;

  void main() {
    // Round the square point sprite and soften its edge. Cheaper than a texture
    // lookup and it never needs an atlas shipped with it.
    vec2 d = gl_PointCoord - 0.5;
    float r2 = dot(d, d);
    if (r2 > 0.25) discard;

    float core = 1.0 - smoothstep(0.02, 0.25, r2);
    // Base tint is a per-particle blue/gold split rather than one flat colour —
    // roughly a third gold, the rest blue, so the dome reads as a scatter of
    // two metals rather than a single dyed mass. Every particle still whitens
    // toward its own core, so the mix never muddies into a third, dull colour.
    vec3 base = mix(uColor, uGold, step(0.68, vHue));
    gl_FragColor = vec4(mix(base, uHot, core * 0.6), vAlpha * core);
  }
`;

/**
 * Fibonacci sphere. An even spread with no seam and no pole cluster — a
 * lat/long lattice bunches at the top, which is exactly the part of this dome
 * that stays in frame.
 */
function buildGeometry(): THREE.BufferGeometry {
  const positions = new Float32Array(COUNT * 3);
  const seeds = new Float32Array(COUNT);
  const golden = Math.PI * (3 - Math.sqrt(5));

  for (let i = 0; i < COUNT; i += 1) {
    const y = 1 - (i / (COUNT - 1)) * 2;
    const ring = Math.sqrt(Math.max(0, 1 - y * y));
    const theta = golden * i;

    // Biased hard toward the surface but allowed to fall inward, so the dome has
    // a skin and a faint interior instead of being a hollow soap bubble. The
    // jitter also stops the lattice resolving into visible spirals.
    const r = RADIUS * (0.72 + Math.random() ** 0.28 * 0.28);

    positions[i * 3] = Math.cos(theta) * ring * r;
    positions[i * 3 + 1] = y * r;
    positions[i * 3 + 2] = Math.sin(theta) * ring * r;
    seeds[i] = Math.random();
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));
  return geometry;
}

export default function BrandDome() {
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = host.current;
    if (!el) return;

    const renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: false,
      powerPreference: 'low-power',
    });
    renderer.setClearAlpha(0);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 40);
    camera.position.set(0, 0, CAMERA_Z);

    const uniforms = {
      uSize: { value: 2.4 },
      uOpacity: { value: 0 },
      uColor: { value: new THREE.Color('#4a7ec0') },
      // The brand gold, not the hotter --gold-hi — that one is reserved for
      // the whitened core every particle already gets via uHot.
      uGold: { value: new THREE.Color('#c9a96a') },
      uHot: { value: new THREE.Color('#e6eefb') },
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
    const points = new THREE.Points(geometry, material);
    // Tilted off-axis so the turn shows as a body rolling rather than a disc
    // spinning — the pole never points at the viewer.
    points.rotation.set(0.2, 0, 0.14);
    scene.add(points);

    const resize = () => {
      const { clientWidth: w, clientHeight: h } = el;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      // Point size tracks the element, so a 220px dome and a 440px one carry the
      // same visual density rather than the small one turning into gravel.
      uniforms.uSize.value = (h / 440) * 1.9 * renderer.getPixelRatio();
    };
    resize();

    const observer = new ResizeObserver(resize);
    observer.observe(el);

    const spin = (Math.PI * 2) / ORBIT.domePeriod;
    let fadeIn: gsap.core.Tween | null = null;
    let visible = false;

    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      // First time it is genuinely on screen, and not before — an offscreen
      // dome that has already faded up has spent its entrance on nobody.
      if (visible && !fadeIn) {
        fadeIn = gsap.to(uniforms.uOpacity, {
          value: 1,
          duration: ORBIT.domeIn,
          ease: EASE.reveal,
        });
      }
    });
    io.observe(el);

    const tick = (_time: number, deltaTime: number) => {
      if (!visible) return;
      // Accumulated delta rather than absolute time, so the dome resumes where
      // it stopped instead of jumping forward after being scrolled past.
      points.rotation.y += spin * (deltaTime / 1000);
      renderer.render(scene, camera);
    };

    gsap.ticker.add(tick);

    return () => {
      gsap.ticker.remove(tick);
      fadeIn?.kill();
      io.disconnect();
      observer.disconnect();
      geometry.dispose();
      material.dispose();
      renderer.dispose();
      el.removeChild(renderer.domElement);
    };
  }, []);

  return <div ref={host} style={{ position: 'absolute', inset: 0 }} aria-hidden="true" />;
}
