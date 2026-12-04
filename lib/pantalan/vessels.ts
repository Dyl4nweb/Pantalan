import * as THREE from "three";
import { createDugoutHullGeometry, createLoftedHullGeometry, HullStation } from "./geometryHelpers";

export interface RoRoFerryResult {
  group: THREE.Group;
  radarScanner: THREE.Mesh;
}

export interface BangkaResult {
  group: THREE.Group;
  propeller: THREE.Group;
}

export interface ParawResult {
  group: THREE.Group;
  sailMesh: THREE.Mesh;
}

/**
 * Builds the Flagship Philippine Inter-Island Ro-Ro Ferry (M/V PANTALAN EXPRESS)
 * with a sculpted multi-station lofted hull, bulbous bow, open recessed car deck
 * with parked vehicles, forward-raked bridge, lifeboats on davits, and waterline foam.
 */
export function buildRoRoFerry(
  ferryTexture: THREE.CanvasTexture,
  ropeMat: THREE.Material
): RoRoFerryResult {
  const roroGroup = new THREE.Group();
  roroGroup.position.set(-0.95, 3.42, -0.3);

  const hullAntiFoulingMat = new THREE.MeshStandardMaterial({
    color: "#991b1b",
    roughness: 0.48,
    metalness: 0.08,
    side: THREE.DoubleSide,
  });
  const hullNavyMat = new THREE.MeshStandardMaterial({
    color: "#1e3a8a",
    roughness: 0.34,
    metalness: 0.18,
    side: THREE.DoubleSide,
  });
  const hullLiveryMat = new THREE.MeshStandardMaterial({
    map: ferryTexture,
    roughness: 0.34,
    metalness: 0.15,
  });
  const superstructureMat = new THREE.MeshStandardMaterial({
    color: "#f8fafc",
    roughness: 0.28,
  });
  const deckPlankMat = new THREE.MeshStandardMaterial({
    color: "#64748b",
    roughness: 0.78,
  });
  const darkAnchorMat = new THREE.MeshStandardMaterial({
    color: "#0f172a",
    metalness: 0.85,
    roughness: 0.35,
  });
  const shipRailingMat = new THREE.MeshStandardMaterial({
    color: "#e2e8f0",
    metalness: 0.85,
    roughness: 0.2,
  });
  const lifebuoyOrangeMat = new THREE.MeshStandardMaterial({
    color: "#ea580c",
    roughness: 0.34,
  });
  const funnelBandMat = new THREE.MeshStandardMaterial({
    color: "#1e3a8a",
    roughness: 0.35,
  });
  const funnelGoldMat = new THREE.MeshStandardMaterial({
    color: "#eab308",
    roughness: 0.35,
  });
  const bridgeGlassMat = new THREE.MeshStandardMaterial({
    color: "#0369a1",
    metalness: 0.88,
    roughness: 0.08,
    transparent: true,
    opacity: 0.88,
  });
  const navLightGreenMat = new THREE.MeshStandardMaterial({
    color: "#10b981",
    emissive: "#059669",
    emissiveIntensity: 0.9,
  });
  const navLightRedMat = new THREE.MeshStandardMaterial({
    color: "#ef4444",
    emissive: "#dc2626",
    emissiveIntensity: 0.9,
  });
  const navLightWhiteMat = new THREE.MeshStandardMaterial({
    color: "#f8fafc",
    emissive: "#ffffff",
    emissiveIntensity: 0.9,
  });

  // --- A. SCULPTED LOFTED NAVAL HULL (Red Lower Hull + Royal Navy/White Sheer) ---
  const lowerHullStations: HullStation[] = [
    { z: -1.72, halfBeam: 0.54, keelY: -0.15, sheerY: 0.02, chineRatio: 0.82 },
    { z: -1.1, halfBeam: 0.61, keelY: -0.19, sheerY: 0.02, chineRatio: 0.85 },
    { z: 0.0, halfBeam: 0.62, keelY: -0.2, sheerY: 0.02, chineRatio: 0.85 },
    { z: 1.0, halfBeam: 0.56, keelY: -0.19, sheerY: 0.02, chineRatio: 0.7 },
    { z: 1.58, halfBeam: 0.32, keelY: -0.17, sheerY: 0.02, chineRatio: 0.42 },
    { z: 1.98, halfBeam: 0.08, keelY: -0.14, sheerY: 0.02, chineRatio: 0.18 },
    { z: 2.18, halfBeam: 0.015, keelY: -0.06, sheerY: 0.02, chineRatio: 0.05 },
  ];
  const redLowerHull = new THREE.Mesh(createLoftedHullGeometry(lowerHullStations, 10), hullAntiFoulingMat);
  roroGroup.add(redLowerHull);

  // Bulbous Bow protruding smoothly under the forefoot
  const bulbousBow = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 12), hullAntiFoulingMat);
  bulbousBow.scale.set(0.85, 0.95, 2.35);
  bulbousBow.position.set(0, -0.12, 2.16);
  roroGroup.add(bulbousBow);

  // Upper Boot-Top Hull with flared bow sheer curvature
  const upperHullStations: HullStation[] = [
    { z: -1.74, halfBeam: 0.56, keelY: 0.01, sheerY: 0.25, chineRatio: 0.86 },
    { z: -1.1, halfBeam: 0.63, keelY: 0.01, sheerY: 0.25, chineRatio: 0.88 },
    { z: 0.0, halfBeam: 0.64, keelY: 0.01, sheerY: 0.25, chineRatio: 0.88 },
    { z: 1.0, halfBeam: 0.58, keelY: 0.01, sheerY: 0.26, chineRatio: 0.72 },
    { z: 1.6, halfBeam: 0.36, keelY: 0.01, sheerY: 0.29, chineRatio: 0.48 },
    { z: 2.02, halfBeam: 0.13, keelY: 0.01, sheerY: 0.33, chineRatio: 0.25 },
    { z: 2.28, halfBeam: 0.018, keelY: 0.01, sheerY: 0.36, chineRatio: 0.08 },
  ];
  const navyUpperHull = new THREE.Mesh(createLoftedHullGeometry(upperHullStations, 10), hullNavyMat);
  roroGroup.add(navyUpperHull);

  // Port & Starboard Livery Nameplates ("M/V PANTALAN EXPRESS") cleanly fitted along midbody
  [-0.642, 0.642].forEach((sx) => {
    const hullPanel = new THREE.Mesh(new THREE.PlaneGeometry(2.35, 0.21), hullLiveryMat);
    hullPanel.position.set(sx, 0.145, -0.2);
    hullPanel.rotation.y = sx > 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
    roroGroup.add(hullPanel);
  });

  // Forecastle raised bow bulwark rail & anchor windlass capstans
  const foreRailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.56, 0.32, 1.08),
    new THREE.Vector3(-0.34, 0.36, 1.65),
    new THREE.Vector3(0, 0.42, 2.24),
    new THREE.Vector3(0.34, 0.36, 1.65),
    new THREE.Vector3(0.56, 0.32, 1.08),
  ]);
  const foreRail = new THREE.Mesh(new THREE.TubeGeometry(foreRailCurve, 18, 0.011, 6, false), shipRailingMat);
  roroGroup.add(foreRail);

  const windlass = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.08, 10), darkAnchorMat);
  windlass.position.set(0, 0.33, 1.84);
  roroGroup.add(windlass);

  // Bow Anchors & Hawseholes in recessed anchor pockets
  [-0.42, 0.42].forEach((ax) => {
    const hawseHole = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.014, 6, 12), darkAnchorMat);
    hawseHole.position.set(ax, 0.19, 1.62);
    hawseHole.rotation.y = ax > 0 ? 0.55 : -0.55;
    roroGroup.add(hawseHole);

    const anchorFluke = new THREE.Mesh(new THREE.TorusGeometry(0.064, 0.016, 6, 10, Math.PI), darkAnchorMat);
    anchorFluke.rotation.z = Math.PI;
    anchorFluke.rotation.y = ax > 0 ? 0.45 : -0.45;
    anchorFluke.position.set(ax * 1.06, 0.08, 1.62);
    roroGroup.add(anchorFluke);

    const anchorShank = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.15, 6), darkAnchorMat);
    anchorShank.position.set(ax * 1.06, 0.13, 1.62);
    roroGroup.add(anchorShank);
  });

  // Heavy black rubber rub-fender strake along hull sheer
  [-0.635, 0.635].forEach((rx) => {
    const rubRail = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 2.75, 8), darkAnchorMat);
    rubRail.rotation.x = Math.PI * 0.5;
    rubRail.position.set(rx, 0.23, -0.3);
    roroGroup.add(rubRail);
  });

  // --- B. OPEN RECESSED VEHICLE CAR DECK & STERN RAMP ---
  const carDeckFloor = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.02, 2.6), deckPlankMat);
  carDeckFloor.position.set(0, 0.25, -0.4);
  roroGroup.add(carDeckFloor);

  // Open side bulwarks with mooring openings (instead of solid sealed box)
  [-0.57, 0.57].forEach((bx) => {
    for (let pz = -1.55; pz <= 0.85; pz += 0.6) {
      const stanchion = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.24, 0.18), superstructureMat);
      stanchion.position.set(bx, 0.36, pz);
      roroGroup.add(stanchion);
    }
    const upperHeader = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.06, 2.75), superstructureMat);
    upperHeader.position.set(bx, 0.46, -0.32);
    roroGroup.add(upperHeader);
  });

  // Miniature parked vehicles visible inside the shadowed vehicle car deck
  const vanColors = ["#0284c7", "#f59e0b", "#e11d48"];
  [-0.26, 0.24].forEach((vx, idx) => {
    const vanGroup = new THREE.Group();
    vanGroup.position.set(vx, 0.29, -1.05 + idx * 0.55);

    const vBody = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.14, 0.48),
      new THREE.MeshStandardMaterial({ color: vanColors[idx], roughness: 0.35 })
    );
    vBody.position.y = 0.07;
    vanGroup.add(vBody);

    const vCab = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 0.08, 0.32),
      new THREE.MeshStandardMaterial({ color: "#f8fafc", roughness: 0.3 })
    );
    vCab.position.set(0, 0.15, -0.02);
    vanGroup.add(vCab);

    roroGroup.add(vanGroup);
  });

  // Warm interior overhead car-deck lights
  const deckGlowMat = new THREE.MeshStandardMaterial({
    color: "#fef08a",
    emissive: "#f59e0b",
    emissiveIntensity: 1.1,
  });
  [-0.95, -0.35].forEach((lz) => {
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.02, 0.06), deckGlowMat);
    lamp.position.set(0, 0.47, lz);
    roroGroup.add(lamp);
  });

  // Heavy Ribbed Steel Vehicle Stern Ramp lowered onto wharf apron
  const rampMat = new THREE.MeshStandardMaterial({
    color: "#475569",
    metalness: 0.82,
    roughness: 0.44,
  });
  const rampGroup = new THREE.Group();
  rampGroup.position.set(0, 0.14, -2.02);
  rampGroup.rotation.x = 0.22;
  roroGroup.add(rampGroup);

  const rampBase = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.036, 0.84), rampMat);
  rampGroup.add(rampBase);

  // Steel traction ribs & side hinge rails on stern ramp
  for (let rz = -0.34; rz <= 0.34; rz += 0.11) {
    const cleat = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.012, 0.02), darkAnchorMat);
    cleat.position.set(0, 0.022, rz);
    rampGroup.add(cleat);
  }
  [-0.43, 0.43].forEach((rx) => {
    const sideCurb = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.07, 0.84), funnelGoldMat);
    sideCurb.position.set(rx, 0.03, 0);
    rampGroup.add(sideCurb);
  });

  [-0.38, 0.38].forEach((px) => {
    const piston = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.56, 6), shipRailingMat);
    piston.position.set(px, 0.38, -1.72);
    piston.rotation.x = -0.42;
    roroGroup.add(piston);
  });

  // --- C. MAIN PASSENGER SALOON DECK (with Curved Streamlined Bow Fairing) ---
  const passengerCabin = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.34, 2.55), hullLiveryMat);
  passengerCabin.position.set(0, 0.65, -0.18);
  roroGroup.add(passengerCabin);

  // Curved semi-cylindrical streamlined forward cabin wall
  const cabinFrontCurve = new THREE.Mesh(
    new THREE.CylinderGeometry(0.58, 0.58, 0.34, 16, 1, false, -Math.PI * 0.5, Math.PI),
    superstructureMat
  );
  cabinFrontCurve.scale.set(1.0, 1.0, 0.45);
  cabinFrontCurve.position.set(0, 0.65, 1.08);
  roroGroup.add(cabinFrontCurve);

  // Life Raft Canister Racks
  [-0.61, 0.61].forEach((lx) => {
    [-0.7, -0.25, 0.2].forEach((lz) => {
      const canister = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.15, 10), superstructureMat);
      canister.rotation.x = Math.PI * 0.5;
      canister.position.set(lx, 0.58, lz);
      roroGroup.add(canister);

      const rackStrap = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.006, 4, 10), shipRailingMat);
      rackStrap.rotation.x = Math.PI * 0.5;
      rackStrap.position.set(lx, 0.58, lz);
      roroGroup.add(rackStrap);
    });
  });

  // --- D. UPPER PROMENADE DECK, LIFEBOATS ON DAVITS & EXTERIOR STAIRS ---
  const promenadeDeck = new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.04, 2.62), deckPlankMat);
  promenadeDeck.position.set(0, 0.84, -0.14);
  roroGroup.add(promenadeDeck);

  [-0.56, 0.56].forEach((rx) => {
    for (let pz = -1.35; pz <= 1.1; pz += 0.4) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.17, 6), shipRailingMat);
      post.position.set(rx, 0.94, pz);
      roroGroup.add(post);
    }
    const topRail = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 2.52, 8), shipRailingMat);
    topRail.rotation.x = Math.PI * 0.5;
    topRail.position.set(rx, 1.02, -0.12);
    roroGroup.add(topRail);

    const midRail = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 2.52, 8), shipRailingMat);
    midRail.rotation.x = Math.PI * 0.5;
    midRail.position.set(rx, 0.94, -0.12);
    roroGroup.add(midRail);
  });

  // Twin Orange Enclosed Lifeboats suspended on side davits
  const lifeboatHullGeo = createDugoutHullGeometry(0.46, 0.085, 0.09, 0.02, 0.02);
  [-0.6, 0.6].forEach((lx) => {
    const lbGroup = new THREE.Group();
    lbGroup.position.set(lx, 0.92, -0.58);

    const lbHull = new THREE.Mesh(lifeboatHullGeo, lifebuoyOrangeMat);
    lbGroup.add(lbHull);

    const lbCanopy = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), superstructureMat);
    lbCanopy.scale.set(0.95, 0.65, 2.2);
    lbCanopy.position.y = 0.045;
    lbGroup.add(lbCanopy);

    // Davit arms
    [-0.14, 0.14].forEach((dz) => {
      const davit = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.12, 0.02), shipRailingMat);
      davit.position.set(lx > 0 ? -0.04 : 0.04, 0.02, dz);
      lbGroup.add(davit);
    });

    roroGroup.add(lbGroup);
  });

  // Exterior Companionway Stairs connecting decks
  [-0.53, 0.53].forEach((sx) => {
    const stair = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.025, 0.38), shipRailingMat);
    stair.position.set(sx, 0.66, -1.25);
    stair.rotation.x = 0.72;
    roroGroup.add(stair);
  });

  const benchWoodMat = new THREE.MeshStandardMaterial({ color: "#b45309", roughness: 0.65 });
  [-0.3, 0.3].forEach((bx) => {
    const bench = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.055, 0.42), benchWoodMat);
    bench.position.set(bx, 0.89, -0.6);
    roroGroup.add(bench);
  });

  [-0.57, 0.57].forEach((bx) => {
    [-0.15, 0.5].forEach((bz) => {
      const buoy = new THREE.Mesh(new THREE.TorusGeometry(0.048, 0.015, 6, 14), lifebuoyOrangeMat);
      buoy.position.set(bx, 0.95, bz);
      buoy.rotation.y = Math.PI * 0.5;
      roroGroup.add(buoy);
    });
  });

  // --- E. FORWARD-RAKED COMMAND NAVIGATION BRIDGE & BRIDGE WINGS ---
  const bridgeHouse = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.3, 0.76), superstructureMat);
  bridgeHouse.position.set(0, 1.01, 0.68);
  roroGroup.add(bridgeHouse);

  // Raked forward-angled pilot house window visor
  const rakedFront = new THREE.Mesh(new THREE.BoxGeometry(0.97, 0.15, 0.14), bridgeGlassMat);
  rakedFront.position.set(0, 1.07, 1.04);
  rakedFront.rotation.x = 0.24;
  roroGroup.add(rakedFront);

  const sideBridgeGlass = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.13, 0.44), bridgeGlassMat);
  sideBridgeGlass.position.set(0, 1.07, 0.82);
  roroGroup.add(sideBridgeGlass);

  const bridgeRoofVisor = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.03, 0.84), superstructureMat);
  bridgeRoofVisor.position.set(0, 1.17, 0.72);
  roroGroup.add(bridgeRoofVisor);

  [-0.66, 0.66].forEach((wx) => {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.03, 0.28), deckPlankMat);
    wing.position.set(wx, 0.94, 0.86);
    roroGroup.add(wing);

    const dodger = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.14, 0.025), superstructureMat);
    dodger.position.set(wx, 1.02, 0.99);
    roroGroup.add(dodger);

    const searchLight = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.04, 8), shipRailingMat);
    searchLight.rotation.x = Math.PI * 0.4;
    searchLight.position.set(wx > 0 ? wx + 0.12 : wx - 0.12, 1.1, 0.88);
    roroGroup.add(searchLight);
  });

  // --- F. RADAR MAST, SENSORS & NAVIGATION LIGHTS ---
  const mainMast = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.028, 0.65, 8), superstructureMat);
  mainMast.position.set(0, 1.48, 0.65);
  roroGroup.add(mainMast);

  const mastCrossbar = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.44, 8), superstructureMat);
  mastCrossbar.rotation.z = Math.PI * 0.5;
  mastCrossbar.position.set(0, 1.65, 0.65);
  roroGroup.add(mastCrossbar);

  const ferryRadarScanner = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.022, 0.032), shipRailingMat);
  ferryRadarScanner.position.set(0, 1.82, 0.65);
  roroGroup.add(ferryRadarScanner);

  const greenLight = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 8), navLightGreenMat);
  greenLight.position.set(0.22, 1.65, 0.65);
  roroGroup.add(greenLight);

  const redLight = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 8), navLightRedMat);
  redLight.position.set(-0.22, 1.65, 0.65);
  roroGroup.add(redLight);

  const whiteMastLight = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 8), navLightWhiteMat);
  whiteMastLight.position.set(0, 1.84, 0.65);
  roroGroup.add(whiteMastLight);

  [-0.1, 0.1].forEach((ax) => {
    const whip = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.45, 6), shipRailingMat);
    whip.position.set(ax, 1.35, 0.4);
    whip.rotation.x = -0.15;
    roroGroup.add(whip);
  });

  // --- G. DUAL TAPERED ELLIPTICAL FUNNELS WITH EXHAUST PIPES ---
  [-0.24, 0.24].forEach((fx) => {
    const funnel = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.115, 0.48, 14), superstructureMat);
    funnel.scale.set(0.75, 1.0, 1.35);
    funnel.position.set(fx, 1.08, -0.35);
    funnel.rotation.x = -0.18;
    roroGroup.add(funnel);

    const fBand = new THREE.Mesh(new THREE.CylinderGeometry(0.086, 0.095, 0.14, 14), funnelBandMat);
    fBand.scale.set(0.75, 1.0, 1.35);
    fBand.position.set(fx, 1.12, -0.35);
    fBand.rotation.x = -0.18;
    roroGroup.add(fBand);

    const fGold = new THREE.Mesh(new THREE.CylinderGeometry(0.087, 0.09, 0.035, 14), funnelGoldMat);
    fGold.scale.set(0.75, 1.0, 1.35);
    fGold.position.set(fx, 1.19, -0.37);
    fGold.rotation.x = -0.18;
    roroGroup.add(fGold);

    const fCap = new THREE.Mesh(new THREE.CylinderGeometry(0.084, 0.084, 0.04, 14), darkAnchorMat);
    fCap.scale.set(0.75, 1.0, 1.35);
    fCap.position.set(fx, 1.31, -0.4);
    fCap.rotation.x = -0.18;
    roroGroup.add(fCap);

    // Exhaust stack pipes
    [-0.025, 0.025].forEach((ez) => {
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.08, 8), shipRailingMat);
      pipe.position.set(fx, 1.35, -0.4 + ez);
      pipe.rotation.x = -0.18;
      roroGroup.add(pipe);
    });
  });

  // --- H. PHYSICAL BRAIDED MOORING LINES ---
  const bowLineCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.42, 0.25, 1.38),
    new THREE.Vector3(-0.58, 0.16, 1.2),
    new THREE.Vector3(-0.74, 0.14, 1.02),
  ]);
  const bowLine = new THREE.Mesh(new THREE.TubeGeometry(bowLineCurve, 8, 0.008, 5, false), ropeMat);
  roroGroup.add(bowLine);

  const sternLineCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.5, 0.24, -1.45),
    new THREE.Vector3(-0.62, 0.15, -1.3),
    new THREE.Vector3(-0.74, 0.14, -1.15),
  ]);
  const sternLine = new THREE.Mesh(new THREE.TubeGeometry(sternLineCurve, 8, 0.008, 5, false), ropeMat);
  roroGroup.add(sternLine);

  // Subtle Waterline Foam Ring hugging ship hull
  const shipFoamMat = new THREE.MeshBasicMaterial({
    color: "#e0f7fa",
    transparent: true,
    opacity: 0.22,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const shipFoamRing = new THREE.Mesh(new THREE.RingGeometry(0.68, 0.76, 28), shipFoamMat);
  shipFoamRing.rotation.x = -Math.PI * 0.5;
  shipFoamRing.scale.set(1.0, 2.75, 1.0);
  shipFoamRing.position.set(0, 0.005, 0.15);
  roroGroup.add(shipFoamRing);

  return { group: roroGroup, radarScanner: ferryRadarScanner };
}

/**
 * Builds a traditional Philippine Motorized Bangka (Pumpboat) with a sculpted double-ended
 * carved dugout hull, gracefully arched bamboo katig outriggers, 3-blade brass propeller, and canopy.
 */
export function buildBangka(hullColor: string, canopyColor: string): BangkaResult {
  const bGroup = new THREE.Group();

  const bHullMat = new THREE.MeshStandardMaterial({
    color: hullColor,
    roughness: 0.36,
    side: THREE.DoubleSide,
  });
  const bInteriorMat = new THREE.MeshStandardMaterial({
    color: "#92400e",
    roughness: 0.75,
    side: THREE.DoubleSide,
  });
  const bTrimMat = new THREE.MeshStandardMaterial({ color: "#f8fafc", roughness: 0.38 });
  const bBambooMat = new THREE.MeshStandardMaterial({ color: "#ca8a04", roughness: 0.58 });
  const bRattanMat = new THREE.MeshStandardMaterial({ color: "#78350f", roughness: 0.8 });
  const bCanopyMat = new THREE.MeshStandardMaterial({
    color: canopyColor,
    roughness: 0.52,
    side: THREE.DoubleSide,
  });
  const bEngineMat = new THREE.MeshStandardMaterial({ color: "#1e293b", metalness: 0.8, roughness: 0.4 });
  const bBrassMat = new THREE.MeshStandardMaterial({ color: "#eab308", metalness: 0.92, roughness: 0.18 });

  // Sculpted Double-Ended Carved Dugout Hull (with sweeping dulong bow!)
  const hullGeo = createDugoutHullGeometry(1.78, 0.115, 0.16, 0.12, 0.05);
  const mainHull = new THREE.Mesh(hullGeo, bHullMat);
  bGroup.add(mainHull);

  // Inner bilge deck & wooden passenger thwarts (Bangko)
  const bilgeFloor = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.014, 1.05), bInteriorMat);
  bilgeFloor.position.set(0, 0.015, -0.02);
  bGroup.add(bilgeFloor);

  [-0.3, 0.02, 0.32].forEach((tz) => {
    const thwart = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.016, 0.08), bInteriorMat);
    thwart.position.set(0, 0.065, tz);
    bGroup.add(thwart);
  });

  // Curved Gunwale Trim Rails along port & starboard edges
  [-1, 1].forEach((side) => {
    const gunwaleCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.01, 0.11, -0.84),
      new THREE.Vector3(side * 0.11, 0.075, -0.4),
      new THREE.Vector3(side * 0.115, 0.072, 0.05),
      new THREE.Vector3(side * 0.09, 0.09, 0.5),
      new THREE.Vector3(side * 0.008, 0.18, 0.86),
    ]);
    const gunwale = new THREE.Mesh(new THREE.TubeGeometry(gunwaleCurve, 14, 0.009, 6, false), bTrimMat);
    bGroup.add(gunwale);
  });

  // Arched Curved Bamboo Outriggers (Katig & Tarik)
  [-1, 1].forEach((side) => {
    const kx = side * 0.48;

    // Curved bamboo float (katig) sweeping upward at bow
    const floatCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(kx, -0.015, -0.74),
      new THREE.Vector3(kx, -0.022, -0.2),
      new THREE.Vector3(kx, -0.02, 0.35),
      new THREE.Vector3(kx, 0.045, 0.78),
    ]);
    const floatPipe = new THREE.Mesh(new THREE.TubeGeometry(floatCurve, 14, 0.026, 8, false), bBambooMat);
    bGroup.add(floatPipe);

    const floatTip = new THREE.Mesh(new THREE.ConeGeometry(0.026, 0.12, 8), bBambooMat);
    floatTip.rotation.x = -Math.PI * 0.42;
    floatTip.position.set(kx, 0.06, 0.83);
    bGroup.add(floatTip);

    // Gracefully arched cross-booms (tarik) curving outward & downward from gunwale to katig
    [-0.42, 0.04, 0.46].forEach((cz) => {
      const tarikCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0.078, cz),
        new THREE.Vector3(side * 0.24, 0.105, cz),
        new THREE.Vector3(side * 0.4, 0.06, cz),
        new THREE.Vector3(kx, -0.005, cz),
      ]);
      const spar = new THREE.Mesh(new THREE.TubeGeometry(tarikCurve, 10, 0.015, 6, false), bBambooMat);
      bGroup.add(spar);

      const lashing = new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.007, 4, 8), bRattanMat);
      lashing.position.set(kx, -0.01, cz);
      bGroup.add(lashing);
    });
  });

  // Inboard Pumpboat Diesel Motor, Drive Shaft & 3-Blade Skewed Brass Propeller
  const engineBlock = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.09, 0.12), bEngineMat);
  engineBlock.position.set(0, 0.07, -0.22);
  bGroup.add(engineBlock);

  const flywheel = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.025, 10), bEngineMat);
  flywheel.rotation.z = Math.PI * 0.5;
  flywheel.position.set(0.05, 0.07, -0.22);
  bGroup.add(flywheel);

  const driveShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.65, 6), bBrassMat);
  driveShaft.rotation.x = -0.32;
  driveShaft.position.set(0, -0.04, -0.56);
  bGroup.add(driveShaft);

  // 3-Blade Brass Propeller Group
  const propGroup = new THREE.Group();
  propGroup.position.set(0, -0.13, -0.84);
  const propHub = new THREE.Mesh(new THREE.SphereGeometry(0.015, 8, 6), bBrassMat);
  propGroup.add(propHub);
  for (let b = 0; b < 3; b++) {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.016, 0.005), bBrassMat);
    const angle = (b / 3) * Math.PI * 2;
    blade.position.set(Math.cos(angle) * 0.022, Math.sin(angle) * 0.022, 0);
    blade.rotation.z = angle;
    blade.rotation.y = 0.35;
    propGroup.add(blade);
  }
  bGroup.add(propGroup);

  const rudder = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.12, 0.09), bBambooMat);
  rudder.position.set(0, -0.04, -0.72);
  bGroup.add(rudder);

  // Arched Sun Canopy with Bamboo Hoops
  const canopy = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.18, 0.72, 12, 1, true, 0, Math.PI),
    bCanopyMat
  );
  canopy.rotation.z = Math.PI * 0.5;
  canopy.rotation.y = Math.PI * 0.5;
  canopy.position.set(0, 0.23, 0.08);
  bGroup.add(canopy);

  [-0.08, 0.08].forEach((cx) => {
    [-0.22, 0.38].forEach((cz) => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.19, 6), bBambooMat);
      post.position.set(cx, 0.16, cz);
      bGroup.add(post);
    });
  });

  return { group: bGroup, propeller: propGroup };
}

