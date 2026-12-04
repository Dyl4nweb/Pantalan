import * as THREE from "three";
import {
  createCurvedFrondGeometry,
  createDugoutHullGeometry,
  createSculptedKarstGeometry,
} from "./geometryHelpers";
import {
  createBalikbayanBoxTexture,
  createCoralStoneTexture,
  createJeepneyLiveryTexture,
  createLimestoneTexture,
  createNipaThatchTexture,
  createPalmBarkTexture,
  createPalmFrondTexture,
  createPierPlanksTexture,
  createSawaliWeaveTexture,
  createWharfConcreteTexture,
} from "./textures";

export interface PalmTreeResult {
  group: THREE.Group;
  fronds: THREE.Mesh[];
}

/**
 * Creates a seamless curved coconut palm tree using a smooth tapered spline trunk
 * with leaf-scar rings, flared fibrous root collar, coconut cluster, and 3-tier fronds.
 */
export function createRealisticPalmTree(
  height: number,
  leanX: number,
  leanZ: number,
  barkMat: THREE.Material,
  frondMat: THREE.Material,
  coconutMat: THREE.Material
): PalmTreeResult {
  const treeGroup = new THREE.Group();

  // Continuous curved spine for seamless organic trunk (no cylinder gaps!)
  const trunkPoints: THREE.Vector3[] = [];
  const spineSteps = 12;
  for (let i = 0; i <= spineSteps; i++) {
    const t = i / spineSteps;
    const curveFactor = Math.pow(t, 1.35);
    trunkPoints.push(
      new THREE.Vector3(
        leanX * curveFactor * 0.42,
        t * height,
        leanZ * curveFactor * 0.42
      )
    );
  }
  const trunkCurve = new THREE.CatmullRomCurve3(trunkPoints);

  // Build tapered lofted trunk mesh around spine
  const radialSegs = 10;
  const tubularSegs = 16;
  const frames = trunkCurve.computeFrenetFrames(tubularSegs, false);
  const pos: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= tubularSegs; i++) {
    const t = i / tubularSegs;
    const center = trunkCurve.getPointAt(t);
    const N = frames.normals[i];
    const B = frames.binormals[i];
    // Natural flared root base tapering gracefully up to slender neck
    const baseFlare = t < 0.14 ? Math.pow((0.14 - t) / 0.14, 2) * 0.045 : 0;
    const radius = THREE.MathUtils.lerp(0.078, 0.04, t) + baseFlare;

    for (let j = 0; j <= radialSegs; j++) {
      const v = (j / radialSegs) * Math.PI * 2;
      const cosV = Math.cos(v);
      const sinV = Math.sin(v);
      const px = center.x + radius * (cosV * N.x + sinV * B.x);
      const py = center.y + radius * (cosV * N.y + sinV * B.y);
      const pz = center.z + radius * (cosV * N.z + sinV * B.z);
      pos.push(px, py, pz);
      uvs.push(j / radialSegs, t * 4.0);
    }
  }

  const rowLen = radialSegs + 1;
  for (let i = 0; i < tubularSegs; i++) {
    for (let j = 0; j < radialSegs; j++) {
      const a = i * rowLen + j;
      const b = (i + 1) * rowLen + j;
      const c = (i + 1) * rowLen + (j + 1);
      const d = i * rowLen + (j + 1);
      indices.push(a, d, b);
      indices.push(b, d, c);
    }
  }

  const trunkGeo = new THREE.BufferGeometry();
  trunkGeo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  trunkGeo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  trunkGeo.setIndex(indices);
  trunkGeo.computeVertexNormals();

  const trunkMesh = new THREE.Mesh(trunkGeo, barkMat);
  trunkMesh.castShadow = true;
  trunkMesh.receiveShadow = true;
  treeGroup.add(trunkMesh);

  // Crown group placed accurately at the tip of the curved trunk
  const crownPos = trunkCurve.getPointAt(1.0);
  const crownGroup = new THREE.Group();
  crownGroup.position.copy(crownPos);
  treeGroup.add(crownGroup);

  const coirMat = new THREE.MeshStandardMaterial({ color: "#54381e", roughness: 0.95 });
  const crownCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.045, 0.16, 8), coirMat);
  crownCollar.position.y = 0.04;
  crownGroup.add(crownCollar);

  const calyxMat = new THREE.MeshStandardMaterial({ color: "#223812", roughness: 0.8 });
  for (let c = 0; c < 7; c++) {
    const nutGroup = new THREE.Group();
    const cAngle = (c / 7) * Math.PI * 2 + (c % 2) * 0.25;
    const cRadius = 0.065 + (c % 2) * 0.025;

    const nut = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), coconutMat);
    nut.scale.set(0.85, 1.25, 0.85);
    nutGroup.add(nut);

    const calyx = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.024, 0.018, 6), calyxMat);
    calyx.position.y = 0.048;
    nutGroup.add(calyx);

    nutGroup.position.set(
      Math.cos(cAngle) * cRadius,
      -0.02 - (c % 3) * 0.025,
      Math.sin(cAngle) * cRadius
    );
    nutGroup.rotation.x = Math.sin(cAngle) * 0.4;
    nutGroup.rotation.z = Math.cos(cAngle) * 0.4;
    crownGroup.add(nutGroup);
  }

  const frondMeshes: THREE.Mesh[] = [];
  const tier1Geo = createCurvedFrondGeometry(1.15, 0.36, 0.38);
  for (let i = 0; i < 5; i++) {
    const frond = new THREE.Mesh(tier1Geo, frondMat);
    frond.castShadow = true;
    frond.rotation.y = (i / 5) * Math.PI * 2 + 0.15;
    frond.rotation.x = -0.42;
    frond.position.set(0, 0.08, 0);
    crownGroup.add(frond);
    frondMeshes.push(frond);
  }

  const tier2Geo = createCurvedFrondGeometry(1.38, 0.42, 0.58);
  for (let j = 0; j < 6; j++) {
    const frond = new THREE.Mesh(tier2Geo, frondMat);
    frond.castShadow = true;
    frond.rotation.y = (j / 6) * Math.PI * 2 + 0.55;
    frond.rotation.x = -0.72;
    frond.position.set(0, 0.04, 0);
    crownGroup.add(frond);
    frondMeshes.push(frond);
  }

  const tier3Geo = createCurvedFrondGeometry(1.25, 0.38, 0.72);
  for (let k = 0; k < 5; k++) {
    const frond = new THREE.Mesh(tier3Geo, frondMat);
    frond.castShadow = true;
    frond.rotation.y = (k / 5) * Math.PI * 2 + 0.95;
    frond.rotation.x = -1.05;
    frond.position.set(0, 0.01, 0);
    crownGroup.add(frond);
    frondMeshes.push(frond);
  }

  return { group: treeGroup, fronds: frondMeshes };
}

export interface PierBuildResult {
  pierGroup: THREE.Group;
  ropeMat: THREE.MeshStandardMaterial;
  palmBarkMat: THREE.MeshStandardMaterial;
  palmFrondMat: THREE.MeshStandardMaterial;
  palmCoconutMat: THREE.MeshStandardMaterial;
  allPalmFronds: THREE.Mesh[];
  pierPlanksTexture: THREE.CanvasTexture;
  wharfConcreteTexture: THREE.CanvasTexture;
}

/**
 * Builds the Authentic Filipino Pantalan Pier with chamfered concrete wharf,
 * individual 3D timber boardwalk planks, rubber fenders, double-bitt bollards,
 * layered pawid nipa waiting shed, marine hydraulic pier crane, catenary banderitas,
 * and a detailed Sarao Jeepney parked on the pier apron.
 */
