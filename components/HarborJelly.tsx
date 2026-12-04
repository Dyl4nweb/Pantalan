"use client";

import React, { useEffect, useRef, useState, useCallback } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { CameraPreset, CruisingBangka, JellyUniforms } from "@/lib/pantalan/types";
import { createSmoothRoundedBoxGeometry } from "@/lib/pantalan/geometryHelpers";
import {
  createFerryTexture,
  createFoamWakeTexture,
  createNarraWoodTexture,
  createParawSailTexture,
  createPlaqueTexture,
} from "@/lib/pantalan/textures";
import {
  buildCoastalBirds,
  buildMarineEcosystem,
  createAtmosphericSkyDome,
} from "@/lib/pantalan/skyAndWater";
import {
  buildBangka,
  buildRoRoFerry,
  buildSailingParaw,
  createFoamWakeGroup,
} from "@/lib/pantalan/vessels";
import {
  buildKarstAndParola,
  buildPantalanPierAndJeepney,
  buildSandbarAndPalms,
  buildStiltHut,
} from "@/lib/pantalan/harborStructures";

// --- CPU DISPLACEMENT SAMPLER (MIRRORS EXACT GLSL VERTEX MATH) ---

function sampleJellyDisplacement(
  x: number,
  y: number,
  z: number,
  time: number,
  wobbleX: number,
  wobbleZ: number,
  pokePos: THREE.Vector3,
  pokeAmp: number,
  pokeTime: number
): { dx: number; dy: number; dz: number } {
  const h = Math.max(0, Math.min(1, y / 3.4));
  const w = h * h;
  const dx = wobbleX * w;
  const dz = wobbleZ * w;

  const swellFactor = Math.max(0, Math.min(1, (y - 1.5) / 1.9));

  const w1 = Math.sin((x * 0.7 + z * 0.7) * 1.3 - time * 2.0) * 0.042;
  const w2 = Math.sin((x * -0.5 + z * 0.86) * 2.4 - time * 2.9) * 0.018;
  const w3 = Math.sin((x * 0.9 - z * 0.4) * 4.2 - time * 4.4) * 0.009;
  const totalSwell = (w1 + w2 + w3) * swellFactor;

  let ripple = 0;
  if (pokeAmp > 0.001 && pokeTime < 3.2) {
    const dist = Math.hypot(x - pokePos.x, z - pokePos.z);
    ripple =
      pokeAmp *
      Math.sin(dist * 9.5 - pokeTime * 14.5) *
      Math.exp(-dist * 1.15) *
      Math.exp(-pokeTime * 2.1) *
      w;
  }

  const dy = totalSwell + ripple;
  return { dx, dy, dz };
}

// --- COMPONENT ENTRYPOINT ---

