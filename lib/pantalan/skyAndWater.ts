import * as THREE from "three";
import { BirdData, BubbleData, FishData, SeagrassData, SkyUniforms } from "./types";
import { createScallopedShellGeometry } from "./geometryHelpers";
import { createTurtleShellTexture, createVoronoiCausticTexture } from "./textures";

/**
 * Custom GLSL Atmospheric Sky Dome with Rayleigh/Mie horizon gradient,
 * glowing sun disc/halo, soft procedural clouds, and Manila Bay Sunset transition.
 */
export function createAtmosphericSkyDome(): {
  skyDome: THREE.Mesh;
  skyUniforms: SkyUniforms;
} {
  const skyUniforms: SkyUniforms = {
    uTime: { value: 0 },
    uSunsetBlend: { value: 0 },
    uSunDir: { value: new THREE.Vector3(10.5, 14.5, 8.5).normalize() },
  };

  const skyMat = new THREE.ShaderMaterial({
    uniforms: skyUniforms as unknown as Record<string, THREE.IUniform>,
    side: THREE.BackSide,
    depthWrite: false,
    vertexShader: `
      varying vec3 vWorldDir;
      void main() {
        vWorldDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uSunsetBlend;
      uniform vec3 uSunDir;
      varying vec3 vWorldDir;

      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      float noise2D(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float a = hash21(i);
        float b = hash21(i + vec2(1.0, 0.0));
        float c = hash21(i + vec2(0.0, 1.0));
        float d = hash21(i + vec2(1.0, 1.0));
        return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
      }

      void main() {
        vec3 dir = normalize(vWorldDir);
        float h = clamp(dir.y * 0.5 + 0.5, 0.0, 1.0);
        float horizon = smoothstep(-0.15, 0.48, dir.y);

        // Noon Tropical Deep Ocean Studio Atmosphere
        vec3 noonZenith = vec3(0.035, 0.095, 0.21);
        vec3 noonMid = vec3(0.06, 0.22, 0.38);
        vec3 noonHorizon = vec3(0.16, 0.42, 0.56);
        vec3 noonNadir = vec3(0.025, 0.055, 0.11);

        vec3 noonSky = mix(noonNadir, noonHorizon, smoothstep(-0.25, 0.02, dir.y));
        noonSky = mix(noonSky, noonMid, smoothstep(0.02, 0.25, dir.y));
        noonSky = mix(noonSky, noonZenith, smoothstep(0.25, 0.85, dir.y));

        // Manila Bay Golden Sunset Atmosphere
        vec3 sunsetZenith = vec3(0.09, 0.06, 0.18);
        vec3 sunsetMid = vec3(0.38, 0.14, 0.26);
        vec3 sunsetHorizon = vec3(0.95, 0.45, 0.18);
        vec3 sunsetNadir = vec3(0.07, 0.04, 0.09);

        vec3 sunsetSky = mix(sunsetNadir, sunsetHorizon, smoothstep(-0.22, 0.03, dir.y));
        sunsetSky = mix(sunsetSky, sunsetMid, smoothstep(0.03, 0.28, dir.y));
        sunsetSky = mix(sunsetSky, sunsetZenith, smoothstep(0.28, 0.85, dir.y));

        vec3 col = mix(noonSky, sunsetSky, uSunsetBlend);

        // Sun glow & Mie scattering halo
        float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
        vec3 sunGlowColor = mix(vec3(0.85, 0.96, 1.0), vec3(1.0, 0.62, 0.24), uSunsetBlend);
        col += sunGlowColor * pow(sunDot, 12.0) * (0.28 + 0.36 * uSunsetBlend);
        col += vec3(1.0, 0.95, 0.82) * smoothstep(0.994, 0.9992, sunDot) * 0.85;

        // Soft drifting upper-horizon cirrus wisps
        if (dir.y > 0.02) {
          vec2 cloudUV = dir.xz / (dir.y + 0.35) * 1.4 + vec2(uTime * 0.012, uTime * 0.005);
          float c1 = noise2D(cloudUV * 1.8);
          float c2 = noise2D(cloudUV * 3.7 + 4.1);
          float cloudMask = smoothstep(0.56, 0.88, c1 * 0.65 + c2 * 0.35) * horizon * (1.0 - smoothstep(0.45, 0.95, dir.y));
          vec3 cloudCol = mix(vec3(0.75, 0.92, 0.98), vec3(1.0, 0.68, 0.42), uSunsetBlend);
          col = mix(col, cloudCol, cloudMask * 0.22);
        }

        // Subtle dark studio vignette below plinth
        col = mix(col, vec3(0.03, 0.055, 0.105), smoothstep(0.0, -0.45, dir.y) * 0.72);

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });

  const skyGeo = new THREE.SphereGeometry(38, 32, 20);
  const skyDome = new THREE.Mesh(skyGeo, skyMat);
  return { skyDome, skyUniforms };
}

/**
 * Builds the Palawan white sand seabed with animated Voronoi caustics,
 * sculpted underwater reef, organic table & staghorn corals, fluted Taklobo clam,
 * multi-segment curved seagrass, reef fish, and scute-textured Pawikan sea turtle.
 */
export function buildMarineEcosystem(scene: THREE.Scene): {
  seabedMat: THREE.MeshStandardMaterial;
  causticTexture: THREE.CanvasTexture;
  seagrassList: SeagrassData[];
  bubbles: BubbleData[];
  fishList: FishData[];
  pawikan: THREE.Group;
  flipperFL: THREE.Mesh;
  flipperFR: THREE.Mesh;
} {
  // 1. PALAWAN WHITE SAND SEABED WITH ANIMATED VORONOI CAUSTICS
  const causticTexture = createVoronoiCausticTexture();
  const seabedGeo = new THREE.PlaneGeometry(8.8, 5.6, 48, 34);
  seabedGeo.rotateX(-Math.PI * 0.5);

  const sandPos = seabedGeo.attributes.position;
  for (let i = 0; i < sandPos.count; i++) {
    const sx = sandPos.getX(i);
    const sz = sandPos.getZ(i);
    const nx = sx / 4.3;
    const nz = sz / 2.7;
    const distFromCenter = Math.hypot(nx, nz);

    if (distFromCenter > 0.96) {
      const factor = 0.96 / distFromCenter;
      sandPos.setX(i, sx * factor);
      sandPos.setZ(i, sz * factor);
    }
    const edgeWeight = Math.max(0, 1 - Math.pow(Math.min(distFromCenter, 0.96) / 0.92, 3));
    // Gentle underwater tidal sand ripples + undulating dunes
    const dunes = Math.sin(sx * 1.1) * Math.cos(sz * 1.2) * 0.065;
    const microRipples = Math.sin(sx * 6.5 + sz * 2.2) * 0.012;
    const sy = (dunes + microRipples + 0.085) * edgeWeight + 0.02;
    sandPos.setY(i, sy);
  }
  seabedGeo.computeVertexNormals();

  const seabedMat = new THREE.MeshStandardMaterial({
    map: causticTexture,
    roughness: 0.86,
    metalness: 0.03,
    color: "#f8f1e4",
  });
  const seabed = new THREE.Mesh(seabedGeo, seabedMat);
  seabed.position.set(0, 0.02, 0);
  seabed.receiveShadow = true;
  scene.add(seabed);

  // 2. CORAL RUBBLE & REEF ROCKS (grounds corals into natural rock outcrops)
  const reefGroup = new THREE.Group();
  scene.add(reefGroup);

  const rubbleMat = new THREE.MeshStandardMaterial({ color: "#9ca3af", roughness: 0.92 });
  const rubbleSpots = [
    { x: 0.85, z: 0.45, s: 0.24 },
    { x: 1.45, z: 0.85, s: 0.18 },
    { x: 0.35, z: 1.38, s: 0.21 },
    { x: -0.25, z: 1.62, s: 0.16 },
    { x: 1.52, z: 0.1, s: 0.15 },
    { x: 0.72, z: 0.88, s: 0.28 },
  ];
  rubbleSpots.forEach((rb, idx) => {
    const rockGeo = new THREE.DodecahedronGeometry(rb.s, 1);
    const rPos = rockGeo.attributes.position;
    for (let i = 0; i < rPos.count; i++) {
      const vx = rPos.getX(i);
      const vy = rPos.getY(i);
      const vz = rPos.getZ(i);
      const n = 1 + Math.sin(vx * 14 + idx) * Math.cos(vz * 11) * 0.22;
      rPos.setXYZ(i, vx * n, vy * 0.52 * n, vz * n);
    }
    rockGeo.computeVertexNormals();
    const rock = new THREE.Mesh(rockGeo, rubbleMat);
    rock.position.set(rb.x, 0.09, rb.z);
    rock.rotation.y = idx * 1.1;
    reefGroup.add(rock);
  });

  // A. Sculpted Lobed Acropora Table Corals (wavy organic plates instead of flat cylinders)
  const tableCoords = [
    { x: 0.9, z: 0.4, r: 0.34, color: "#ea580c" },
    { x: 1.4, z: 0.8, r: 0.27, color: "#d97706" },
    { x: 0.4, z: 1.4, r: 0.29, color: "#c084fc" },
    { x: -0.2, z: 1.7, r: 0.23, color: "#10b981" },
  ];

  const stemMat = new THREE.MeshStandardMaterial({ color: "#78716c", roughness: 0.88 });

  const createOrganicCoralPlate = (radius: number, seed: number): THREE.BufferGeometry => {
    const geo = new THREE.CylinderGeometry(radius, radius * 0.65, 0.032, 22, 2);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const px = pos.getX(i);
      const py = pos.getY(i);
      const pz = pos.getZ(i);
      const r = Math.hypot(px, pz);
      if (r > 0.02) {
        const ang = Math.atan2(pz, px);
        const lobe = 1 + Math.sin(ang * 5 + seed) * 0.16 + Math.cos(ang * 9 - seed) * 0.08;
        const rippleY = Math.sin(r * 16 + ang * 4) * 0.012;
        pos.setXYZ(i, px * lobe, py + rippleY, pz * lobe);
      }
    }
    geo.computeVertexNormals();
    return geo;
  };

  tableCoords.forEach((tc, idx) => {
    const plateMat = new THREE.MeshStandardMaterial({ color: tc.color, roughness: 0.62 });

    // Curved gnarled stalk
    const stemCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(tc.x, 0.06, tc.z),
      new THREE.Vector3(tc.x + 0.02, 0.16, tc.z - 0.01),
      new THREE.Vector3(tc.x, 0.27, tc.z),
    ]);
    const stem = new THREE.Mesh(new THREE.TubeGeometry(stemCurve, 8, 0.042, 7, false), stemMat);
    reefGroup.add(stem);

    const plate1 = new THREE.Mesh(createOrganicCoralPlate(tc.r, idx * 1.3), plateMat);
    plate1.position.set(tc.x, 0.27, tc.z);
    plate1.rotation.set(0.08, idx * 0.9, -0.06);
    reefGroup.add(plate1);

    const plate2 = new THREE.Mesh(createOrganicCoralPlate(tc.r * 0.66, idx * 2.1 + 1.0), plateMat);
    plate2.position.set(tc.x + 0.06, 0.35, tc.z + 0.04);
    plate2.rotation.set(-0.07, idx * 1.4, 0.09);
    reefGroup.add(plate2);
  });

  // B. Organic Curved Branching Staghorn Antlers (TubeGeometry with rounded polyp tips)
  const coralPalette = ["#ea580c", "#d97706", "#c084fc", "#10b981", "#fbbf24", "#38bdf8"];
  const staghornSpots = [
    { x: 1.5, z: 0.1 },
    { x: 1.2, z: 1.3 },
    { x: 0.1, z: 1.1 },
    { x: -0.4, z: 0.7 },
    { x: 0.6, z: -0.4 },
  ];

  staghornSpots.forEach((spot, idx) => {
    const sGroup = new THREE.Group();
    sGroup.position.set(spot.x, 0.08, spot.z);
    const branchColor = coralPalette[idx % coralPalette.length];
    const branchMat = new THREE.MeshStandardMaterial({ color: branchColor, roughness: 0.65 });

    for (let b = 0; b < 5; b++) {
      const ang = (b / 5) * Math.PI * 2 + idx * 0.3;
      const dx = Math.cos(ang);
      const dz = Math.sin(ang);

      const mainCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(dx * 0.07, 0.14, dz * 0.07),
        new THREE.Vector3(dx * 0.14, 0.31, dz * 0.14),
      ]);
      const branch = new THREE.Mesh(new THREE.TubeGeometry(mainCurve, 8, 0.017, 6, false), branchMat);
      sGroup.add(branch);

      const tipCap = new THREE.Mesh(new THREE.SphereGeometry(0.017, 6, 6), branchMat);
      tipCap.position.set(dx * 0.14, 0.31, dz * 0.14);
      sGroup.add(tipCap);

      // Forking side branchlet
      const forkAng = ang + 0.55;
      const forkCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(dx * 0.07, 0.14, dz * 0.07),
        new THREE.Vector3(Math.cos(forkAng) * 0.13, 0.24, Math.sin(forkAng) * 0.13),
        new THREE.Vector3(Math.cos(forkAng) * 0.18, 0.34, Math.sin(forkAng) * 0.18),
      ]);
      const subFork = new THREE.Mesh(new THREE.TubeGeometry(forkCurve, 6, 0.011, 5, false), branchMat);
      sGroup.add(subFork);

      const subTip = new THREE.Mesh(new THREE.SphereGeometry(0.011, 5, 5), branchMat);
      subTip.position.set(Math.cos(forkAng) * 0.18, 0.34, Math.sin(forkAng) * 0.18);
      sGroup.add(subTip);
    }
    reefGroup.add(sGroup);
  });

  // C. Fluted Scalloped Giant Clam (Taklobo) with Ruffled Electric-Cyan Mantle
  const clamGroup = new THREE.Group();
  clamGroup.position.set(0.75, 0.22, 0.85);
  clamGroup.rotation.y = -0.55;

  const clamShellMat = new THREE.MeshStandardMaterial({
    color: "#e2e8f0",
    roughness: 0.72,
    side: THREE.DoubleSide,
  });
  const mantleMat = new THREE.MeshStandardMaterial({
    color: "#00f5ff",
    emissive: "#0891b2",
    emissiveIntensity: 0.52,
    roughness: 0.22,
    side: THREE.DoubleSide,
  });

  const flutedValveGeo = createScallopedShellGeometry(0.26, 6);
  const bottomShell = new THREE.Mesh(flutedValveGeo, clamShellMat);
  bottomShell.rotation.x = Math.PI * 0.18;
  clamGroup.add(bottomShell);

  const topShell = new THREE.Mesh(flutedValveGeo, clamShellMat);
  topShell.rotation.x = Math.PI * 0.82;
  topShell.position.y = 0.02;
  clamGroup.add(topShell);

  // Ruffled fleshy wavy mantle protruding between shell lips
  const mantleGeo = new THREE.RingGeometry(0.06, 0.22, 28, 3, 0, Math.PI);
  mantleGeo.rotateX(-Math.PI * 0.5);
  const mPos = mantleGeo.attributes.position;
  for (let i = 0; i < mPos.count; i++) {
    const mx = mPos.getX(i);
    const mz = mPos.getZ(i);
    const r = Math.hypot(mx, mz);
    const ang = Math.atan2(mz, mx);
    const wave = Math.sin(ang * 10) * 0.022 * (r / 0.22);
    mPos.setY(i, wave);
  }
  mantleGeo.computeVertexNormals();

  const mantle = new THREE.Mesh(mantleGeo, mantleMat);
  mantle.position.set(0, 0.025, 0.02);
  clamGroup.add(mantle);

  const siphonMat = new THREE.MeshBasicMaterial({ color: "#022c22" });
  const siphon1 = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.008, 6, 12), siphonMat);
  siphon1.rotation.x = Math.PI * 0.5;
  siphon1.position.set(-0.055, 0.035, 0.09);
  clamGroup.add(siphon1);

  const siphon2 = new THREE.Mesh(new THREE.TorusGeometry(0.026, 0.008, 6, 12), siphonMat);
  siphon2.rotation.x = Math.PI * 0.5;
  siphon2.position.set(0.055, 0.035, 0.09);
  clamGroup.add(siphon2);

  reefGroup.add(clamGroup);

  // 3. CURVED TAPERED SEAGRASS TUFTS (Multi-segment natural undulating ribbons)
  const seagrassList: SeagrassData[] = [];
  const grassMat = new THREE.MeshStandardMaterial({
    color: "#15803d",
    roughness: 0.52,
    side: THREE.DoubleSide,
  });

  const grassGeo = new THREE.PlaneGeometry(0.036, 0.54, 1, 5);
  grassGeo.translate(0, 0.27, 0);
  const gPos = grassGeo.attributes.position;
  for (let i = 0; i < gPos.count; i++) {
    const gy = gPos.getY(i);
    const t = gy / 0.54;
    const taper = 1.0 - Math.pow(t, 1.4) * 0.9;
    gPos.setX(i, gPos.getX(i) * taper);
    gPos.setZ(i, Math.sin(t * Math.PI) * 0.045);
  }
  grassGeo.computeVertexNormals();

  for (let g = 0; g < 36; g++) {
    const clusterAngle = (g * 2.399) % (Math.PI * 2);
    const clusterRad = 0.25 + ((g * 0.17) % 1.4);
    const gx = -0.3 + Math.cos(clusterAngle) * clusterRad;
    const gz = -0.2 + Math.sin(clusterAngle) * clusterRad;
    const blade = new THREE.Mesh(grassGeo, grassMat);
    blade.position.set(gx, 0.1, gz);
    blade.rotation.y = (g * 1.17) % Math.PI;
    blade.scale.y = 0.75 + (g % 5) * 0.11;
    reefGroup.add(blade);
    seagrassList.push({
      mesh: blade,
      baseRotationZ: ((g % 7) - 3) * 0.05,
      freq: 2.0 + (g % 4) * 0.35,
      phase: g * 0.85,
      swayAmp: 0.14 + (g % 3) * 0.03,
    });
  }

  // 4. RISING MICRO-BUBBLES (Lightweight specular translucent spheres - zero heavy transmission pass)
  const bubbles: BubbleData[] = [];
  const bubbleMat = new THREE.MeshStandardMaterial({
    color: "#e0f7fa",
    transparent: true,
    opacity: 0.55,
    roughness: 0.08,
    metalness: 0.2,
  });
  const bubbleGeo = new THREE.SphereGeometry(0.022, 8, 8);
  for (let b = 0; b < 24; b++) {
    const bubble = new THREE.Mesh(bubbleGeo, bubbleMat);
    const startX = (Math.sin(b * 7.3) * 0.5) * 4.2;
    const startZ = (Math.cos(b * 11.1) * 0.5) * 4.0;
    const startY = 0.25 + ((b * 0.43) % 2.8);
    bubble.position.set(startX, startY, startZ);
    bubble.scale.setScalar(0.65 + (b % 4) * 0.22);
    scene.add(bubble);
    bubbles.push({
      mesh: bubble,
      speed: 0.38 + (b % 5) * 0.08,
      resetY: 0.22,
      maxY: 3.32,
      wobbleSpeed: 2.5 + (b % 4) * 0.5,
      wobbleOffset: b * 1.3,
    });
  }

  // 5. SCULPTED TROPICAL REEF FISH (Anatomical lathed body + forked caudal tail + dorsal fin)
  const fishList: FishData[] = [];
  const fishConfigs = [
    { body: "#f97316", stripe: "#ffffff", name: "clownfish" },
    { body: "#facc15", stripe: "#0f172a", name: "moorish" },
    { body: "#06b6d4", stripe: "#1d4ed8", name: "damselfish" },
  ];

  // Smooth anatomical fusiform fish body via LatheGeometry
  const fishProfile: THREE.Vector2[] = [
    new THREE.Vector2(0.001, -0.095), // tail peduncle
    new THREE.Vector2(0.016, -0.07),
    new THREE.Vector2(0.036, -0.025),
    new THREE.Vector2(0.044, 0.02),
    new THREE.Vector2(0.036, 0.06),
    new THREE.Vector2(0.018, 0.085),
    new THREE.Vector2(0.001, 0.098), // snout
  ];
  const sculptedFishBodyGeo = new THREE.LatheGeometry(fishProfile, 12);
  sculptedFishBodyGeo.rotateZ(-Math.PI * 0.5); // +X forward
  sculptedFishBodyGeo.scale(1, 1.15, 0.62); // natural compressed fish torso

  const forkedTailShape = new THREE.Shape();
  forkedTailShape.moveTo(0, 0);
  forkedTailShape.lineTo(-0.075, 0.056);
  forkedTailShape.quadraticCurveTo(-0.045, 0, -0.075, -0.056);
  forkedTailShape.closePath();
  const forkedTailGeo = new THREE.ShapeGeometry(forkedTailShape);

  const pectoralShape = new THREE.Shape();
  pectoralShape.moveTo(0, 0);
  pectoralShape.quadraticCurveTo(-0.03, 0.025, -0.052, 0.008);
  pectoralShape.quadraticCurveTo(-0.03, -0.018, 0, 0);
  const pectoralGeo = new THREE.ShapeGeometry(pectoralShape);

  for (let f = 0; f < 12; f++) {
    const cfg = fishConfigs[f % fishConfigs.length];
    const fishGroup = new THREE.Group();

    const fMat = new THREE.MeshStandardMaterial({ color: cfg.body, roughness: 0.32, side: THREE.DoubleSide });
    const fStripeMat = new THREE.MeshStandardMaterial({ color: cfg.stripe, roughness: 0.35 });

    const body = new THREE.Mesh(sculptedFishBodyGeo, fMat);
    fishGroup.add(body);

    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.036, 12), fStripeMat);
    band.rotation.z = Math.PI * 0.5;
    band.scale.set(1.0, 1.0, 0.64);
    band.position.x = 0.005;
    fishGroup.add(band);

    // Dorsal crest (extra tall streamer on Moorish idol!)
    const dorsalHeight = cfg.name === "moorish" ? 0.095 : 0.032;
    const dorsalGeo = new THREE.ConeGeometry(0.024, dorsalHeight, 4);
    const dorsal = new THREE.Mesh(dorsalGeo, fStripeMat);
    dorsal.position.set(-0.01, 0.048 + dorsalHeight * 0.35, 0);
    dorsal.rotation.z = 0.38;
    dorsal.scale.z = 0.2;
    fishGroup.add(dorsal);

    const finL = new THREE.Mesh(pectoralGeo, fMat);
    finL.position.set(0.028, -0.01, 0.026);
    finL.rotation.y = 0.55;
    fishGroup.add(finL);

    const finR = new THREE.Mesh(pectoralGeo, fMat);
    finR.position.set(0.028, -0.01, -0.026);
    finR.rotation.y = -0.55;
    fishGroup.add(finR);

    const tail = new THREE.Mesh(forkedTailGeo, fMat);
    tail.position.set(-0.085, 0, 0);
    fishGroup.add(tail);

    scene.add(fishGroup);

    fishList.push({
      group: fishGroup,
      tail,
      finL,
      finR,
      orbitRadius: 1.05 + ((f * 0.29) % 1.55),
      speed: 0.52 + (f % 4) * 0.12,
      angle: (f / 12) * Math.PI * 2,
      baseY: 0.82 + ((f * 0.37) % 1.85),
      swimFreq: 9.2 + (f % 3) * 1.4,
      phase: f * 0.9,
      verticalAmp: 0.08 + (f % 3) * 0.03,
    });
  }

  // 6. SCULPTED SEA TURTLE (PAWIKAN) with Tortoiseshell Scutes & Hydrofoil Flippers
  const pawikan = new THREE.Group();
  const turtleShellTexture = createTurtleShellTexture();
  const carapaceMat = new THREE.MeshStandardMaterial({
    map: turtleShellTexture,
    roughness: 0.45,
    metalness: 0.05,
  });
  const plastronMat = new THREE.MeshStandardMaterial({ color: "#fef3c7", roughness: 0.52 });
  const turtleSkinMat = new THREE.MeshStandardMaterial({ color: "#4d5e42", roughness: 0.55 });

  // Domed teardrop carapace with marginal scute rim
  const carapaceGeo = new THREE.SphereGeometry(0.25, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.55);
  carapaceGeo.scale(1.38, 0.58, 1.02);
  const carapace = new THREE.Mesh(carapaceGeo, carapaceMat);
  pawikan.add(carapace);

  const shellRim = new THREE.Mesh(new THREE.TorusGeometry(0.245, 0.024, 8, 22), turtleSkinMat);
  shellRim.rotation.x = Math.PI * 0.5;
  shellRim.scale.set(1.38, 1.02, 0.7);
  shellRim.position.y = -0.012;
  pawikan.add(shellRim);

  const plastron = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 10), plastronMat);
  plastron.scale.set(1.25, 0.3, 0.92);
  plastron.position.y = -0.035;
  pawikan.add(plastron);

  // Sculpted neck + tapered sea turtle head & beak
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.068, 0.14, 10), turtleSkinMat);
  neck.rotation.z = Math.PI * 0.44;
  neck.position.set(0.32, 0.01, 0);
  pawikan.add(neck);

  const tHead = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 10), turtleSkinMat);
  tHead.position.set(0.41, 0.025, 0);
  tHead.scale.set(1.32, 0.86, 0.85);
  pawikan.add(tHead);

  const eyeMat = new THREE.MeshBasicMaterial({ color: "#0f172a" });
  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.014, 6, 6), eyeMat);
  eyeL.position.set(0.45, 0.048, 0.046);
  pawikan.add(eyeL);

  const eyeR = new THREE.Mesh(new THREE.SphereGeometry(0.014, 6, 6), eyeMat);
  eyeR.position.set(0.45, 0.048, -0.046);
  pawikan.add(eyeR);

  // Curved swept hydrofoil front flippers via ExtrudeGeometry
  const frontFlipperShape = new THREE.Shape();
  frontFlipperShape.moveTo(0, 0);
  frontFlipperShape.bezierCurveTo(0.08, 0.06, 0.22, 0.04, 0.3, -0.02);
  frontFlipperShape.bezierCurveTo(0.22, -0.07, 0.09, -0.055, 0, -0.03);
  frontFlipperShape.closePath();

  const frontFlipperGeo = new THREE.ExtrudeGeometry(frontFlipperShape, {
    depth: 0.018,
    bevelEnabled: true,
    bevelThickness: 0.007,
    bevelSize: 0.007,
    bevelSegments: 2,
  });
  frontFlipperGeo.rotateX(Math.PI * 0.5);

  const flipperFL = new THREE.Mesh(frontFlipperGeo, turtleSkinMat);
  flipperFL.position.set(0.18, 0.0, 0.19);
  flipperFL.rotation.y = -0.95;
  pawikan.add(flipperFL);

  const flipperFR = new THREE.Mesh(frontFlipperGeo, turtleSkinMat);
  flipperFR.scale.z = -1;
  flipperFR.position.set(0.18, 0.0, -0.19);
  flipperFR.rotation.y = 0.95;
  pawikan.add(flipperFR);

  // Swept rounded rear paddle flippers
  const rearFlipperShape = new THREE.Shape();
  rearFlipperShape.moveTo(0, 0);
  rearFlipperShape.quadraticCurveTo(-0.08, 0.045, -0.14, 0.015);
  rearFlipperShape.quadraticCurveTo(-0.09, -0.045, 0, -0.025);
  rearFlipperShape.closePath();
  const rearFlipperGeo = new THREE.ExtrudeGeometry(rearFlipperShape, {
    depth: 0.014,
    bevelEnabled: true,
    bevelThickness: 0.005,
    bevelSize: 0.005,
    bevelSegments: 2,
  });
  rearFlipperGeo.rotateX(Math.PI * 0.5);

  const flipperBL = new THREE.Mesh(rearFlipperGeo, turtleSkinMat);
  flipperBL.position.set(-0.24, -0.02, 0.11);
  flipperBL.rotation.y = -0.35;
  pawikan.add(flipperBL);

  const flipperBR = new THREE.Mesh(rearFlipperGeo, turtleSkinMat);
  flipperBR.scale.z = -1;
  flipperBR.position.set(-0.24, -0.02, -0.11);
  flipperBR.rotation.y = 0.35;
  pawikan.add(flipperBR);

  pawikan.position.set(0, 1.7, 0);
  scene.add(pawikan);

  return {
    seabedMat,
    causticTexture,
    seagrassList,
    bubbles,
    fishList,
    pawikan,
    flipperFL,
    flipperFR,
  };
}

/**
 * Builds five sculpted coastal Sea Terns (Tagak) with cambered gull wings.
 */
export function buildCoastalBirds(scene: THREE.Scene): BirdData[] {
  const birds: BirdData[] = [];
  const birdMat = new THREE.MeshStandardMaterial({ color: "#f8fafc", roughness: 0.45, side: THREE.DoubleSide });
  const wingTipMat = new THREE.MeshStandardMaterial({ color: "#334155", roughness: 0.5, side: THREE.DoubleSide });
  const beakMat = new THREE.MeshStandardMaterial({ color: "#f59e0b", roughness: 0.38 });

  const bodyProfile: THREE.Vector2[] = [
    new THREE.Vector2(0.001, -0.14),
    new THREE.Vector2(0.022, -0.06),
    new THREE.Vector2(0.036, 0.01),
    new THREE.Vector2(0.026, 0.07),
    new THREE.Vector2(0.014, 0.11),
    new THREE.Vector2(0.001, 0.13),
  ];
  const birdBodyGeo = new THREE.LatheGeometry(bodyProfile, 10);
  birdBodyGeo.rotateX(Math.PI * 0.5);

  // Sculpted curved gull wing shape
  const wingShape = new THREE.Shape();
  wingShape.moveTo(0, 0.02);
  wingShape.quadraticCurveTo(0.11, 0.045, 0.24, -0.04);
  wingShape.quadraticCurveTo(0.15, -0.085, 0, -0.1);
  wingShape.closePath();
  const wingGeo = new THREE.ShapeGeometry(wingShape, 8);
  wingGeo.rotateX(-Math.PI * 0.5);

  const tailFanGeo = new THREE.BufferGeometry();
  tailFanGeo.setAttribute(
    "position",
    new THREE.BufferAttribute(new Float32Array([0, 0, -0.1, 0.045, 0.01, -0.2, -0.045, 0.01, -0.2]), 3)
  );
  tailFanGeo.computeVertexNormals();

  for (let b = 0; b < 5; b++) {
    const bGroup = new THREE.Group();

    const body = new THREE.Mesh(birdBodyGeo, birdMat);
    bGroup.add(body);

    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.011, 0.07, 5), beakMat);
    beak.rotation.x = Math.PI * 0.5;
    beak.position.set(0, 0.005, 0.155);
    bGroup.add(beak);

    const tailFan = new THREE.Mesh(tailFanGeo, wingTipMat);
    bGroup.add(tailFan);

    const wL = new THREE.Group();
    wL.position.set(0.02, 0.01, 0.01);
    const wLMesh = new THREE.Mesh(wingGeo, birdMat);
    wL.add(wLMesh);
    bGroup.add(wL);

    const wR = new THREE.Group();
    wR.position.set(-0.02, 0.01, 0.01);
    const wRMesh = new THREE.Mesh(wingGeo, birdMat);
    wRMesh.scale.x = -1;
    wR.add(wRMesh);
    bGroup.add(wR);

    scene.add(bGroup);

    birds.push({
      group: bGroup,
      wingLeft: wL,
      wingRight: wR,
      orbitRadius: 3.6 + (b % 3) * 0.9,
      speed: 0.78 + (b % 2) * 0.35,
      angle: (b / 5) * Math.PI * 2,
      baseY: 4.8 + b * 0.35,
      flapSpeed: 9.8 + b * 1.8,
      bankFactor: 0.15 + (b % 2) * 0.08,
    });
  }

  return birds;
}