export function buildPantalanPierAndJeepney(scene: THREE.Scene): PierBuildResult {
  const pierPlanksTexture = createPierPlanksTexture();
  const wharfConcreteTexture = createWharfConcreteTexture();
  const nipaThatchTexture = createNipaThatchTexture();
  const palmBarkTexture = createPalmBarkTexture();
  const palmFrondTexture = createPalmFrondTexture();

  const palmBarkMat = new THREE.MeshStandardMaterial({
    map: palmBarkTexture,
    roughness: 0.85,
    metalness: 0.05,
  });
  const palmFrondMat = new THREE.MeshStandardMaterial({
    map: palmFrondTexture,
    transparent: true,
    alphaTest: 0.32,
    roughness: 0.42,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });
  const palmCoconutMat = new THREE.MeshStandardMaterial({
    color: "#2e4a18",
    roughness: 0.6,
    metalness: 0.05,
  });
  const allPalmFronds: THREE.Mesh[] = [];

  const pierGroup = new THREE.Group();
  pierGroup.position.set(-2.8, 3.48, 0.2);
  scene.add(pierGroup);

  // Marine Concrete Wharf Slab with raised edge coping curb
  const wharfMat = new THREE.MeshStandardMaterial({
    map: wharfConcreteTexture,
    roughness: 0.82,
    metalness: 0.05,
  });
  const wharf = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.28, 4.0), wharfMat);
  wharf.position.set(0, -0.06, 0);
  wharf.receiveShadow = true;
  pierGroup.add(wharf);

  // Concrete berthing curb coping along apron edge
  const copingMat = new THREE.MeshStandardMaterial({ color: "#94a3b8", roughness: 0.78 });
  const frontCoping = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.04, 4.02), copingMat);
  frontCoping.position.set(0.75, 0.09, 0);
  pierGroup.add(frontCoping);

  // Dedicated Concrete Ro-Ro Stern Ramp Landing Apron (South Causeway Finger)
  const roroApron = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.26, 0.84), wharfMat);
  roroApron.position.set(1.18, -0.06, -2.38);
  roroApron.receiveShadow = true;
  pierGroup.add(roroApron);

  const apronCurb = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.04, 0.08), copingMat);
  apronCurb.position.set(1.18, 0.09, -2.78);
  pierGroup.add(apronCurb);

  [0.6, 1.85].forEach((ax) => {
    const apronPiling = new THREE.Mesh(
      new THREE.CylinderGeometry(0.055, 0.065, 3.6, 8),
      new THREE.MeshStandardMaterial({ color: "#475569", roughness: 0.9 })
    );
    apronPiling.position.set(ax, -1.8, -2.62);
    pierGroup.add(apronPiling);
  });

  // Individual 3D Timber Boardwalk Planks over longitudinal stringers (replaces single box!)
  const plankMat = new THREE.MeshStandardMaterial({
    map: pierPlanksTexture,
    roughness: 0.78,
  });
  const stringerMat = new THREE.MeshStandardMaterial({ color: "#292017", roughness: 0.92 });
  [0.26, 0.68, 1.1].forEach((sx) => {
    const stringer = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 3.82), stringerMat);
    stringer.position.set(sx, 0.01, 0);
    pierGroup.add(stringer);
  });

  const plankGeo = new THREE.BoxGeometry(0.98, 0.045, 0.145);
  for (let pz = -1.82; pz <= 1.82; pz += 0.16) {
    const plank = new THREE.Mesh(plankGeo, plankMat);
    plank.position.set(0.68, 0.075, pz);
    plank.receiveShadow = true;
    pierGroup.add(plank);
  }

  // Timber Pilings with Waterline Algae Collars & Subtle Surface Foam Rings
  const stiltMat = new THREE.MeshStandardMaterial({ color: "#292017", roughness: 0.95 });
  const algaeMat = new THREE.MeshStandardMaterial({ color: "#14532d", roughness: 0.9 });
  const foamRingMat = new THREE.MeshBasicMaterial({
    color: "#e0f7fa",
    transparent: true,
    opacity: 0.24,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  for (let sx = -0.65; sx <= 0.95; sx += 0.52) {
    for (let sz = -1.7; sz <= 1.7; sz += 0.85) {
      const stilt = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.052, 3.6, 8), stiltMat);
      stilt.position.set(sx, -1.8, sz);
      pierGroup.add(stilt);

      const algaeRing = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.65, 8), algaeMat);
      algaeRing.position.set(sx, -0.3, sz);
      pierGroup.add(algaeRing);

      if (sx > 0.3) {
        const foam = new THREE.Mesh(new THREE.RingGeometry(0.055, 0.095, 12), foamRingMat);
        foam.rotation.x = -Math.PI * 0.5;
        foam.position.set(sx, -0.055, sz);
        pierGroup.add(foam);
      }
    }
  }

  // Rubber Dock Fenders & Chains
  const dockFenderMat = new THREE.MeshStandardMaterial({ color: "#0f172a", roughness: 0.85 });
  const chainMat = new THREE.MeshStandardMaterial({ color: "#64748b", metalness: 0.85, roughness: 0.25 });
  [-1.4, -0.7, 0.0, 0.7, 1.4].forEach((fz) => {
    const fender = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.36, 12), dockFenderMat);
    fender.position.set(1.18, -0.04, fz);
    pierGroup.add(fender);

    [-0.12, 0.12].forEach((cz) => {
      const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.14, 6), chainMat);
      chain.position.set(1.18, 0.09, fz + cz);
      pierGroup.add(chain);
    });
  });

  // Double-Bitt Cast Iron Bollards & Coiled Manila Ropes
  const bollardMat = new THREE.MeshStandardMaterial({ color: "#1e293b", metalness: 0.9, roughness: 0.28 });
  const ropeMat = new THREE.MeshStandardMaterial({ color: "#a16207", roughness: 0.82 });

  [-1.5, -0.5, 0.5, 1.5].forEach((bz) => {
    const bollardBase = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.04, 0.22), bollardMat);
    bollardBase.position.set(1.12, 0.1, bz);
    pierGroup.add(bollardBase);

    [-0.05, 0.05].forEach((postZ) => {
      const bollardPost = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.035, 0.15, 8), bollardMat);
      bollardPost.position.set(1.12, 0.17, bz + postZ);
      pierGroup.add(bollardPost);

      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.032, 0.02, 8), bollardMat);
      cap.position.set(1.12, 0.25, bz + postZ);
      pierGroup.add(cap);
    });

    const ropeCoil = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.02, 6, 14), ropeMat);
    ropeCoil.rotation.x = Math.PI * 0.5;
    ropeCoil.position.set(1.12, 0.1, bz);
    pierGroup.add(ropeCoil);
  });

  // Galvanized Safety Railing along wharf back edge
  const railingMat = new THREE.MeshStandardMaterial({ color: "#cbd5e1", metalness: 0.8, roughness: 0.22 });
  for (let rz = -1.8; rz <= 1.8; rz += 0.6) {
    const rPost = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.28, 8), railingMat);
    rPost.position.set(-0.76, 0.22, rz);
    pierGroup.add(rPost);
  }
  const topRail = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 3.65, 8), railingMat);
  topRail.rotation.x = Math.PI * 0.5;
  topRail.position.set(-0.76, 0.35, 0);
  pierGroup.add(topRail);

  const midRail = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 3.65, 8), railingMat);
  midRail.rotation.x = Math.PI * 0.5;
  midRail.position.set(-0.76, 0.22, 0);
  pierGroup.add(midRail);

  // Lifebuoy Stand
  const lifebuoyStand = new THREE.Group();
  lifebuoyStand.position.set(0.92, 0.09, -1.75);
  pierGroup.add(lifebuoyStand);

  const buoyPost = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.44, 8), railingMat);
  buoyPost.position.y = 0.22;
  lifebuoyStand.add(buoyPost);

  const buoyMat = new THREE.MeshStandardMaterial({ color: "#ea580c", roughness: 0.32 });
  const buoyWhiteMat = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.35 });
  const buoyRing = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.02, 8, 16), buoyMat);
  buoyRing.position.set(0, 0.32, 0.02);
  lifebuoyStand.add(buoyRing);

  [0, Math.PI * 0.5, Math.PI, Math.PI * 1.5].forEach((a) => {
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.046, 0.046), buoyWhiteMat);
    strap.position.set(Math.cos(a) * 0.068, 0.32 + Math.sin(a) * 0.068, 0.02);
    lifebuoyStand.add(strap);
  });

  // --- AUTHENTIC LAYERED PAWID NIPA WAITING SHED (KUBO) ---
  const kuboGroup = new THREE.Group();
  kuboGroup.position.set(-0.2, 0.09, -0.95);
  pierGroup.add(kuboGroup);

  const bambooMat = new THREE.MeshStandardMaterial({ color: "#ca8a04", roughness: 0.58 });
  const postPositions = [
    [-0.4, 0.48, -0.4],
    [0.4, 0.48, -0.4],
    [-0.4, 0.48, 0.4],
    [0.4, 0.48, 0.4],
  ];
  postPositions.forEach(([px, py, pz]) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.028, 0.96, 8), bambooMat);
    post.position.set(px, py, pz);
    kuboGroup.add(post);

    [-0.2, 0.1, 0.3].forEach((ny) => {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.029, 0.005, 4, 8), bambooMat);
      ring.rotation.x = Math.PI * 0.5;
      ring.position.set(px, py + ny, pz);
      kuboGroup.add(ring);
    });
  });

  // Layered Textured Nipa Thatch Roof with eaves rafters & bamboo ridge pole
  const thatchMat = new THREE.MeshStandardMaterial({
    map: nipaThatchTexture,
    roughness: 0.94,
    side: THREE.DoubleSide,
  });
  const lowerThatch = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.86, 0.32, 4, 1), thatchMat);
  lowerThatch.position.set(0, 1.05, 0);
  lowerThatch.rotation.y = Math.PI * 0.25;
  lowerThatch.castShadow = true;
  kuboGroup.add(lowerThatch);

  const upperThatch = new THREE.Mesh(new THREE.ConeGeometry(0.48, 0.38, 4), thatchMat);
  upperThatch.position.set(0, 1.38, 0);
  upperThatch.rotation.y = Math.PI * 0.25;
  upperThatch.castShadow = true;
  kuboGroup.add(upperThatch);

  // Bamboo eaves rafters & top palupo ridge cap
  const ridgeCap = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.22, 6), bambooMat);
  ridgeCap.rotation.z = Math.PI * 0.5;
  ridgeCap.position.set(0, 1.56, 0);
  kuboGroup.add(ridgeCap);

  // Slatted Bamboo Bench
  for (let s = -0.07; s <= 0.07; s += 0.045) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.022, 0.032), bambooMat);
    slat.position.set(0, 0.22, s);
    kuboGroup.add(slat);
  }
  [-0.28, 0.28].forEach((lx) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.22, 6), bambooMat);
    leg.position.set(lx, 0.11, 0);
    kuboGroup.add(leg);
  });

  const lanternMat = new THREE.MeshStandardMaterial({
    color: "#fbbf24",
    emissive: "#f59e0b",
    emissiveIntensity: 0.85,
  });
  const kuboLantern = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), lanternMat);
  kuboLantern.position.set(0, 0.88, 0);
  kuboGroup.add(kuboLantern);

  // Realistic Curved Coconut Palm Tree on Wharf
  const pierPalmData = createRealisticPalmTree(
    1.68,
    0.35,
    -0.22,
    palmBarkMat,
    palmFrondMat,
    palmCoconutMat
  );
  const pierPalm = pierPalmData.group;
  pierPalm.position.set(-0.55, 0.08, 1.25);
  pierGroup.add(pierPalm);
  allPalmFronds.push(...pierPalmData.fronds);

  // Cargo Crates & Blue Water Barrels
  const crateMat = new THREE.MeshStandardMaterial({ color: "#92400e", roughness: 0.8 });
  const crate1 = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.18, 0.28), crateMat);
  crate1.position.set(0.32, 0.16, -0.32);
  pierGroup.add(crate1);

  const mangoMat = new THREE.MeshStandardMaterial({ color: "#facc15", roughness: 0.38 });
  for (let m = 0; m < 6; m++) {
    const mango = new THREE.Mesh(new THREE.SphereGeometry(0.028, 7, 7), mangoMat);
    mango.scale.set(1.35, 0.88, 0.88);
    mango.position.set(0.26 + (m % 3) * 0.042, 0.26, -0.35 + Math.floor(m / 3) * 0.05);
    pierGroup.add(mango);
  }

  const drumMat = new THREE.MeshStandardMaterial({ color: "#0284c7", roughness: 0.32 });
  [-0.1, 0.1].forEach((dz) => {
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.32, 12), drumMat);
    drum.position.set(-0.55, 0.18, 0.25 + dz * 1.5);
    pierGroup.add(drum);

    const drumRib = new THREE.Mesh(new THREE.TorusGeometry(0.082, 0.006, 4, 12), drumMat);
    drumRib.rotation.x = Math.PI * 0.5;
    drumRib.position.set(-0.55, 0.18, 0.25 + dz * 1.5);
    pierGroup.add(drumRib);
  });

  // --- DETAILED MARINE HYDRAULIC PIER CRANE (Replaces 3-box stick crane!) ---
  const craneGroup = new THREE.Group();
  craneGroup.position.set(0.42, 0.09, 1.05);
  pierGroup.add(craneGroup);

  const craneMat = new THREE.MeshStandardMaterial({ color: "#f59e0b", roughness: 0.38, metalness: 0.25 });
  const craneDarkMat = new THREE.MeshStandardMaterial({ color: "#1e293b", metalness: 0.85, roughness: 0.3 });
  const craneCabGlassMat = new THREE.MeshStandardMaterial({ color: "#0284c7", metalness: 0.88, roughness: 0.1 });
  const craneChromeMat = new THREE.MeshStandardMaterial({ color: "#e2e8f0", metalness: 0.92, roughness: 0.12 });

  const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.115, 0.34, 12), craneMat);
  pedestal.position.y = 0.17;
  craneGroup.add(pedestal);

  const slewRing = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.05, 12), craneDarkMat);
  slewRing.position.y = 0.36;
  craneGroup.add(slewRing);

  const turret = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 0.18), craneMat);
  turret.position.set(-0.02, 0.45, 0);
  craneGroup.add(turret);

  const operatorCab = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.14, 0.1), craneCabGlassMat);
  operatorCab.position.set(0.03, 0.46, 0.12);
  craneGroup.add(operatorCab);

  // Angled Tapered Steel Boom + Hydraulic Lift Ram
  const boomLength = 0.72;
  const boomPivot = new THREE.Group();
  boomPivot.position.set(0.02, 0.5, 0);
  boomPivot.rotation.z = -0.38; // angled nicely up toward the cargo
  craneGroup.add(boomPivot);

  const boom = new THREE.Mesh(new THREE.BoxGeometry(boomLength, 0.055, 0.055), craneMat);
  boom.position.set(boomLength * 0.5, 0, 0);
  boomPivot.add(boom);

  const hydraulicPiston = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.015, 0.36, 8), craneChromeMat);
  hydraulicPiston.rotation.z = -Math.PI * 0.25;
  hydraulicPiston.position.set(0.22, -0.09, 0);
  boomPivot.add(hydraulicPiston);

  const sheave = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.02, 10), craneDarkMat);
  sheave.rotation.x = Math.PI * 0.5;
  sheave.position.set(boomLength, -0.02, 0);
  boomPivot.add(sheave);

  // Wire Hoist Cable, Hook Block & Cargo Palette
  const cableMat = new THREE.MeshBasicMaterial({ color: "#0f172a" });
  boomPivot.rotation.z = 0.42;
  const tipX = Math.cos(0.42) * boomLength + 0.02;
  const tipY = Math.sin(0.42) * boomLength + 0.5;

  const cableLen = 0.42;
  const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, cableLen), cableMat);
  cable.position.set(tipX, tipY - cableLen * 0.5, 0);
  craneGroup.add(cable);

  const hookBlock = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.045, 0.03), craneDarkMat);
  hookBlock.position.set(tipX, tipY - cableLen, 0);
  craneGroup.add(hookBlock);

  const palette = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.04, 0.19), crateMat);
  palette.position.set(tipX, tipY - cableLen - 0.06, 0);
  craneGroup.add(palette);

  // --- FIESTA BANDERITAS CONNECTED BY REAL CATENARY ROPE ---
  const poleCoords: Array<[number, number]> = [
    [0.85, -1.55],
    [0.85, 1.55],
  ];
  poleCoords.forEach(([px, pz]) => {
    const fPole = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.015, 1.05, 6), bambooMat);
    fPole.position.set(px, 0.55, pz);
    pierGroup.add(fPole);
  });

  const ropeCurvePts: THREE.Vector3[] = [];
  const banderitasColors = ["#ef4444", "#eab308", "#06b6d4", "#ec4899", "#22c55e"];
  for (let p = 0; p < 14; p++) {
    const t = p / 13;
    const bz = -1.5 + t * 3.0;
    const sag = Math.sin(t * Math.PI) * 0.2;
    const ry = 1.04 - sag;
    ropeCurvePts.push(new THREE.Vector3(0.85, ry, bz));

    const pennantMat = new THREE.MeshBasicMaterial({
      color: banderitasColors[p % banderitasColors.length],
      side: THREE.DoubleSide,
    });
    const pennant = new THREE.Mesh(new THREE.BufferGeometry(), pennantMat);
    const pv = new Float32Array([
      0, 0, -0.042,
      0, -0.09, 0,
      0, 0, 0.042,
    ]);
    pennant.geometry.setAttribute("position", new THREE.BufferAttribute(pv, 3));
    pennant.position.set(0.85, ry, bz);
    pierGroup.add(pennant);
  }
  const banderitaRopeCurve = new THREE.CatmullRomCurve3(ropeCurvePts);
  const banderitaRope = new THREE.Mesh(
    new THREE.TubeGeometry(banderitaRopeCurve, 20, 0.004, 4, false),
    ropeMat
  );
  pierGroup.add(banderitaRope);

  // --- 8. SCULPTED AUTHENTIC PHILIPPINE SARAO JEEPNEY ("KING OF THE ROAD") ---
  const jeepneyTexture = createJeepneyLiveryTexture();
  const balikbayanTexture = createBalikbayanBoxTexture();

  const jeepneyGroup = new THREE.Group();
  jeepneyGroup.position.set(-0.35, 0.08, 0.35);
  jeepneyGroup.rotation.y = Math.PI * 0.5;
  jeepneyGroup.scale.set(0.55, 0.55, 0.55);
  pierGroup.add(jeepneyGroup);

  const chromeMat = new THREE.MeshStandardMaterial({ color: "#f1f5f9", metalness: 0.94, roughness: 0.1 });
  const goldMat = new THREE.MeshStandardMaterial({ color: "#fbbf24", metalness: 0.92, roughness: 0.18 });
  const darkSteelMat = new THREE.MeshStandardMaterial({ color: "#1e293b", metalness: 0.8, roughness: 0.58 });
  const rubberTireMat = new THREE.MeshStandardMaterial({ color: "#111827", roughness: 0.9 });
  const vinylSeatMat = new THREE.MeshStandardMaterial({ color: "#831843", roughness: 0.45 });
  const driverSeatMat = new THREE.MeshStandardMaterial({ color: "#1e3a8a", roughness: 0.45 });
  const jeepLiveryMat = new THREE.MeshStandardMaterial({
    map: jeepneyTexture,
    metalness: 0.55,
    roughness: 0.28,
  });
  const windshieldGlassMat = new THREE.MeshStandardMaterial({
    color: "#bae6fd",
    metalness: 0.9,
    roughness: 0.06,
    transparent: true,
    opacity: 0.65,
  });
  const headlightMat = new THREE.MeshStandardMaterial({
    color: "#fef08a",
    emissive: "#facc15",
    emissiveIntensity: 0.85,
    roughness: 0.15,
  });
  const amberLightMat = new THREE.MeshStandardMaterial({
    color: "#f59e0b",
    emissive: "#d97706",
    emissiveIntensity: 0.75,
    roughness: 0.2,
  });
  const tailLightRedMat = new THREE.MeshStandardMaterial({
    color: "#ef4444",
    emissive: "#b91c1c",
    emissiveIntensity: 0.8,
    roughness: 0.2,
  });
  const licenseMat = new THREE.MeshStandardMaterial({ color: "#f8fafc", roughness: 0.5 });

  // Undercarriage & Chassis
  [-0.14, 0.14].forEach((rx) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.05, 1.25), darkSteelMat);
    rail.position.set(rx, 0.065, 0.02);
    jeepneyGroup.add(rail);
  });
  [0.38, -0.36].forEach((axZ) => {
    const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.46, 8), darkSteelMat);
    axle.rotation.z = Math.PI * 0.5;
    axle.position.set(0, 0.075, axZ);
    jeepneyGroup.add(axle);
  });
  const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.75, 8), darkSteelMat);
  exhaust.rotation.x = Math.PI * 0.5;
  exhaust.position.set(-0.21, 0.05, -0.2);
  jeepneyGroup.add(exhaust);

  const exhaustTip = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.12, 8), chromeMat);
  exhaustTip.rotation.x = Math.PI * 0.5;
  exhaustTip.position.set(-0.21, 0.05, -0.58);
  jeepneyGroup.add(exhaustTip);

  // Treaded Toroidal Tires & Multi-Bolt Chrome Rims
  [
    [-0.235, 0.075, 0.38],
    [0.235, 0.075, 0.38],
    [-0.235, 0.075, -0.36],
    [0.235, 0.075, -0.36],
  ].forEach(([wx, wy, wz]) => {
    const wheelGroup = new THREE.Group();
    wheelGroup.position.set(wx, wy, wz);

    const tireRing = new THREE.Mesh(new THREE.TorusGeometry(0.054, 0.024, 10, 18), rubberTireMat);
    tireRing.rotation.y = Math.PI * 0.5;
    wheelGroup.add(tireRing);

    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.044, 0.048, 14), chromeMat);
    rim.rotation.z = Math.PI * 0.5;
    wheelGroup.add(rim);

    const nut = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.054, 6), goldMat);
    nut.rotation.z = Math.PI * 0.5;
    wheelGroup.add(nut);

    jeepneyGroup.add(wheelGroup);
  });

  // Mudflaps
  [-0.22, 0.22].forEach((mx) => {
    const flap = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.07, 0.008), darkSteelMat);
    flap.position.set(mx, 0.065, -0.45);
    jeepneyGroup.add(flap);

    const reflector = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.014, 0.01), tailLightRedMat);
    reflector.position.set(mx, 0.045, -0.455);
    jeepneyGroup.add(reflector);
  });

  // Lower Body Tub & Hand-Painted Livery Sides
  const floor = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.02, 1.16), darkSteelMat);
  floor.position.set(0, 0.11, -0.02);
  jeepneyGroup.add(floor);

  [-0.22, 0.22].forEach((sx) => {
    const sidePanel = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.14, 1.14), jeepLiveryMat);
    sidePanel.position.set(sx, 0.18, -0.02);
    jeepneyGroup.add(sidePanel);

    const rubRail = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 1.15, 8), chromeMat);
    rubRail.rotation.x = Math.PI * 0.5;
    rubRail.position.set(sx * 1.05, 0.13, -0.02);
    jeepneyGroup.add(rubRail);

    const waistRail = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 1.15, 8), chromeMat);
    waistRail.rotation.x = Math.PI * 0.5;
    waistRail.position.set(sx * 1.05, 0.25, -0.02);
    jeepneyGroup.add(waistRail);
  });

  // --- SCULPTED CURVED SARAO ENGINE HOOD (ExtrudeGeometry Profile instead of flat Box!) ---
  const hoodProfile = new THREE.Shape();
  hoodProfile.moveTo(0.21, 0.125); // cowl bottom
  hoodProfile.lineTo(0.63, 0.125); // front grille base
  hoodProfile.lineTo(0.625, 0.235); // slight sloped grille nose
  hoodProfile.quadraticCurveTo(0.61, 0.268, 0.54, 0.272); // rounded nose crown
  hoodProfile.lineTo(0.21, 0.282); // sloped hood up to windshield cowl
  hoodProfile.closePath();

  const sculptedHoodGeo = new THREE.ExtrudeGeometry(hoodProfile, {
    depth: 0.38,
    bevelEnabled: true,
    bevelThickness: 0.022,
    bevelSize: 0.014,
    bevelSegments: 3,
  });
  sculptedHoodGeo.rotateY(-Math.PI * 0.5);
  sculptedHoodGeo.translate(0.19, 0, 0);

  const hood = new THREE.Mesh(sculptedHoodGeo, chromeMat);
  jeepneyGroup.add(hood);

  const hoodRidge = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.015, 0.38), goldMat);
  hoodRidge.position.set(0, 0.292, 0.41);
  jeepneyGroup.add(hoodRidge);

  // Flared front wheel arches
  [-0.23, 0.23].forEach((fx) => {
    const fender = new THREE.Mesh(
      new THREE.CylinderGeometry(0.095, 0.095, 0.05, 12, 1, false, 0, Math.PI),
      chromeMat
    );
    fender.rotation.y = fx > 0 ? -Math.PI * 0.5 : Math.PI * 0.5;
    fender.position.set(fx, 0.12, 0.38);
    jeepneyGroup.add(fender);
  });

  // Classic 7-slot grille
  const grilleFrame = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.12, 0.02), chromeMat);
  grilleFrame.position.set(0, 0.185, 0.635);
  jeepneyGroup.add(grilleFrame);

  for (let slot = -3; slot <= 3; slot++) {
    const slotMesh = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.082, 0.025), darkSteelMat);
    slotMesh.position.set(slot * 0.043, 0.185, 0.635);
    jeepneyGroup.add(slotMesh);
  }

  // Curved Wraparound Front Bumper & Bullbar
  const frontBumper = new THREE.Mesh(new THREE.BoxGeometry(0.47, 0.038, 0.03), chromeMat);
  frontBumper.position.set(0, 0.1, 0.67);
  jeepneyGroup.add(frontBumper);

  const bullbarLoop = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.009, 6, 12, Math.PI), chromeMat);
  bullbarLoop.position.set(0, 0.15, 0.68);
  jeepneyGroup.add(bullbarLoop);

  [-0.14, 0.14].forEach((px) => {
    const pushBar = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.12, 8), chromeMat);
    pushBar.position.set(px, 0.15, 0.68);
    jeepneyGroup.add(pushBar);
  });

  const frontPlate = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.035, 0.008), licenseMat);
  frontPlate.position.set(0, 0.08, 0.69);
  jeepneyGroup.add(frontPlate);

  // Headlights
  [-0.148, 0.148].forEach((hx) => {
    const hlHousing = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.025, 12), chromeMat);
    hlHousing.rotation.x = Math.PI * 0.5;
    hlHousing.position.set(hx, 0.2, 0.642);
    jeepneyGroup.add(hlHousing);

    const hlLens = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.028, 12), headlightMat);
    hlLens.rotation.x = Math.PI * 0.5;
    hlLens.position.set(hx, 0.2, 0.645);
    jeepneyGroup.add(hlLens);

    const hlBezel = new THREE.Mesh(new THREE.TorusGeometry(0.034, 0.005, 6, 14), chromeMat);
    hlBezel.position.set(hx, 0.2, 0.658);
    jeepneyGroup.add(hlBezel);

    const amberPod = new THREE.Mesh(new THREE.SphereGeometry(0.015, 8, 8), amberLightMat);
    amberPod.position.set(hx * 1.24, 0.14, 0.642);
    jeepneyGroup.add(amberPod);
  });

  // Sculpted Silhouette Rearing Golden Sarao Horses (ShapeGeometry extrusion instead of cone+sphere!)
  const horseShape = new THREE.Shape();
  horseShape.moveTo(0, 0);
  horseShape.lineTo(0.012, 0.022);
  horseShape.lineTo(0.028, 0.035);
  horseShape.lineTo(0.034, 0.052);
  horseShape.lineTo(0.026, 0.058); // muzzle
  horseShape.lineTo(0.018, 0.048);
  horseShape.lineTo(0.005, 0.03);
  horseShape.lineTo(-0.01, 0.01);
  horseShape.closePath();
  const horseGeo = new THREE.ExtrudeGeometry(horseShape, {
    depth: 0.007,
    bevelEnabled: false,
  });
  horseGeo.rotateY(Math.PI * 0.5);

  [-0.13, -0.045, 0.045, 0.13].forEach((hx) => {
    const horse = new THREE.Mesh(horseGeo, goldMat);
    horse.position.set(hx - 0.003, 0.285, 0.54);
    jeepneyGroup.add(horse);
  });

  const eagleFin = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.035, 0.07), chromeMat);
  eagleFin.position.set(0, 0.305, 0.44);
  jeepneyGroup.add(eagleFin);

  // Fender Antennas & Side Mirrors
  [-0.2, 0.2].forEach((ax) => {
    const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.32, 6), chromeMat);
    antenna.position.set(ax, 0.35, 0.38);
    antenna.rotation.z = ax > 0 ? -0.15 : 0.15;
    jeepneyGroup.add(antenna);

    const antennaTip = new THREE.Mesh(new THREE.SphereGeometry(0.008, 6, 6), tailLightRedMat);
    antennaTip.position.set(ax * 1.12, 0.51, 0.38);
    jeepneyGroup.add(antennaTip);
  });

  [-0.26, 0.26].forEach((mx) => {
    const mirrorArm = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.07, 6), chromeMat);
    mirrorArm.rotation.z = mx > 0 ? -Math.PI * 0.4 : Math.PI * 0.4;
    mirrorArm.position.set(mx * 0.9, 0.33, 0.18);
    jeepneyGroup.add(mirrorArm);

    const mirrorHead = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.05, 0.03), chromeMat);
    mirrorHead.position.set(mx, 0.34, 0.18);
    jeepneyGroup.add(mirrorHead);
  });

  // Cockpit & Split Windshield with Wipers
  const windshieldFrame = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.13, 0.02), chromeMat);
  windshieldFrame.position.set(0, 0.34, 0.19);
  windshieldFrame.rotation.x = -0.18;
  jeepneyGroup.add(windshieldFrame);

  [-0.1, 0.1].forEach((wx) => {
    const wGlass = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 0.1), windshieldGlassMat);
    wGlass.position.set(wx, 0.34, 0.198);
    wGlass.rotation.x = -0.18;
    jeepneyGroup.add(wGlass);

    const wiper = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.065, 0.005), darkSteelMat);
    wiper.position.set(wx, 0.32, 0.205);
    wiper.rotation.z = 0.45;
    wiper.rotation.x = -0.18;
    jeepneyGroup.add(wiper);
  });

  const routeSignboard = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.035, 0.005), goldMat);
  routeSignboard.position.set(0.1, 0.31, 0.185);
  routeSignboard.rotation.x = -0.18;
  jeepneyGroup.add(routeSignboard);

  const sunVisor = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.032, 0.085), chromeMat);
  sunVisor.position.set(0, 0.415, 0.23);
  sunVisor.rotation.x = 0.35;
  jeepneyGroup.add(sunVisor);

  const dash = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.06, 0.08), darkSteelMat);
  dash.position.set(0, 0.24, 0.14);
  jeepneyGroup.add(dash);

  const steeringColumn = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.09, 6), darkSteelMat);
  steeringColumn.position.set(-0.1, 0.27, 0.1);
  steeringColumn.rotation.x = -0.55;
  jeepneyGroup.add(steeringColumn);

  const steeringWheel = new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.006, 6, 14), darkSteelMat);
  steeringWheel.position.set(-0.1, 0.3, 0.065);
  steeringWheel.rotation.x = 1.0;
  jeepneyGroup.add(steeringWheel);

  const driverSeat = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.08, 0.14), driverSeatMat);
  driverSeat.position.set(-0.1, 0.16, 0.02);
  jeepneyGroup.add(driverSeat);

  // Passenger Bay & Benches
  [-0.14, 0.14].forEach((bx) => {
    const benchCushion = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.06, 0.62), vinylSeatMat);
    benchCushion.position.set(bx, 0.15, -0.27);
    jeepneyGroup.add(benchCushion);

    const benchBackrest = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.08, 0.62), vinylSeatMat);
    benchBackrest.position.set(bx > 0 ? 0.2 : -0.2, 0.21, -0.27);
    jeepneyGroup.add(benchBackrest);
  });

  [-0.21, 0.21].forEach((px) => {
    [-0.52, -0.28, -0.04, 0.18].forEach((pz) => {
      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.19, 8), chromeMat);
      pillar.position.set(px, 0.34, pz);
      jeepneyGroup.add(pillar);
    });

    const sideGrabRail = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.72, 8), chromeMat);
    sideGrabRail.rotation.x = Math.PI * 0.5;
    sideGrabRail.position.set(px, 0.28, -0.2);
    jeepneyGroup.add(sideGrabRail);
  });

  const ceilingGrabRail = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.85, 8), chromeMat);
  ceilingGrabRail.rotation.x = Math.PI * 0.5;
  ceilingGrabRail.position.set(0, 0.41, -0.15);
  jeepneyGroup.add(ceilingGrabRail);

  // Stainless Roof & Luggage Rack
  const roofCanopy = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.03, 1.15), chromeMat);
  roofCanopy.position.set(0, 0.44, -0.02);
  jeepneyGroup.add(roofCanopy);

  const roofTrim = new THREE.Mesh(new THREE.BoxGeometry(0.47, 0.012, 1.16), goldMat);
  roofTrim.position.set(0, 0.43, -0.02);
  jeepneyGroup.add(roofTrim);

  const rackFrame = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.01, 0.82), chromeMat);
  rackFrame.position.set(0, 0.46, -0.12);
  jeepneyGroup.add(rackFrame);

  [-0.2, 0.2].forEach((rx) => {
    const sideRail = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.82, 8), chromeMat);
    sideRail.rotation.x = Math.PI * 0.5;
    sideRail.position.set(rx, 0.5, -0.12);
    jeepneyGroup.add(sideRail);
  });

  [-0.52, 0.28].forEach((rz) => {
    const endRail = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.4, 8), chromeMat);
    endRail.rotation.z = Math.PI * 0.5;
    endRail.position.set(0, 0.5, rz);
    jeepneyGroup.add(endRail);
  });

  [-0.2, 0.2].forEach((sx) => {
    [-0.5, -0.12, 0.26].forEach((sz) => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.06, 6), chromeMat);
      post.position.set(sx, 0.475, sz);
      jeepneyGroup.add(post);
    });
  });

  // Roof Cargo (Balikbayan boxes, sculpted pillow-shaped rice sack, mangoes, spare tire)
  const balikbayanMat = new THREE.MeshStandardMaterial({ map: balikbayanTexture, roughness: 0.78 });
  const bBox1 = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.14, 0.28), balikbayanMat);
  bBox1.position.set(-0.08, 0.53, -0.14);
  bBox1.rotation.y = 0.08;
  jeepneyGroup.add(bBox1);

  const bBox2 = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 0.22), balikbayanMat);
  bBox2.position.set(0.08, 0.52, -0.34);
  bBox2.rotation.y = -0.12;
  jeepneyGroup.add(bBox2);

  // Sculpted Pillow-Shaped Rice Sack (pinched corners instead of smooth sphere)
  const sackGeo = new THREE.BoxGeometry(0.22, 0.08, 0.16, 4, 2, 4);
  const sPos = sackGeo.attributes.position;
  for (let i = 0; i < sPos.count; i++) {
    const sx = sPos.getX(i);
    const sy = sPos.getY(i);
    const sz = sPos.getZ(i);
    const edgeFactor = Math.max(Math.abs(sx) / 0.11, Math.abs(sz) / 0.08);
    sPos.setY(i, sy * (1.15 - edgeFactor * 0.55));
  }
  sackGeo.computeVertexNormals();
  const riceSackMat = new THREE.MeshStandardMaterial({ color: "#f1f5f9", roughness: 0.88 });
  const sackStripeMat = new THREE.MeshStandardMaterial({ color: "#2563eb", roughness: 0.8 });

  const sack1 = new THREE.Mesh(sackGeo, riceSackMat);
  sack1.position.set(-0.06, 0.51, 0.1);
  sack1.rotation.y = 0.3;
  jeepneyGroup.add(sack1);

  const sackStripe = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.082, 0.162), sackStripeMat);
  sackStripe.position.set(-0.06, 0.51, 0.1);
  sackStripe.rotation.y = 0.3;
  jeepneyGroup.add(sackStripe);

  const fruitCrateMat = new THREE.MeshStandardMaterial({ color: "#92400e", roughness: 0.85 });
  const jeepMangoMat = new THREE.MeshStandardMaterial({ color: "#facc15", roughness: 0.35 });

  const fruitCrate = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.09, 0.22), fruitCrateMat);
  fruitCrate.position.set(0.09, 0.51, 0.12);
  jeepneyGroup.add(fruitCrate);

  for (let m = 0; m < 5; m++) {
    const mango = new THREE.Mesh(new THREE.SphereGeometry(0.025, 7, 7), jeepMangoMat);
    mango.scale.set(1.38, 0.85, 0.85);
    mango.position.set(0.06 + (m % 2) * 0.055, 0.56, 0.07 + Math.floor(m / 2) * 0.05);
    jeepneyGroup.add(mango);
  }

  const spareTire = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.022, 8, 16), rubberTireMat);
  spareTire.rotation.x = Math.PI * 0.5;
  spareTire.position.set(0, 0.485, -0.42);
  jeepneyGroup.add(spareTire);

  const spareRim = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.042, 12), chromeMat);
  spareRim.position.set(0, 0.485, -0.42);
  jeepneyGroup.add(spareRim);

  const strapMat = new THREE.MeshBasicMaterial({ color: "#eab308" });
  const strap1 = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.008, 0.016), strapMat);
  strap1.position.set(0, 0.6, -0.15);
  jeepneyGroup.add(strap1);

  // Rear Entrance & Taillights
  [-0.17, 0.17].forEach((rx) => {
    const rearCorner = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.24, 0.02), jeepLiveryMat);
    rearCorner.position.set(rx, 0.23, -0.59);
    jeepneyGroup.add(rearCorner);

    const redTail = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.01, 8), tailLightRedMat);
    redTail.rotation.x = Math.PI * 0.5;
    redTail.position.set(rx, 0.3, -0.605);
    jeepneyGroup.add(redTail);

    const amberTail = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.01, 8), amberLightMat);
    amberTail.rotation.x = Math.PI * 0.5;
    amberTail.position.set(rx, 0.26, -0.605);
    jeepneyGroup.add(amberTail);

    const whiteTail = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.01, 8), headlightMat);
    whiteTail.rotation.x = Math.PI * 0.5;
    whiteTail.position.set(rx, 0.22, -0.605);
    jeepneyGroup.add(whiteTail);
  });

  const rearStepboard = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.025, 0.12), chromeMat);
  rearStepboard.position.set(0, 0.09, -0.65);
  jeepneyGroup.add(rearStepboard);

  [-0.11, 0.11].forEach((gx) => {
    const grabPole = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.28, 8), goldMat);
    grabPole.position.set(gx, 0.26, -0.6);
    jeepneyGroup.add(grabPole);
  });

  const rearPlate = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.03, 0.008), licenseMat);
  rearPlate.position.set(-0.16, 0.14, -0.605);
  jeepneyGroup.add(rearPlate);

  return {
    pierGroup,
    ropeMat,
    palmBarkMat,
    palmFrondMat,
    palmCoconutMat,
    allPalmFronds,
    pierPlanksTexture,
    wharfConcreteTexture,
  };
}