/**
 * Builds the Feathered V-Shaped Kelvin Foam Wake for cruising boats.
 */
export function createFoamWakeGroup(foamWakeTexture: THREE.CanvasTexture): THREE.Group {
  const wakeGroup = new THREE.Group();
  const wakeMat = new THREE.MeshBasicMaterial({
    map: foamWakeTexture,
    transparent: true,
    opacity: 0.78,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const wakeMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.58, 1.15), wakeMat);
  wakeMesh.rotation.x = -Math.PI * 0.5;
  wakeMesh.position.set(0, 0.012, -0.72);
  wakeGroup.add(wakeMesh);
  return wakeGroup;
}

/**
 * Builds the Traditional Philippine Sailing Paraw with carved dugout hull,
 * arched bamboo outriggers, bamboo rigging, and a 3D cambered billowing layag sail.
 */
export function buildSailingParaw(parawSailTexture: THREE.CanvasTexture): ParawResult {
  const parawGroup = new THREE.Group();
  parawGroup.position.set(3.6, 3.42, -0.45);
  parawGroup.rotation.y = -0.35;

  const parawHullMat = new THREE.MeshStandardMaterial({
    color: "#f8fafc",
    roughness: 0.34,
    side: THREE.DoubleSide,
  });
  const parawTrimMat = new THREE.MeshStandardMaterial({ color: "#0284c7", roughness: 0.38 });
  const parawBambooMat = new THREE.MeshStandardMaterial({ color: "#ca8a04", roughness: 0.6 });
  const parawRattanMat = new THREE.MeshStandardMaterial({ color: "#78350f", roughness: 0.8 });

  // Sculpted Double-Ended Baroto Hull
  const hullGeo = createDugoutHullGeometry(1.86, 0.095, 0.15, 0.12, 0.07);
  const parawHull = new THREE.Mesh(hullGeo, parawHullMat);
  parawGroup.add(parawHull);

  // Decorative blue gunwale stripe
  [-1, 1].forEach((side) => {
    const gunwaleCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.01, 0.12, -0.88),
      new THREE.Vector3(side * 0.092, 0.072, -0.35),
      new THREE.Vector3(side * 0.095, 0.07, 0.15),
      new THREE.Vector3(side * 0.01, 0.18, 0.89),
    ]);
    const gunwale = new THREE.Mesh(new THREE.TubeGeometry(gunwaleCurve, 12, 0.008, 6, false), parawTrimMat);
    parawGroup.add(gunwale);
  });

  // Arched Bamboo Outriggers (Katig & Tarik)
  [-1, 1].forEach((side) => {
    const kx = side * 0.54;
    const floatCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(kx, -0.015, -0.78),
      new THREE.Vector3(kx, -0.02, 0.0),
      new THREE.Vector3(kx, 0.045, 0.84),
    ]);
    const floatPipe = new THREE.Mesh(new THREE.TubeGeometry(floatCurve, 12, 0.023, 8, false), parawBambooMat);
    parawGroup.add(floatPipe);

    const floatTip = new THREE.Mesh(new THREE.ConeGeometry(0.023, 0.12, 8), parawBambooMat);
    floatTip.rotation.x = -Math.PI * 0.42;
    floatTip.position.set(kx, 0.06, 0.89);
    parawGroup.add(floatTip);

    [-0.42, 0.04, 0.48].forEach((cz) => {
      const tarikCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0.075, cz),
        new THREE.Vector3(side * 0.28, 0.105, cz),
        new THREE.Vector3(kx, -0.005, cz),
      ]);
      const spar = new THREE.Mesh(new THREE.TubeGeometry(tarikCurve, 8, 0.014, 6, false), parawBambooMat);
      parawGroup.add(spar);

      const lashing = new THREE.Mesh(new THREE.TorusGeometry(0.026, 0.007, 4, 8), parawRattanMat);
      lashing.position.set(kx, -0.01, cz);
      parawGroup.add(lashing);
    });
  });

  // Tall Bamboo Mast, Boom & Shroud Stays
  const parawMast = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.017, 1.4, 8), parawBambooMat);
  parawMast.position.set(0, 0.72, 0.15);
  parawGroup.add(parawMast);

  const parawBoom = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.01, 0.98, 6), parawBambooMat);
  parawBoom.rotation.x = Math.PI * 0.5;
  parawBoom.position.set(0.08, 0.24, -0.31);
  parawBoom.rotation.y = 0.18;
  parawGroup.add(parawBoom);

  // Stay rigging ropes from masthead to bow & outriggers
  const stayMat = new THREE.MeshBasicMaterial({ color: "#475569" });
  const stayTargets: Array<[number, number, number]> = [
    [0, 0.16, 0.86],
    [-0.5, 0.05, 0.04],
    [0.5, 0.05, 0.04],
  ];
  stayTargets.forEach(([tx, ty, tz]) => {
    const stayCurve = new THREE.LineCurve3(
      new THREE.Vector3(0, 1.38, 0.15),
      new THREE.Vector3(tx, ty, tz)
    );
    const stay = new THREE.Mesh(new THREE.TubeGeometry(stayCurve, 2, 0.003, 4, false), stayMat);
    parawGroup.add(stay);
  });

  // 3D Cambered Billowing Hand-Dyed Triangular Layag Sail (8x8 subdivided curved mesh)
  const segU = 8;
  const segV = 8;
  const sailPositions: number[] = [];
  const sailUVs: number[] = [];
  const sailIndices: number[] = [];

  const pPeak = new THREE.Vector3(0, 1.38, 0.15);
  const pTack = new THREE.Vector3(0.02, 0.25, 0.15);
  const pClew = new THREE.Vector3(0.17, 0.23, -0.78);

  for (let v = 0; v <= segV; v++) {
    const tv = v / segV; // 0 bottom edge -> 1 peak
    for (let u = 0; u <= segU; u++) {
      const tu = u / segU; // 0 luff (mast) -> 1 leech
      // Triangular barycentric interpolation pinched toward peak as tv -> 1
      const wTack = (1 - tv) * (1 - tu);
      const wClew = (1 - tv) * tu;
      const wPeak = tv;

      const x = pTack.x * wTack + pClew.x * wClew + pPeak.x * wPeak;
      const y = pTack.y * wTack + pClew.y * wClew + pPeak.y * wPeak;
      const z = pTack.z * wTack + pClew.z * wClew + pPeak.z * wPeak;

      // Natural aerodynamic sail belly billowing outward (+X) in the sea breeze
      const belly = Math.sin(tu * Math.PI) * Math.sin(tv * Math.PI) * 0.14;
      sailPositions.push(x + belly, y, z);
      sailUVs.push(tu * (1 - tv * 0.5) + tv * 0.5, tv);
    }
  }

  const cols = segU + 1;
  for (let v = 0; v < segV; v++) {
    for (let u = 0; u < segU; u++) {
      const a = v * cols + u;
      const b = a + 1;
      const c = (v + 1) * cols + u;
      const d = c + 1;
      sailIndices.push(a, b, c);
      sailIndices.push(b, d, c);
    }
  }

  const sailGeo = new THREE.BufferGeometry();
  sailGeo.setAttribute("position", new THREE.Float32BufferAttribute(sailPositions, 3));
  sailGeo.setAttribute("uv", new THREE.Float32BufferAttribute(sailUVs, 2));
  sailGeo.setIndex(sailIndices);
  sailGeo.computeVertexNormals();

  const sailMat = new THREE.MeshStandardMaterial({
    map: parawSailTexture,
    side: THREE.DoubleSide,
    roughness: 0.55,
  });
  const parawSail = new THREE.Mesh(sailGeo, sailMat);
  parawGroup.add(parawSail);

  return { group: parawGroup, sailMesh: parawSail };
}