export default function HarborJelly() {
  const containerRef = useRef<HTMLDivElement | null>(null);

  // UI state
  const [isSunset, setIsSunset] = useState<boolean>(false);
  const [activePreset, setActivePreset] = useState<CameraPreset>("overview");
  const [visitorStats, setVisitorStats] = useState<{ unique: number; total: number } | null>(null);
  const [isHudVisible, setIsHudVisible] = useState<boolean>(true);
  const [isInfoOpen, setIsInfoOpen] = useState<boolean>(false);

  // High-performance direct DOM telemetry refs (eliminates 60fps React VDOM re-rendering)
  const fpsTextRef = useRef<HTMLSpanElement | null>(null);
  const energyTextRef = useRef<HTMLSpanElement | null>(null);

  // Interaction refs
  const pokeTriggerRef = useRef<(() => void) | null>(null);
  const toggleSunsetRef = useRef<(() => void) | null>(null);
  const setPresetRef = useRef<((preset: CameraPreset) => void) | null>(null);

  // Zero-database unique visitor monitoring
  useEffect(() => {
    try {
      const storageKey = "pantalan_visited_device";
      const hasVisited = typeof window !== "undefined" && !!window.localStorage.getItem(storageKey);
      const isUnique = !hasVisited;

      fetch(`/api/visitors?unique=${isUnique ? "1" : "0"}`)
        .then((res) => (res.ok ? res.json() : null))
        .then((data: { uniqueVisitors?: number; totalViews?: number } | null) => {
          if (data && typeof data.uniqueVisitors === "number" && typeof data.totalViews === "number") {
            setVisitorStats({
              unique: data.uniqueVisitors,
              total: data.totalViews,
            });
            if (isUnique && typeof window !== "undefined") {
              window.localStorage.setItem(storageKey, "1");
            }
          }
        })
        .catch(() => {
          // Graceful fallback for offline dev mode
        });
    } catch {
      // Ignore private browsing storage restrictions
    }
  }, []);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // --- SCENE & RENDERER SETUP ---
    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#081224");

    const camera = new THREE.PerspectiveCamera(
      42,
      container.clientWidth / container.clientHeight,
      0.1,
      65
    );
    camera.position.set(11.8, 9.4, 12.0);

    const updateResponsiveCamera = (w: number, h: number) => {
      const aspect = w / h;
      camera.aspect = aspect;
      if (aspect < 0.65) {
        camera.fov = 58;
      } else if (aspect < 0.9) {
        camera.fov = 52;
      } else if (aspect < 1.2) {
        camera.fov = 46;
      } else {
        camera.fov = 42;
      }
      camera.updateProjectionMatrix();
    };

    const getOptimalPixelRatio = (w: number) => {
      const isMobile = w < 768;
      return isMobile
        ? Math.min(window.devicePixelRatio || 1, 1.35)
        : Math.min(window.devicePixelRatio || 1, 2.0);
    };

    updateResponsiveCamera(container.clientWidth, container.clientHeight);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: "high-performance",
      alpha: false,
    });
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(getOptimalPixelRatio(container.clientWidth));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    // OrbitControls
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.055;
    controls.target.set(0, 1.8, 0);
    controls.maxPolarAngle = Math.PI * 0.49;
    controls.minDistance = 4.2;
    controls.maxDistance = 32.0;

    // Camera preset transitions
    const targetCamPos = new THREE.Vector3().copy(camera.position);
    const targetLookAt = new THREE.Vector3().copy(controls.target);

    setPresetRef.current = (preset: CameraPreset) => {
      setActivePreset(preset);
      if (preset === "overview") {
        targetCamPos.set(11.8, 9.4, 12.0);
        targetLookAt.set(0, 1.8, 0);
      } else if (preset === "pier") {
        targetCamPos.set(-4.5, 5.4, 3.8);
        targetLookAt.set(-2.8, 3.6, 0.2);
      } else if (preset === "reef") {
        targetCamPos.set(2.6, 2.0, 3.6);
        targetLookAt.set(0.6, 0.8, 0.4);
      } else if (preset === "parola") {
        targetCamPos.set(5.8, 6.8, -0.6);
        targetLookAt.set(3.1, 4.8, -1.6);
      } else if (preset === "sandbar") {
        targetCamPos.set(5.2, 4.8, 2.8);
        targetLookAt.set(3.2, 3.5, 0.6);
      }
    };

    // PMREM Environment
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    pmremGenerator.compileEquirectangularShader();
    const roomEnv = new RoomEnvironment();
    scene.environment = pmremGenerator.fromScene(roomEnv).texture;

    // --- CUSTOM GLSL ATMOSPHERIC SKY DOME ---
    const { skyDome, skyUniforms } = createAtmosphericSkyDome();
    scene.add(skyDome);

    // --- PROCEDURAL LIGHTING RIG ---
    const ambientLight = new THREE.AmbientLight("#cffafe", 0.68);
    scene.add(ambientLight);

    const sunLight = new THREE.DirectionalLight("#fffbeb", 2.6);
    sunLight.position.set(10.5, 14.5, 8.5);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.width = 1024;
    sunLight.shadow.mapSize.height = 1024;
    sunLight.shadow.camera.near = 0.5;
    sunLight.shadow.camera.far = 38;
    sunLight.shadow.camera.left = -9.0;
    sunLight.shadow.camera.right = 9.0;
    sunLight.shadow.camera.top = 7.5;
    sunLight.shadow.camera.bottom = -7.5;
    sunLight.shadow.bias = -0.00035;
    scene.add(sunLight);

    const bounceLight = new THREE.DirectionalLight("#38bdf8", 0.78);
    bounceLight.position.set(-8, 5, -8);
    scene.add(bounceLight);

    const kuboLight = new THREE.PointLight("#f59e0b", 0.45, 6.0);
    kuboLight.position.set(-2.8, 4.0, 0.2);
    scene.add(kuboLight);

    const ferryLight = new THREE.PointLight("#fbbf24", 0.4, 6.5);
    ferryLight.position.set(-0.95, 4.6, -0.3);
    scene.add(ferryLight);

    const stiltHutLight = new THREE.PointLight("#fbbf24", 0.45, 6.0);
    stiltHutLight.position.set(2.5, 4.0, 1.4);
    scene.add(stiltHutLight);

    const parolaBeacon = new THREE.PointLight("#ffedd5", 1.5, 12.0);
    parolaBeacon.position.set(3.04, 5.96, -1.64);
    scene.add(parolaBeacon);

    // --- CHAMFERED MUSEUM DISPLAY PLINTH & BRASS TRIM (10.2 x 7.0) ---
    const woodTexture = createNarraWoodTexture();
    const plinthMat = new THREE.MeshStandardMaterial({
      map: woodTexture,
      roughness: 0.52,
      metalness: 0.12,
      color: "#4a2111",
    });

    const plinthGeo = createSmoothRoundedBoxGeometry(10.2, 0.42, 7.0, 0.06, 8, false);
    const plinthMesh = new THREE.Mesh(plinthGeo, plinthMat);
    plinthMesh.position.set(0, -0.21, 0);
    plinthMesh.receiveShadow = true;
    scene.add(plinthMesh);

    const brassMat = new THREE.MeshStandardMaterial({
      color: "#d4af37",
      metalness: 0.92,
      roughness: 0.2,
    });
    const brassTrimGeo = createSmoothRoundedBoxGeometry(9.96, 0.06, 6.76, 0.025, 6, false);
    const brassTrim = new THREE.Mesh(brassTrimGeo, brassMat);
    brassTrim.position.set(0, 0.01, 0);
    brassTrim.receiveShadow = true;
    scene.add(brassTrim);

    const bracketGeo = createSmoothRoundedBoxGeometry(0.32, 0.44, 0.32, 0.03, 4, false);
    const bracketOffsets = [
      [-4.92, -0.19, -3.32],
      [4.92, -0.19, -3.32],
      [-4.92, -0.19, 3.32],
      [4.92, -0.19, 3.32],
    ];
    bracketOffsets.forEach(([bx, by, bz]) => {
      const bracket = new THREE.Mesh(bracketGeo, brassMat);
      bracket.position.set(bx, by, bz);
      scene.add(bracket);
    });

    // Satin Brass Commemorative Plaque (Front Face of Narra Plinth)
    const plaqueTexture = createPlaqueTexture();
    const plaqueMat = new THREE.MeshStandardMaterial({
      map: plaqueTexture,
      metalness: 0.85,
      roughness: 0.25,
    });
    const plaqueMesh = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.28), plaqueMat);
    plaqueMesh.position.set(0, -0.2, 3.515);
    scene.add(plaqueMesh);

    // --- TRANSLUCENT TROPICAL SEA JELLY BLOCK (PANORAMIC WIDE FORMAT 9.6 x 3.4 x 6.4) ---
    const isMobileClient = container.clientWidth < 768;
    const jellySubdivs = isMobileClient ? 36 : 42;
    const jellyGeo = createSmoothRoundedBoxGeometry(9.6, 3.4, 6.4, 0.25, jellySubdivs);

    const jellyUniforms: JellyUniforms = {
      uTime: { value: 0 },
      uWobbleX: { value: 0 },
      uWobbleZ: { value: 0 },
      uPokePos: { value: new THREE.Vector3(0, 3.4, 0) },
      uPokeAmp: { value: 0 },
      uPokeTime: { value: 99 },
    };

    const jellyMat = new THREE.MeshPhysicalMaterial({
      transmission: 0.96,
      ior: 1.37,
      thickness: 4.2,
      roughness: 0.06,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
      attenuationColor: new THREE.Color("#06b6d4"),
      attenuationDistance: 3.8,
      transparent: true,
      reflectivity: 0.88,
    });

    // GLSL WebGL2 Safety: strictly uses tanX, tanY, tanZ
    jellyMat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = jellyUniforms.uTime;
      shader.uniforms.uWobbleX = jellyUniforms.uWobbleX;
      shader.uniforms.uWobbleZ = jellyUniforms.uWobbleZ;
      shader.uniforms.uPokePos = jellyUniforms.uPokePos;
      shader.uniforms.uPokeAmp = jellyUniforms.uPokeAmp;
      shader.uniforms.uPokeTime = jellyUniforms.uPokeTime;

      shader.vertexShader = `
        uniform float uTime;
        uniform float uWobbleX;
        uniform float uWobbleZ;
        uniform vec3  uPokePos;
        uniform float uPokeAmp;
        uniform float uPokeTime;

        vec3 calcJellyDisp(vec3 p) {
          float h = clamp(p.y / 3.4, 0.0, 1.0);
          float w = h * h;
          float dx = uWobbleX * w;
          float dz = uWobbleZ * w;

          float swellFactor = smoothstep(1.5, 3.4, p.y);
          
          float w1 = sin((p.x * 0.7 + p.z * 0.7) * 1.3 - uTime * 2.0) * 0.042;
          float w2 = sin((p.x * -0.5 + p.z * 0.86) * 2.4 - uTime * 2.9) * 0.018;
          float w3 = sin((p.x * 0.9 - p.z * 0.4) * 4.2 - uTime * 4.4) * 0.009;
          float swell = (w1 + w2 + w3) * swellFactor;

          float dist = length(p.xz - uPokePos.xz);
          float ripple = 0.0;
          if (uPokeAmp > 0.001 && uPokeTime < 3.2) {
            ripple = uPokeAmp * sin(dist * 9.5 - uPokeTime * 14.5) * exp(-dist * 1.15) * exp(-uPokeTime * 2.1) * w;
          }
          return vec3(dx, swell + ripple, dz);
        }
        ${shader.vertexShader}
      `;

      shader.vertexShader = shader.vertexShader.replace(
        "#include <beginnormal_vertex>",
        `
        #include <beginnormal_vertex>

        vec3 p0 = position;
        vec3 d0 = calcJellyDisp(p0);
        vec3 dispPos = p0 + d0;

        vec3 vT = normalize(abs(normal.y) > 0.92 ? cross(normal, vec3(1.0, 0.0, 0.0)) : cross(normal, vec3(0.0, 1.0, 0.0)));
        vec3 vB = cross(normal, vT);

        float eps = 0.02;
        vec3 pT1 = (p0 + vT * eps) + calcJellyDisp(p0 + vT * eps);
        vec3 pT2 = (p0 + vB * eps) + calcJellyDisp(p0 + vB * eps);

        vec3 tanX = (pT1 - dispPos) / eps;
        vec3 tanY = (pT2 - dispPos) / eps;
        vec3 deformedNormal = normalize(cross(tanX, tanY));
        objectNormal = deformedNormal;
        `
      );

      shader.vertexShader = shader.vertexShader.replace(
        "#include <begin_vertex>",
        `
        #include <begin_vertex>
        transformed += calcJellyDisp(position);
        `
      );
    };

    const jellyMesh = new THREE.Mesh(jellyGeo, jellyMat);
    jellyMesh.castShadow = true;
    jellyMesh.receiveShadow = true;
    scene.add(jellyMesh);

    // --- ASSEMBLE SCULPTED PHILIPPINE PANTALAN SCENE ---

    // 1-6. Marine Ecosystem (Voronoi Seabed, Reef, Taklobo, Seagrass, Bubbles, Fish, Pawikan)
    const {
      seabedMat,
      causticTexture,
      seagrassList,
      bubbles,
      fishList,
      pawikan,
      flipperFL,
      flipperFR,
    } = buildMarineEcosystem(scene);

    // 7-8. Pantalan Pier, Hydraulic Crane, Kubo, Banderitas & Sarao Jeepney
    const {
      pierGroup,
      ropeMat,
      palmBarkMat,
      palmFrondMat,
      palmCoconutMat,
      allPalmFronds,
    } = buildPantalanPierAndJeepney(scene);

    // 9. Flagship Philippine Ro-Ro Ferry (M/V PANTALAN EXPRESS)
    const ferryTexture = createFerryTexture();
    const { group: roroGroup, radarScanner: ferryRadarScanner } = buildRoRoFerry(
      ferryTexture,
      ropeMat
    );
    scene.add(roroGroup);

    // 10. Two Traditional Motorized Bangkas + Feathered V-Foam Wake
    const foamWakeTexture = createFoamWakeTexture();
    const mooredBangkaData = buildBangka("#ffffff", "#0284c7");
    const mooredBangka = mooredBangkaData.group;
    mooredBangka.position.set(-1.25, 3.42, 1.7);
    mooredBangka.rotation.y = 0.25;
    scene.add(mooredBangka);

    const cruisingBangkaData = buildBangka("#06b6d4", "#f43f5e");
    const cruisingBangka = cruisingBangkaData.group;
    scene.add(cruisingBangka);

    const wakeGroup = createFoamWakeGroup(foamWakeTexture);
    scene.add(wakeGroup);

    const cruisingData: CruisingBangka = {
      group: cruisingBangka,
      wakeGroup,
      t: 0,
      speed: 0.35,
      propeller: cruisingBangkaData.propeller,
    };

    // 11. El Nido / Coron Limestone Karst Islet, Sea Arch & Spanish Parola
    const { lightBeam, beamMat } = buildKarstAndParola(scene);

    // 12. Offshore Stilt Fisherman's Hut (Bahay Kubo sa Laot)
    const stiltHutGroup = buildStiltHut(scene);

    // 13. White Sand Sandbar Islet & Leaning Coconut Palms
    const sandbarGroup = buildSandbarAndPalms(
      scene,
      seabedMat,
      palmBarkMat,
      palmFrondMat,
      palmCoconutMat,
      allPalmFronds
    );

    // 14. Traditional Sailing Paraw with Cambered Layag Sail
    const parawSailTexture = createParawSailTexture();
    const { group: parawGroup, sailMesh: parawSail } = buildSailingParaw(parawSailTexture);
    scene.add(parawGroup);

    // 15. Five Sculpted Coastal Sea Terns (Tagak)
    const birds = buildCoastalBirds(scene);

    // --- SPRING-DAMPER JELLY PHYSICS STATE ---
    let wobbleX = 0;
    let wobbleZ = 0;
    let velX = 0;
    let velZ = 0;
    const stiffness = 65.0;
    const damping = 6.8;

    let pokeAmp = 0;
    let pokeTime = 99;
    const pokePos = new THREE.Vector3(0, 3.4, 0);

    const applyImpulse = (ix: number, iz: number, hitX = 0, hitZ = 0) => {
      velX += ix;
      velZ += iz;
      pokeAmp = Math.min(0.35, Math.hypot(ix, iz) * 0.085 + 0.18);
      pokeTime = 0;
      pokePos.set(hitX, 3.4, hitZ);
    };

    pokeTriggerRef.current = () => {
      applyImpulse(
        (Math.random() - 0.5) * 5.0,
        (Math.random() - 0.5) * 5.0,
        (Math.random() - 0.5) * 2.5,
        (Math.random() - 0.5) * 2.5
      );
    };

    // --- LIGHTING TRANSITION (NOON TO MANILA BAY SUNSET) ---
    let sunsetBlend = 0;
    let targetSunset = 0;
    toggleSunsetRef.current = () => {
      targetSunset = targetSunset === 0 ? 1 : 0;
      setIsSunset(targetSunset === 1);
    };

    const colNoonSky = new THREE.Color("#081224");
    const colSunsetSky = new THREE.Color("#1f0724");

    const colNoonSun = new THREE.Color("#fffbeb");
    const colSunsetSun = new THREE.Color("#fb923c");

    const colNoonJelly = new THREE.Color("#06b6d4");
    const colSunsetJelly = new THREE.Color("#044343");

    // --- RAYCASTING FOR INTERACTIVE POKES ---
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let pointerDownPos = { x: 0, y: 0 };

    const onPointerDown = (e: MouseEvent | PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };

    const onPointerUp = (e: MouseEvent | PointerEvent) => {
      const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      if (dist > 12) return;

      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObject(jellyMesh, false);
      if (hits.length > 0) {
        const hit = hits[0];
        const pushX = (hit.point.x / 4.8) * 4.0;
        const pushZ = (hit.point.z / 3.2) * 4.0;
        applyImpulse(pushX, pushZ, hit.point.x, hit.point.z);
      }
    };

    const domEl = renderer.domElement;
    domEl.addEventListener("pointerdown", onPointerDown);
    domEl.addEventListener("pointerup", onPointerUp);

    // --- RESIZE OBSERVER ---
    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const width = entry.contentRect.width;
        const height = entry.contentRect.height;
        if (width === 0 || height === 0) return;
        updateResponsiveCamera(width, height);
        renderer.setPixelRatio(getOptimalPixelRatio(width));
        renderer.setSize(width, height);
      }
    });
    resizeObserver.observe(container);

    // Page visibility handler (pauses loop when tab is backgrounded)
    let isPageVisible = true;
    const onVisibilityChange = () => {
      isPageVisible = !document.hidden;
      if (isPageVisible) {
        lastTime = performance.now();
      }
    };
    document.addEventListener("visibilitychange", onVisibilityChange);

    // --- ANIMATION LOOP ---
    let lastTime = performance.now();
    let frameCount = 0;
    let fpsTimer = 0;
    let animationFrameId = 0;

    const animate = (now: number) => {
      animationFrameId = requestAnimationFrame(animate);
      if (!isPageVisible) return;

      const dt = Math.min((now - lastTime) * 0.001, 0.05);
      lastTime = now;

      frameCount++;
      fpsTimer += dt;
      if (fpsTimer >= 0.5) {
        if (fpsTextRef.current) {
          fpsTextRef.current.textContent = String(Math.round(frameCount / fpsTimer));
        }
        frameCount = 0;
        fpsTimer = 0;
      }

      // Physics solver for wobble
      const fx = -stiffness * wobbleX - damping * velX;
      const fz = -stiffness * wobbleZ - damping * velZ;
      velX += fx * dt;
      velZ += fz * dt;
      wobbleX += velX * dt;
      wobbleZ += velZ * dt;

      if (pokeTime < 3.2) {
        pokeTime += dt;
      }

      // Jelly energy readout (direct DOM update without React VDOM thrashing)
      const energy = Math.hypot(wobbleX, wobbleZ) + (pokeTime < 3.2 ? pokeAmp * (1 - pokeTime / 3.2) : 0);
      if (energyTextRef.current) {
        energyTextRef.current.textContent = (energy * 10).toFixed(1);
      }

      const timeSec = now * 0.001;

      // Update jelly uniforms
      jellyUniforms.uTime.value = timeSec;
      jellyUniforms.uWobbleX.value = wobbleX;
      jellyUniforms.uWobbleZ.value = wobbleZ;
      jellyUniforms.uPokePos.value.copy(pokePos);
      jellyUniforms.uPokeAmp.value = pokeAmp;
      jellyUniforms.uPokeTime.value = pokeTime;

      // Smooth camera preset lerp
      camera.position.lerp(targetCamPos, 0.05);
      controls.target.lerp(targetLookAt, 0.05);

      // Sunset & Atmospheric Sky Shader Transition
      sunsetBlend += (targetSunset - sunsetBlend) * 0.04;
      if (scene.background instanceof THREE.Color) {
        scene.background.lerpColors(colNoonSky, colSunsetSky, sunsetBlend);
      }

      sunLight.color.lerpColors(colNoonSun, colSunsetSun, sunsetBlend);
      sunLight.intensity = THREE.MathUtils.lerp(2.6, 1.45, sunsetBlend);
      sunLight.position.y = THREE.MathUtils.lerp(11.5, 3.6, sunsetBlend);
      sunLight.position.x = THREE.MathUtils.lerp(7.5, 10.5, sunsetBlend);

      skyUniforms.uTime.value = timeSec;
      skyUniforms.uSunsetBlend.value = sunsetBlend;
      skyUniforms.uSunDir.value.copy(sunLight.position).normalize();

      jellyMat.attenuationColor.lerpColors(colNoonJelly, colSunsetJelly, sunsetBlend);

      // Gentle Voronoi caustic shimmer across seabed
      causticTexture.offset.set(timeSec * 0.014, timeSec * 0.009);

      // Evening point light intensities
      kuboLight.intensity = THREE.MathUtils.lerp(0.3, 1.6, sunsetBlend);
      ferryLight.intensity = THREE.MathUtils.lerp(0.2, 1.8, sunsetBlend);
      parolaBeacon.intensity = THREE.MathUtils.lerp(0.8, 3.4, sunsetBlend);
      beamMat.opacity = THREE.MathUtils.lerp(0.24, 0.76, sunsetBlend);

      // Rotate Parola volumetric light beam
      lightBeam.rotation.z += dt * 1.4;

      // Animate swaying seagrass
      seagrassList.forEach((sg) => {
        sg.mesh.rotation.z = sg.baseRotationZ + Math.sin(timeSec * sg.freq + sg.phase) * sg.swayAmp;
      });

      // Animate rising bubbles
      bubbles.forEach((b) => {
        b.mesh.position.y += b.speed * dt;
        b.mesh.position.x += Math.sin(timeSec * b.wobbleSpeed + b.wobbleOffset) * 0.003;
        if (b.mesh.position.y > b.maxY) {
          b.mesh.position.y = b.resetY;
        }
      });

      // Animate tropical reef fish schooling
      fishList.forEach((f) => {
        f.angle += f.speed * dt;
        const fx = Math.cos(f.angle) * f.orbitRadius;
        const fz = Math.sin(f.angle) * f.orbitRadius;
        const fDisp = sampleJellyDisplacement(
          fx,
          f.baseY,
          fz,
          timeSec,
          wobbleX,
          wobbleZ,
          pokePos,
          pokeAmp,
          pokeTime
        );
        f.group.position.set(
          fx + fDisp.dx,
          f.baseY + Math.sin(timeSec * 2.0 + f.phase) * f.verticalAmp + fDisp.dy,
          fz + fDisp.dz
        );
        f.group.rotation.y = -f.angle + Math.PI * 0.5;
        f.tail.rotation.y = Math.sin(timeSec * f.swimFreq) * 0.38;
        f.finL.rotation.y = 0.5 + Math.sin(timeSec * f.swimFreq * 0.5) * 0.2;
        f.finR.rotation.y = -0.5 - Math.sin(timeSec * f.swimFreq * 0.5) * 0.2;
      });

      // Animate Sea Turtle (Pawikan) gracefully gliding across central lagoon
      const turtleAngle = timeSec * 0.22;
      const tX = 0.7 + Math.cos(turtleAngle) * 2.1;
      const tZ = 0.2 + Math.sin(turtleAngle) * 1.6;
      const tDisp = sampleJellyDisplacement(
        tX,
        1.6,
        tZ,
        timeSec,
        wobbleX,
        wobbleZ,
        pokePos,
        pokeAmp,
        pokeTime
      );
      pawikan.position.set(
        tX + tDisp.dx,
        1.6 + Math.sin(timeSec * 0.5) * 0.22 + tDisp.dy,
        tZ + tDisp.dz
      );
      pawikan.rotation.y = -turtleAngle + Math.PI * 0.5;
      flipperFL.rotation.z = Math.sin(timeSec * 1.8) * 0.32;
      flipperFR.rotation.z = -Math.sin(timeSec * 1.8) * 0.32;

      // Animate Pantalan Pier Boardwalk subtle physical wobble sync
      const pierDisp = sampleJellyDisplacement(
        -2.8,
        3.48,
        0.2,
        timeSec,
        wobbleX,
        wobbleZ,
        pokePos,
        pokeAmp,
        pokeTime
      );
      pierGroup.position.set(-2.8 + pierDisp.dx * 0.85, 3.48 + pierDisp.dy * 0.85, 0.2 + pierDisp.dz * 0.85);
      pierGroup.rotation.z = wobbleX * 0.035;
      pierGroup.rotation.x = wobbleZ * 0.035;

      // Animate Cruising Bangka with spinning 3-blade propeller & feathered V-wake
      cruisingData.t += dt * cruisingData.speed;
      const bX = Math.cos(cruisingData.t) * 2.1 + 0.5;
      const bZ = Math.sin(cruisingData.t) * 1.5 + 0.1;
      const bDisp = sampleJellyDisplacement(
        bX,
        3.4,
        bZ,
        timeSec,
        wobbleX,
        wobbleZ,
        pokePos,
        pokeAmp,
        pokeTime
      );
      cruisingData.group.position.set(bX + bDisp.dx, 3.42 + bDisp.dy, bZ + bDisp.dz);
      cruisingData.group.rotation.y = -cruisingData.t + Math.PI * 0.5;
      cruisingData.group.rotation.z = Math.sin(timeSec * 3.2) * 0.045 + wobbleX * 0.06;
      cruisingData.propeller.rotation.z += dt * 32.0;

      cruisingData.wakeGroup.position.set(bX + bDisp.dx, 3.41 + bDisp.dy, bZ + bDisp.dz);
      cruisingData.wakeGroup.rotation.y = -cruisingData.t + Math.PI * 0.5;

      // Animate Moored Ro-Ro Ferry
      const roroDisp = sampleJellyDisplacement(
        -0.95,
        3.4,
        -0.3,
        timeSec,
        wobbleX,
        wobbleZ,
        pokePos,
        pokeAmp,
        pokeTime
      );
      roroGroup.position.set(-0.95 + roroDisp.dx, 3.42 + roroDisp.dy, -0.3 + roroDisp.dz);
      roroGroup.rotation.z = Math.sin(timeSec * 1.4) * 0.015 + wobbleX * 0.035;
      roroGroup.rotation.x = Math.cos(timeSec * 1.2) * 0.015 + wobbleZ * 0.035;

      ferryRadarScanner.rotation.y += dt * 3.2;

      // Animate Moored Bangka by Pier Pilings
      const mooredDisp = sampleJellyDisplacement(
        -1.25,
        3.4,
        1.7,
        timeSec,
        wobbleX,
        wobbleZ,
        pokePos,
        pokeAmp,
        pokeTime
      );
      mooredBangka.position.set(-1.25 + mooredDisp.dx, 3.42 + mooredDisp.dy, 1.7 + mooredDisp.dz);
      mooredBangka.rotation.z = Math.sin(timeSec * 2.2) * 0.035 + wobbleX * 0.04;

      // Animate Stilt Fisherman's Hut
      const stiltDisp = sampleJellyDisplacement(
        2.4,
        3.42,
        1.4,
        timeSec,
        wobbleX,
        wobbleZ,
        pokePos,
        pokeAmp,
        pokeTime
      );
      stiltHutGroup.position.set(2.4 + stiltDisp.dx * 0.85, 3.42 + stiltDisp.dy * 0.85, 1.4 + stiltDisp.dz * 0.85);
      stiltHutGroup.rotation.z = wobbleX * 0.025;
      stiltHutGroup.rotation.x = wobbleZ * 0.025;

      // Animate Sandbar Islet & Palms
      const sandbarDisp = sampleJellyDisplacement(
        3.5,
        3.4,
        0.55,
        timeSec,
        wobbleX,
        wobbleZ,
        pokePos,
        pokeAmp,
        pokeTime
      );
      sandbarGroup.position.set(3.5 + sandbarDisp.dx * 0.9, 3.4 + sandbarDisp.dy * 0.9, 0.55 + sandbarDisp.dz * 0.9);
      sandbarGroup.rotation.z = wobbleX * 0.02;
      sandbarGroup.rotation.x = wobbleZ * 0.02;

      // Animate Sailing Paraw
      const parawDisp = sampleJellyDisplacement(
        3.6,
        3.42,
        -0.45,
        timeSec,
        wobbleX,
        wobbleZ,
        pokePos,
        pokeAmp,
        pokeTime
      );
      parawGroup.position.set(3.6 + parawDisp.dx, 3.42 + parawDisp.dy, -0.45 + parawDisp.dz);
      parawGroup.rotation.z = Math.sin(timeSec * 2.0) * 0.035 + wobbleX * 0.04;
      parawGroup.rotation.x = Math.cos(timeSec * 1.6) * 0.025 + wobbleZ * 0.04;
      parawSail.rotation.y = Math.sin(timeSec * 2.8) * 0.05;

      // Animate Coconut Palm Fronds
      allPalmFronds.forEach((frond, idx) => {
        frond.rotation.z = Math.sin(timeSec * 2.2 + idx * 0.45) * 0.032;
        frond.rotation.x = Math.cos(timeSec * 1.8 + idx * 0.35) * 0.024;
      });

      // Animate Coastal Birds (Tagak)
      birds.forEach((b) => {
        b.angle += b.speed * dt * 0.4;
        const bx = Math.cos(b.angle) * b.orbitRadius;
        const bz = Math.sin(b.angle) * b.orbitRadius;
        b.group.position.set(bx, b.baseY + Math.sin(b.angle * 2.0) * 0.28, bz);
        b.group.rotation.y = -b.angle + Math.PI * 0.5;
        b.group.rotation.z = -b.bankFactor;

        const flap = Math.sin(timeSec * b.flapSpeed) * 0.44;
        b.wingLeft.rotation.z = flap;
        b.wingRight.rotation.z = -flap;
      });

      controls.update();
      renderer.render(scene, camera);
    };

    animationFrameId = requestAnimationFrame(animate);

    // --- CLEANUP & FULL MEMORY/WEBGL DISPOSAL ---
    return () => {
      cancelAnimationFrame(animationFrameId);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      resizeObserver.disconnect();
      domEl.removeEventListener("pointerdown", onPointerDown);
      domEl.removeEventListener("pointerup", onPointerUp);

      const disposedTextures = new Set<THREE.Texture>();
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry?.dispose();
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          mats.forEach((m) => {
            if (!m) return;
            if ("map" in m && m.map instanceof THREE.Texture && !disposedTextures.has(m.map)) {
              disposedTextures.add(m.map);
              m.map.dispose();
            }
            m.dispose();
          });
        }
      });

      pmremGenerator.dispose();
      controls.dispose();
      renderer.dispose();
      renderer.forceContextLoss();

      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  const handlePoke = useCallback(() => {
    if (pokeTriggerRef.current) {
      pokeTriggerRef.current();
    }
  }, []);

  const handleToggleLighting = useCallback(() => {
    if (toggleSunsetRef.current) {
      toggleSunsetRef.current();
    }
  }, []);

  const handlePresetSelect = useCallback((preset: CameraPreset) => {
    if (setPresetRef.current) {
      setPresetRef.current(preset);
    }
  }, []);

  return (
    <div className="relative w-full h-screen bg-[#081224] overflow-hidden select-none font-sans">
      {/* 3D WebGL Canvas Container */}
      <div ref={containerRef} className="absolute inset-0 w-full h-full cursor-grab active:cursor-grabbing touch-none" />

      {/* Glassmorphic Minimal HUD Overlay */}
      <div
        className={`absolute top-3 left-3 right-3 sm:top-5 sm:left-5 sm:right-auto z-20 pointer-events-none flex flex-col gap-2 sm:gap-3 transition-all duration-300 ${
          isHudVisible
            ? "opacity-100 translate-y-0"
            : "opacity-0 -translate-y-4 pointer-events-none"
        }`}
      >
        {/* Title Header Card */}
        <div className="pointer-events-auto backdrop-blur-md bg-slate-900/85 border border-white/10 rounded-2xl p-3 sm:px-5 sm:py-4 shadow-2xl w-full sm:max-w-sm transition-all hover:bg-slate-900/90">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 animate-pulse shrink-0" />
              <h1 className="text-sm sm:text-base font-semibold tracking-wide text-white truncate">
                Pantalan Jelly
              </h1>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <span className="text-[10px] sm:text-[11px] font-medium tracking-wider px-2 py-0.5 rounded-full bg-cyan-500/15 text-cyan-300 border border-cyan-400/20 uppercase whitespace-nowrap">
                <span className="hidden sm:inline">Realistic </span>PH Port
              </span>

              {/* Info / Description Toggle Button for Mobile */}
              <button
                onClick={() => setIsInfoOpen((prev) => !prev)}
                className="flex items-center justify-center w-6 h-6 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 border border-white/10 transition-colors"
                title={isInfoOpen ? "Hide Story & Telemetry" : "Show Story & Telemetry"}
                aria-label="Toggle Details"
              >
                <svg
                  className={`w-3.5 h-3.5 text-cyan-400 transition-transform duration-200 ${
                    isInfoOpen ? "rotate-180" : ""
                  }`}
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 9l-7 7-7-7" />
                </svg>
              </button>
            </div>
          </div>

          {/* Badges: Attribution & Live Unique Visitors (Always Compact & Visible) */}
          <div className="mt-2 flex flex-wrap items-center gap-1.5 sm:gap-2">
            {/* Engineer Attribution Badge */}
            <div className="flex items-center gap-1.5 px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-lg bg-cyan-950/70 border border-cyan-400/30 text-[10px] sm:text-[11px] text-cyan-200 w-fit">
              <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse shrink-0" />
              <span>
                Engineered by{" "}
                <strong className="text-white font-semibold tracking-wide">Dylan Ramos</strong>
              </span>
            </div>

            {/* Live Zero-DB Unique Visitors Monitor */}
            <div className="flex items-center gap-1.5 px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-lg bg-emerald-950/70 border border-emerald-400/30 text-[10px] sm:text-[11px] text-emerald-300 w-fit">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse shrink-0" />
              <span>
                Visitors:{" "}
                <strong className="text-white font-mono font-semibold">
                  {visitorStats ? visitorStats.unique.toLocaleString() : "..."}
                </strong>
              </span>
              {visitorStats && (
                <span className="text-slate-400 text-[9px] sm:text-[10px]">
                  ({visitorStats.total.toLocaleString()} views)
                </span>
              )}
            </div>
          </div>

          {/* Expandable Story Description & Telemetry (Hidden on mobile by default to keep screen clear) */}
          <div
            className={`overflow-hidden transition-all duration-300 ease-in-out ${
              isInfoOpen
                ? "max-h-96 opacity-100 mt-2.5 pt-2.5 border-t border-white/10"
                : "max-h-0 sm:max-h-96 opacity-0 sm:opacity-100 sm:mt-2.5 sm:pt-2.5 sm:border-t sm:border-white/10"
            }`}
          >
            <p className="text-[11px] sm:text-xs text-slate-300/80 leading-relaxed">
              Procedural realistic sea jelly diorama harboring a miniature Philippine island port with inter-island Ro-Ro ferry, outrigger bangkas with boat wake, Palawan coral reef with animated caustics, and an authentic jeepney pier.
            </p>

            {/* Real-time telemetry tags */}
            <div className="mt-2.5 flex items-center justify-between text-[10px] sm:text-[11px] text-slate-400">
              <div className="flex items-center gap-1.5">
                <span>Jelly Energy:</span>
                <span ref={energyTextRef} className="font-mono text-cyan-400">0.0</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span>FPS:</span>
                <span ref={fpsTextRef} className="font-mono text-emerald-400">60</span>
              </div>
              <div className="flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                <span className="text-slate-300 font-medium">
                  {isSunset ? "Manila Bay Sunset" : "Noon Sun"}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Camera Presets Selector (Horizontally scrollable on mobile without wrapping) */}
        <div className="pointer-events-auto backdrop-blur-md bg-slate-950/75 border border-white/10 rounded-xl p-1 flex items-center gap-1 shadow-lg max-w-[calc(100vw-1.5rem)] sm:max-w-fit overflow-x-auto no-scrollbar">
          {(
            [
              { id: "overview", label: "Overview" },
              { id: "pier", label: "Pantalan" },
              { id: "reef", label: "Reef & Clam" },
              { id: "parola", label: "Parola" },
              { id: "sandbar", label: "Sandbar & Paraw" },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              onClick={() => handlePresetSelect(item.id)}
              className={`px-2 py-1 sm:px-2.5 rounded-lg text-[11px] sm:text-xs font-medium shrink-0 whitespace-nowrap transition-all ${
                activePreset === item.id
                  ? "bg-cyan-500/25 text-cyan-300 border border-cyan-400/30 shadow-sm"
                  : "text-slate-400 hover:text-slate-200 hover:bg-white/5"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* Interaction Hint Pill (Desktop only to prevent mobile clutter) */}
        <div className="pointer-events-auto hidden sm:flex backdrop-blur-md bg-slate-950/60 border border-white/10 rounded-xl px-3.5 py-1.5 text-xs text-slate-300 items-center gap-2.5 shadow-lg w-fit">
          <svg className="w-4 h-4 text-cyan-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 15l-2 5L9 9l11 4-5 2zm0 0l5 5M7.188 2.239l.777 2.897M5.136 7.965l-2.898-.777M13.95 4.05l-2.122 2.122m-5.657 5.656l-2.12 2.122" />
          </svg>
          <span>Click anywhere on the jelly block to poke radial ripple waves</span>
        </div>
      </div>

      {/* Floating Control Buttons */}
      <div className="absolute bottom-3 right-3 sm:bottom-6 sm:right-6 z-20 flex items-center gap-2 sm:gap-3">
        {/* Poke Impulse Button */}
        <button
          onClick={handlePoke}
          className="group relative flex items-center gap-1.5 sm:gap-2 px-3 py-2 sm:px-4 sm:py-2.5 rounded-xl backdrop-blur-md bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-200 border border-cyan-400/30 hover:border-cyan-400/60 shadow-lg text-xs font-medium tracking-wide transition-all active:scale-95"
          title="Poke sea jelly to create ripples"
        >
          <span className="w-2 h-2 rounded-full bg-cyan-400 group-hover:scale-125 transition-transform shrink-0" />
          <span>Poke<span className="hidden sm:inline"> Jelly</span></span>
        </button>

        {/* Lighting Mode Toggle Button */}
        <button
          onClick={handleToggleLighting}
          className={`group flex items-center gap-1.5 sm:gap-2 px-3 py-2 sm:px-4 sm:py-2.5 rounded-xl backdrop-blur-md border shadow-lg text-xs font-medium tracking-wide transition-all active:scale-95 ${
            isSunset
              ? "bg-amber-500/25 hover:bg-amber-500/35 text-amber-200 border-amber-400/40 hover:border-amber-400/70"
              : "bg-slate-900/80 hover:bg-slate-800/90 text-slate-200 border-white/10 hover:border-white/20"
          }`}
          title="Toggle lighting mode"
        >
          {isSunset ? (
            <svg className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-400 group-hover:rotate-12 transition-transform shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
            </svg>
          ) : (
            <svg className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-300 group-hover:rotate-45 transition-transform shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
            </svg>
          )}
          <span>{isSunset ? "Noon" : "Sunset"}</span>
        </button>

        {/* HUD Visibility Toggle Button (Eye) */}
        <button
          onClick={() => setIsHudVisible((prev) => !prev)}
          className={`flex items-center justify-center w-8 h-8 sm:w-9 sm:h-9 rounded-xl backdrop-blur-md border shadow-lg transition-all active:scale-95 ${
            isHudVisible
              ? "bg-slate-900/80 hover:bg-slate-800/90 text-slate-300 hover:text-white border-white/10"
              : "bg-cyan-500/25 text-cyan-300 border-cyan-400/40 shadow-cyan-500/20"
          }`}
          title={isHudVisible ? "Hide UI Overlay (View 3D Clearly)" : "Show UI Overlay"}
          aria-label="Toggle UI Overlay"
        >
          {isHudVisible ? (
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l18 18" />
            </svg>
          ) : (
            <svg className="w-4 h-4 text-cyan-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
            </svg>
          )}
        </button>
      </div>

      {/* Cultural Miniature Legend Badge (Bottom Left) */}
      <div className="absolute bottom-6 left-6 z-20 hidden md:flex items-center gap-2 backdrop-blur-md bg-slate-950/50 border border-white/10 rounded-xl px-3.5 py-2 text-[11px] text-slate-400">
        <span className="text-cyan-300 font-semibold tracking-wide">Engineered by Dylan Ramos</span>
        <span className="text-slate-600">•</span>
        <span className="text-slate-200 font-medium">Archipelago Panorama:</span>
        <span className="text-cyan-300">Ro-Ro Ferry</span>
        <span className="text-slate-600">•</span>
        <span className="text-amber-300">Bangka & Paraw</span>
        <span className="text-slate-600">•</span>
        <span className="text-emerald-300">Pawikan & Caustics</span>
        <span className="text-slate-600">•</span>
        <span className="text-rose-300">Sarao Jeepney</span>
        <span className="text-slate-600">•</span>
        <span className="text-yellow-300">Stilt Hut & Sandbar</span>
        <span className="text-slate-600">•</span>
        <span className="text-indigo-300">Spanish Parola</span>
      </div>
    </div>
  );
}