/**
 * Builds the El Nido / Coron Noise-Sculpted Limestone Karst Islet with Tidal Mushroom Notch,
 * Organic Curved Natural Sea Arch, and Detailed Spanish-Colonial Parola Lighthouse.
 */
export function buildKarstAndParola(scene: THREE.Scene): {
  lightBeam: THREE.Mesh;
  beamMat: THREE.MeshBasicMaterial;
  coralStoneTexture: THREE.CanvasTexture;
} {
  const coralStoneTexture = createCoralStoneTexture();
  const limestoneTexture = createLimestoneTexture();

  const karstGroup = new THREE.Group();
  karstGroup.position.set(3.0, 0, -1.6);
  scene.add(karstGroup);

  const rockMat = new THREE.MeshStandardMaterial({
    map: limestoneTexture,
    roughness: 0.92,
    metalness: 0.06,
  });
  const mossMat = new THREE.MeshStandardMaterial({
    color: "#15803d",
    roughness: 0.86,
  });

  // Primary Jagged Karst Spire with Tidal Mushroom Notch at Waterline (local y = 3.4)
  const spireLowerGeo = createSculptedKarstGeometry(0.68, 0.52, 3.8, 1.5, 1.2);
  const r1 = new THREE.Mesh(spireLowerGeo, rockMat);
  r1.position.y = 1.9;
  r1.castShadow = true;
  r1.receiveShadow = true;
  karstGroup.add(r1);

  const spireUpperGeo = createSculptedKarstGeometry(0.46, 0.34, 1.4, null, 3.7);
  const r2 = new THREE.Mesh(spireUpperGeo, rockMat);
  r2.position.set(0.03, 3.85, -0.03);
  r2.castShadow = true;
  karstGroup.add(r2);

  // Clustered Organic Tropical Foliage Tufts clinging to the limestone summit & crevices
  const foliageOffsets: Array<[number, number, number, number]> = [
    [0.04, 4.46, -0.03, 0.34],
    [-0.18, 4.35, 0.14, 0.22],
    [0.24, 4.28, -0.16, 0.2],
    [-0.3, 2.25, 0.12, 0.2],
    [-0.58, 2.15, 0.15, 0.18],
  ];
  foliageOffsets.forEach(([fx, fy, fz, fr], idx) => {
    const tuftGeo = new THREE.IcosahedronGeometry(fr, 1);
    const tPos = tuftGeo.attributes.position;
    for (let i = 0; i < tPos.count; i++) {
      const vx = tPos.getX(i);
      const vy = tPos.getY(i);
      const vz = tPos.getZ(i);
      const n = 1 + Math.sin(vx * 18 + idx) * 0.22;
      tPos.setXYZ(i, vx * n, vy * 0.65 * n, vz * n);
    }
    tuftGeo.computeVertexNormals();
    const tuft = new THREE.Mesh(tuftGeo, mossMat);
    tuft.position.set(fx, fy, fz);
    karstGroup.add(tuft);
  });

  // Secondary Sea Arch Pillar & Organic Curved Limestone Vault
  const archPillarGeo = createSculptedKarstGeometry(0.36, 0.25, 2.5, 2.15, 5.4);
  const rArch = new THREE.Mesh(archPillarGeo, rockMat);
  rArch.position.set(-0.62, 1.25, 0.16);
  rArch.castShadow = true;
  karstGroup.add(rArch);

  const archCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.6, 2.18, 0.16),
    new THREE.Vector3(-0.42, 2.52, 0.12),
    new THREE.Vector3(-0.18, 2.48, 0.06),
    new THREE.Vector3(0.02, 2.25, 0.0),
  ]);
  const archVaultGeo = new THREE.TubeGeometry(archCurve, 12, 0.17, 9, false);
  const aPos = archVaultGeo.attributes.position;
  for (let i = 0; i < aPos.count; i++) {
    const ax = aPos.getX(i);
    const ay = aPos.getY(i);
    const az = aPos.getZ(i);
    const crag = Math.sin(ax * 19 + ay * 13) * 0.032;
    aPos.setXYZ(i, ax + crag, ay + crag * 0.7, az + crag);
  }
  archVaultGeo.computeVertexNormals();
  const archVault = new THREE.Mesh(archVaultGeo, rockMat);
  karstGroup.add(archVault);

  // Subtle Waterline Foam Collar around karst base
  const karstFoamMat = new THREE.MeshBasicMaterial({
    color: "#e0f7fa",
    transparent: true,
    opacity: 0.28,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const mainFoam = new THREE.Mesh(new THREE.RingGeometry(0.46, 0.62, 20), karstFoamMat);
  mainFoam.rotation.x = -Math.PI * 0.5;
  mainFoam.position.set(0, 3.41, 0);
  karstGroup.add(mainFoam);

  const archFoam = new THREE.Mesh(new THREE.RingGeometry(0.2, 0.32, 16), karstFoamMat);
  archFoam.rotation.x = -Math.PI * 0.5;
  archFoam.position.set(-0.62, 3.41, 0.16);
  karstGroup.add(archFoam);

  // --- DETAILED SPANISH-COLONIAL PAROLA (LIGHTHOUSE) ---
  const parolaMat = new THREE.MeshStandardMaterial({
    map: coralStoneTexture,
    roughness: 0.68,
  });
  const domeMat = new THREE.MeshStandardMaterial({ color: "#991b1b", roughness: 0.36 });
  const ironMat = new THREE.MeshStandardMaterial({ color: "#0f172a", roughness: 0.42, metalness: 0.65 });
  const doorWoodMat = new THREE.MeshStandardMaterial({ color: "#451a03", roughness: 0.75 });
  const brassLensMat = new THREE.MeshStandardMaterial({
    color: "#fef08a",
    emissive: "#f59e0b",
    emissiveIntensity: 1.4,
    metalness: 0.7,
    roughness: 0.2,
  });

  // Octagonal stepped coral stone plinth
  const plinthBase = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.39, 0.18, 8), parolaMat);
  plinthBase.position.set(0.04, 4.46, -0.04);
  karstGroup.add(plinthBase);

  const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.31, 1.25, 8), parolaMat);
  tower.position.set(0.04, 5.1, -0.04);
  tower.castShadow = true;
  karstGroup.add(tower);

  // Arched wooden doorway at tower base + narrow slit windows
  const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.22, 0.06), doorWoodMat);
  doorFrame.position.set(0.04, 4.66, 0.25);
  karstGroup.add(doorFrame);

  [4.95, 5.32].forEach((wy) => {
    const win = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.11, 0.04), ironMat);
    win.position.set(0.04, wy, 0.22);
    karstGroup.add(win);
  });

  // Corbelled Stone Gallery & Full Iron Watch Balustrade
  const corbel = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.21, 0.1, 8), parolaMat);
  corbel.position.set(0.04, 5.72, -0.04);
  karstGroup.add(corbel);

  const gallery = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.05, 12), ironMat);
  gallery.position.set(0.04, 5.79, -0.04);
  karstGroup.add(gallery);

  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.16, 6), ironMat);
    post.position.set(0.04 + Math.cos(a) * 0.31, 5.89, -0.04 + Math.sin(a) * 0.31);
    karstGroup.add(post);
  }
  const galleryRail = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.01, 6, 16), ironMat);
  galleryRail.rotation.x = Math.PI * 0.5;
  galleryRail.position.set(0.04, 5.96, -0.04);
  karstGroup.add(galleryRail);

  // Glazed Lantern Room housing Tiered Glowing Fresnel Lens
  const lanternGlassMat = new THREE.MeshStandardMaterial({
    color: "#e0f2fe",
    transparent: true,
    opacity: 0.42,
    roughness: 0.08,
    metalness: 0.65,
  });
  const lanternRoom = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.3, 8), lanternGlassMat);
  lanternRoom.position.set(0.04, 5.96, -0.04);
  karstGroup.add(lanternRoom);

  const fresnelCore = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.18, 10), brassLensMat);
  fresnelCore.position.set(0.04, 5.96, -0.04);
  karstGroup.add(fresnelCore);

  const domeRoof = new THREE.Mesh(
    new THREE.SphereGeometry(0.21, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.5),
    domeMat
  );
  domeRoof.position.set(0.04, 6.11, -0.04);
  karstGroup.add(domeRoof);

  const lightningRod = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.008, 0.18, 6), ironMat);
  lightningRod.position.set(0.04, 6.36, -0.04);
  karstGroup.add(lightningRod);

  // Rotating Volumetric Light Beam
  const beamGeo = new THREE.ConeGeometry(0.65, 3.6, 16, 1, true);
  beamGeo.translate(0, 1.8, 0);
  beamGeo.rotateX(Math.PI * 0.5);

  const beamMat = new THREE.MeshBasicMaterial({
    color: "#fef08a",
    transparent: true,
    opacity: 0.26,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const lightBeam = new THREE.Mesh(beamGeo, beamMat);
  lightBeam.position.set(0.04, 5.96, -0.04);
  karstGroup.add(lightBeam);

  return { lightBeam, beamMat, coralStoneTexture };
}

/**
 * Builds the Offshore Stilt Fisherman's Hut ("Bahay Kubo sa Laot")
 * with diagonal bamboo cross-bracing, individual slatted bamboo deck, woven sawali walls,
 * layered pawid nipa roof with rafters, real runged bamboo ladder, and sculpted baroto canoe.
 */
export function buildStiltHut(scene: THREE.Scene): THREE.Group {
  const stiltHutGroup = new THREE.Group();
  stiltHutGroup.position.set(2.4, 3.42, 1.4);
  scene.add(stiltHutGroup);

  const nipaThatchTexture = createNipaThatchTexture();
  const sawaliTexture = createSawaliWeaveTexture();

  const hutBambooMat = new THREE.MeshStandardMaterial({ color: "#ca8a04", roughness: 0.62 });
  const hutThatchMat = new THREE.MeshStandardMaterial({
    map: nipaThatchTexture,
    roughness: 0.94,
    side: THREE.DoubleSide,
  });
  const sawaliMat = new THREE.MeshStandardMaterial({ map: sawaliTexture, roughness: 0.82 });
  const rattanMat = new THREE.MeshStandardMaterial({ color: "#78350f", roughness: 0.82 });
  const hutAlgaeMat = new THREE.MeshStandardMaterial({ color: "#14532d", roughness: 0.9 });
  const foamMat = new THREE.MeshBasicMaterial({
    color: "#e0f7fa",
    transparent: true,
    opacity: 0.25,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  // Tall bamboo stilts with waterline algae collars & surface foam rings
  for (let hx = -0.32; hx <= 0.32; hx += 0.64) {
    for (let hz = -0.26; hz <= 0.26; hz += 0.52) {
      const pStilt = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.036, 3.6, 8), hutBambooMat);
      pStilt.position.set(hx, -1.8, hz);
      stiltHutGroup.add(pStilt);

      const pAlgae = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.65, 8), hutAlgaeMat);
      pAlgae.position.set(hx, -0.3, hz);
      stiltHutGroup.add(pAlgae);

      const sFoam = new THREE.Mesh(new THREE.RingGeometry(0.038, 0.068, 12), foamMat);
      sFoam.rotation.x = -Math.PI * 0.5;
      sFoam.position.set(hx, 0.005, hz);
      stiltHutGroup.add(sFoam);
    }
  }

  // Diagonal bamboo cross-braces under deck
  [-0.26, 0.26].forEach((bz) => {
    const brace = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.72, 6), hutBambooMat);
    brace.position.set(0, -0.15, bz);
    brace.rotation.z = 1.15;
    stiltHutGroup.add(brace);
  });

  // Individual Slatted Bamboo Floor Deck
  for (let dz = -0.34; dz <= 0.34; dz += 0.068) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.025, 0.05), hutBambooMat);
    slat.position.set(0, 0.03, dz);
    stiltHutGroup.add(slat);
  }

  // Woven Sawali Living Quarters with Bamboo Corner Trim
  const hutWalls = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.44, 0.54), sawaliMat);
  hutWalls.position.set(0, 0.26, 0);
  hutWalls.castShadow = true;
  stiltHutGroup.add(hutWalls);

  // Layered Pawid Nipa Thatch Roof + Exposed Rafters & Ridge Pole
  const lowerHutThatch = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.68, 0.28, 4, 1), hutThatchMat);
  lowerHutThatch.position.set(0, 0.61, 0);
  lowerHutThatch.rotation.y = Math.PI * 0.25;
  lowerHutThatch.castShadow = true;
  stiltHutGroup.add(lowerHutThatch);

  const upperHutThatch = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.3, 4), hutThatchMat);
  upperHutThatch.position.set(0, 0.88, 0);
  upperHutThatch.rotation.y = Math.PI * 0.25;
  upperHutThatch.castShadow = true;
  stiltHutGroup.add(upperHutThatch);

  const palupoRidge = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.18, 6), hutBambooMat);
  palupoRidge.rotation.z = Math.PI * 0.5;
  palupoRidge.position.set(0, 1.03, 0);
  stiltHutGroup.add(palupoRidge);

  // Propped Open Sawali Window Shutter with Tukod Bamboo Stick
  const windowAwning = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.018, 0.18), hutThatchMat);
  windowAwning.position.set(0, 0.42, 0.34);
  windowAwning.rotation.x = -0.45;
  stiltHutGroup.add(windowAwning);

  const tukodStick = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.22, 5), hutBambooMat);
  tukodStick.position.set(0.08, 0.31, 0.35);
  tukodStick.rotation.x = 0.55;
  stiltHutGroup.add(tukodStick);

  // Woven Rattan Fish Trap (Bubo)
  const buboTrap = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.065, 0.18, 6), rattanMat);
  buboTrap.position.set(0.36, -0.15, 0.2);
  stiltHutGroup.add(buboTrap);

  // Real Runged Bamboo Access Ladder (2 rails + 6 rungs instead of flat brown rectangle!)
  const ladderGroup = new THREE.Group();
  ladderGroup.position.set(-0.36, -0.22, 0.28);
  ladderGroup.rotation.x = 0.22;
  stiltHutGroup.add(ladderGroup);

  [-0.05, 0.05].forEach((rx) => {
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.58, 6), hutBambooMat);
    rail.position.set(rx, 0, 0);
    ladderGroup.add(rail);
  });
  for (let ry = -0.22; ry <= 0.22; ry += 0.088) {
    const rung = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.11, 6), hutBambooMat);
    rung.rotation.z = Math.PI * 0.5;
    rung.position.set(0, ry, 0);
    ladderGroup.add(rung);
  }

  // Carved Dugout Canoe (Baroto) moored alongside
  const barotoGeo = createDugoutHullGeometry(0.68, 0.055, 0.07, 0.04, 0.03);
  const barotoHull = new THREE.Mesh(
    barotoGeo,
    new THREE.MeshStandardMaterial({ color: "#78350f", roughness: 0.6, side: THREE.DoubleSide })
  );
  barotoHull.position.set(-0.5, 0.01, 0.38);
  barotoHull.rotation.y = 0.35;
  stiltHutGroup.add(barotoHull);

  // Hanging Warm Evening Lantern
  const hutLantern = new THREE.Mesh(
    new THREE.SphereGeometry(0.034, 8, 8),
    new THREE.MeshStandardMaterial({
      color: "#fbbf24",
      emissive: "#f59e0b",
      emissiveIntensity: 0.9,
    })
  );
  hutLantern.position.set(0.28, 0.46, 0.3);
  stiltHutGroup.add(hutLantern);

  return stiltHutGroup;
}

/**
 * Builds the White Sand Sandbar Islet with natural shoreline foam rim,
 * leaning seamless curved coconut palms, and weathered driftwood.
 */
export function buildSandbarAndPalms(
  scene: THREE.Scene,
  seabedMat: THREE.MeshStandardMaterial,
  palmBarkMat: THREE.Material,
  palmFrondMat: THREE.Material,
  palmCoconutMat: THREE.Material,
  allPalmFronds: THREE.Mesh[]
): THREE.Group {
  const sandbarGroup = new THREE.Group();
  sandbarGroup.position.set(3.5, 3.4, 0.55);
  scene.add(sandbarGroup);

  const sandGeo = new THREE.SphereGeometry(0.76, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.46);
  const sPos = sandGeo.attributes.position;
  for (let i = 0; i < sPos.count; i++) {
    const sx = sPos.getX(i);
    const sz = sPos.getZ(i);
    const n = 1 + Math.sin(sx * 4.5 + sz * 3.8) * 0.08;
    sPos.setX(i, sx * n);
    sPos.setZ(i, sz * n);
  }
  sandGeo.computeVertexNormals();

  const sandMound = new THREE.Mesh(sandGeo, seabedMat);
  sandMound.scale.set(1.16, 0.22, 0.8);
  sandMound.position.y = -0.05;
  sandMound.receiveShadow = true;
  sandbarGroup.add(sandMound);

  // Subtle shoreline sea foam rim around sandbar
  const shoreFoamMat = new THREE.MeshBasicMaterial({
    color: "#e0f7fa",
    transparent: true,
    opacity: 0.26,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const shoreFoam = new THREE.Mesh(new THREE.RingGeometry(0.74, 0.88, 28), shoreFoamMat);
  shoreFoam.rotation.x = -Math.PI * 0.5;
  shoreFoam.scale.set(1.16, 0.8, 1.0);
  shoreFoam.position.y = 0.012;
  sandbarGroup.add(shoreFoam);

  const sandbarPalm1Data = createRealisticPalmTree(
    1.75,
    -0.42,
    0.24,
    palmBarkMat,
    palmFrondMat,
    palmCoconutMat
  );
  sandbarPalm1Data.group.position.set(-0.16, 0.04, 0);
  sandbarGroup.add(sandbarPalm1Data.group);
  allPalmFronds.push(...sandbarPalm1Data.fronds);

  const sandbarPalm2Data = createRealisticPalmTree(
    1.38,
    0.38,
    -0.26,
    palmBarkMat,
    palmFrondMat,
    palmCoconutMat
  );
  sandbarPalm2Data.group.position.set(0.24, 0.04, -0.1);
  sandbarGroup.add(sandbarPalm2Data.group);
  allPalmFronds.push(...sandbarPalm2Data.fronds);

  const driftwoodLog = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.48, 7), palmBarkMat);
  driftwoodLog.rotation.x = Math.PI * 0.5;
  driftwoodLog.rotation.y = 0.42;
  driftwoodLog.position.set(0.02, 0.035, 0.16);
  sandbarGroup.add(driftwoodLog);

  return sandbarGroup;
}
