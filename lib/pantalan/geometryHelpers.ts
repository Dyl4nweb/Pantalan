import * as THREE from "three";

export interface HullStation {
  z: number;
  halfBeam: number;
  keelY: number;
  sheerY: number;
  chineRatio: number; // 0 = V-hull, 0.85 = flat-bottom barge/ship
}

/**
 * Smooth rounded box with analytical corner normals for refractive jelly & museum plinths.
 */
export function createSmoothRoundedBoxGeometry(
  width: number,
  height: number,
  depth: number,
  radius: number,
  subdivisions: number,
  translateBottomToZero = true
): THREE.BufferGeometry {
  const box = new THREE.BoxGeometry(
    width,
    height,
    depth,
    subdivisions,
    Math.max(4, Math.round(subdivisions * (height / width))),
    subdivisions
  );

  const pos = box.attributes.position;
  const norm = box.attributes.normal;

  const hx = width * 0.5 - radius;
  const hy = height * 0.5 - radius;
  const hz = depth * 0.5 - radius;

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);

    const cx = Math.max(-hx, Math.min(hx, x));
    const cy = Math.max(-hy, Math.min(hy, y));
    const cz = Math.max(-hz, Math.min(hz, z));

    const dx = x - cx;
    const dy = y - cy;
    const dz = z - cz;

    const len = Math.hypot(dx, dy, dz);
    if (len > 0.0001) {
      const nx = dx / len;
      const ny = dy / len;
      const nz = dz / len;

      pos.setXYZ(i, cx + nx * radius, cy + ny * radius, cz + nz * radius);
      norm.setXYZ(i, nx, ny, nz);
    }
  }

  box.computeVertexNormals();
  if (translateBottomToZero) {
    box.translate(0, height * 0.5, 0);
  }
  return box;
}

/**
 * Lofts naval hull stations into a continuous sculpted watertight hull mesh.
 * Stations should be ordered from stern (negative Z) to bow (positive Z).
 */
export function createLoftedHullGeometry(
  stations: HullStation[],
  radialSegments = 10
): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  // Half-profile per side: radialSegments from keel (0) to port sheer (radialSegments)
  // Full ring: port sheer -> keel -> starboard sheer (2 * radialSegments + 1 vertices per station)
  const ringVerts = radialSegments * 2 + 1;
  const minZ = stations[0].z;
  const maxZ = stations[stations.length - 1].z;
  const totalLen = Math.max(0.001, maxZ - minZ);

  for (let s = 0; s < stations.length; s++) {
    const st = stations[s];
    const u = (st.z - minZ) / totalLen;

    for (let r = 0; r < ringVerts; r++) {
      // t in [-1, 1]: -1 is port sheer, 0 is keel centerline, +1 is starboard sheer
      const signedT = (r - radialSegments) / radialSegments;
      const absT = Math.abs(signedT);

      // Curved hull cross-section interpolation using chineRatio
      const beamShape = Math.pow(absT, 1.0 - st.chineRatio * 0.52);
      const x = Math.sign(signedT) * st.halfBeam * beamShape;

      const riseShape = Math.pow(absT, 1.4 + st.chineRatio * 1.1);
      const y = THREE.MathUtils.lerp(st.keelY, st.sheerY, riseShape);

      positions.push(x, y, st.z);
      uvs.push(u, absT);
    }
  }

  // Side hull quads
  for (let s = 0; s < stations.length - 1; s++) {
    const rowA = s * ringVerts;
    const rowB = (s + 1) * ringVerts;
    for (let r = 0; r < ringVerts - 1; r++) {
      const a = rowA + r;
      const b = rowA + r + 1;
      const c = rowB + r;
      const d = rowB + r + 1;
      indices.push(a, b, c);
      indices.push(b, d, c);
    }
  }

  // Top deck closure across stations
  for (let s = 0; s < stations.length - 1; s++) {
    const portA = s * ringVerts;
    const starA = s * ringVerts + (ringVerts - 1);
    const portB = (s + 1) * ringVerts;
    const starB = (s + 1) * ringVerts + (ringVerts - 1);
    indices.push(portA, portB, starA);
    indices.push(starA, portB, starB);
  }

  // Cap stern transom (station 0) and bow stem (last station)
  const addCap = (stationIdx: number, reverse: boolean) => {
    const base = stationIdx * ringVerts;
    const centerIdx = positions.length / 3;
    const st = stations[stationIdx];
    positions.push(0, st.sheerY, st.z);
    uvs.push(stationIdx === 0 ? 0 : 1, 0.5);

    for (let r = 0; r < ringVerts - 1; r++) {
      if (reverse) {
        indices.push(centerIdx, base + r + 1, base + r);
      } else {
        indices.push(centerIdx, base + r, base + r + 1);
      }
    }
  };

  addCap(0, true);
  addCap(stations.length - 1, false);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Creates a hollowed double-ended carved dugout canoe hull (for Philippine Bangka, Paraw & Baroto)
 * with curved sheer line and visible interior bilge thickness.
 */
export function createDugoutHullGeometry(
  length: number,
  maxHalfBeam: number,
  depth: number,
  sheerRiseBow: number,
  sheerRiseStern: number
): THREE.BufferGeometry {
  const stationsCount = 16;
  const profilePts = 7; // port gunwale -> keel -> starboard gunwale
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let s = 0; s <= stationsCount; s++) {
    const u = s / stationsCount; // 0 = stern, 1 = bow
    const z = (u - 0.5) * length;

    // Smooth double-ended canoe taper (sharp prows at both ends)
    const beamTaper = Math.sin(u * Math.PI);
    const halfBeam = maxHalfBeam * Math.pow(beamTaper, 0.68);

    // Classic Filipino baroto sheer curve rising gracefully at dulong (bow) & stern
    const sternLift = Math.pow(Math.max(0, 1 - u * 2), 2.2) * sheerRiseStern;
    const bowLift = Math.pow(Math.max(0, (u - 0.5) * 2), 2.0) * sheerRiseBow;
    const sheerY = depth * 0.45 + sternLift + bowLift;
    const keelY = -depth * 0.55 * Math.pow(beamTaper, 0.42) + (sternLift + bowLift) * 0.55;

    for (let r = 0; r < profilePts; r++) {
      const signedT = (r - (profilePts - 1) * 0.5) / ((profilePts - 1) * 0.5);
      const absT = Math.abs(signedT);
      const x = Math.sign(signedT) * halfBeam * Math.pow(absT, 0.65);
      const y = THREE.MathUtils.lerp(keelY, sheerY, Math.pow(absT, 1.55));
      positions.push(x, y, z);
      uvs.push(u, absT);
    }
  }

  for (let s = 0; s < stationsCount; s++) {
    const rowA = s * profilePts;
    const rowB = (s + 1) * profilePts;
    for (let r = 0; r < profilePts - 1; r++) {
      const a = rowA + r;
      const b = rowA + r + 1;
      const c = rowB + r;
      const d = rowB + r + 1;
      indices.push(a, b, c);
      indices.push(b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Creates noise-sculpted jagged El Nido limestone karst rock with vertical flutes
 * and an authentic tidal undercut mushroom notch around waterlineY.
 */
export function createSculptedKarstGeometry(
  baseRadius: number,
  topRadius: number,
  height: number,
  waterlineLocalY: number | null,
  seedOffset = 0
): THREE.BufferGeometry {
  const geo = new THREE.CylinderGeometry(topRadius, baseRadius, height, 22, 18, false);
  const pos = geo.attributes.position;

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);

    const radial = Math.hypot(x, z);
    if (radial < 0.001) continue;

    const angle = Math.atan2(z, x);
    const normY = (y + height * 0.5) / height; // 0 bottom -> 1 top

    // Vertical karst solution flutes (characteristic of Palawan limestone)
    const verticalFlutes =
      Math.sin(angle * 5.0 + seedOffset) * 0.14 +
      Math.cos(angle * 9.0 - seedOffset * 1.7) * 0.08 +
      Math.sin(angle * 15.0 + normY * 2.5) * 0.04;

    // Horizontal strata ledges
    const strataCrags = Math.sin(normY * 18.0 + angle * 2.0 + seedOffset) * 0.06;

    // Iconic Palawan tidal undercut mushroom notch right at waterline
    let undercutFactor = 1.0;
    if (waterlineLocalY !== null) {
      const distToWater = Math.abs(y - waterlineLocalY);
      if (distToWater < 0.55) {
        const notch = Math.cos((distToWater / 0.55) * Math.PI * 0.5);
        undercutFactor -= notch * 0.34;
      }
    }

    // Taper craggily near summit
    const summitCrag = normY > 0.88 ? (normY - 0.88) * 3.0 * Math.sin(angle * 4.0 + seedOffset) * 0.25 : 0;

    const scale = Math.max(0.45, undercutFactor + verticalFlutes + strataCrags + summitCrag);
    pos.setX(i, x * scale);
    pos.setZ(i, z * scale);

    // Slight jagged y-displacement on top rim
    if (normY > 0.92) {
      pos.setY(i, y + Math.sin(angle * 4.0 + seedOffset * 2.1) * 0.14);
    }
  }

  geo.computeVertexNormals();
  return geo;
}

/**
 * Creates a scalloped radial-fluted Giant Clam (Taklobo) shell valve.
 */
export function createScallopedShellGeometry(radius: number, flutes = 7): THREE.BufferGeometry {
  const segU = 28;
  const segV = 14;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let v = 0; v <= segV; v++) {
    const phi = (v / segV) * (Math.PI * 0.48); // hinge at 0 -> outer lip at ~PI/2
    for (let u = 0; u <= segU; u++) {
      const theta = (u / segU) * Math.PI; // 0 to PI fan
      const sinT = Math.sin(theta);
      const cosT = Math.cos(theta);

      // Radial scalloped flutes growing stronger toward the shell lip
      const fluteWave = Math.sin(theta * flutes) * 0.036 * (v / segV);
      const r = radius * Math.sin(phi) + fluteWave * 0.4;

      const x = r * cosT * 1.15;
      const z = r * sinT;
      const y = -Math.cos(phi) * radius * 0.48 + fluteWave;

      positions.push(x, y, z);
      uvs.push(u / segU, v / segV);
    }
  }

  const cols = segU + 1;
  for (let v = 0; v < segV; v++) {
    for (let u = 0; u < segU; u++) {
      const a = v * cols + u;
      const b = a + 1;
      const c = (v + 1) * cols + u;
      const d = c + 1;
      indices.push(a, c, b);
      indices.push(b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Creates a procedural 3D arched coconut palm frond geometry with V-gutter spine & gravity droop.
 */
export function createCurvedFrondGeometry(
  length: number,
  maxWidth: number,
  droop: number
): THREE.BufferGeometry {
  const segments = 16;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const z = t * length;
    const y = Math.sin(t * Math.PI * 0.7) * (length * 0.22) - Math.pow(t, 2.2) * droop;
    const w = Math.sin(t * Math.PI) * maxWidth * 0.5;

    const gutterY = y + 0.02 * (1 - t);
    const edgeY = y - 0.04 * (1 - t);

    positions.push(-w, edgeY, z);
    uvs.push(t, 0.0);

    positions.push(0, gutterY, z);
    uvs.push(t, 0.5);

    positions.push(w, edgeY, z);
    uvs.push(t, 1.0);
  }

  for (let i = 0; i < segments; i++) {
    const row1 = i * 3;
    const row2 = (i + 1) * 3;

    indices.push(row1, row2, row1 + 1);
    indices.push(row1 + 1, row2, row2 + 1);

    indices.push(row1 + 1, row2 + 1, row1 + 2);
    indices.push(row1 + 2, row2 + 1, row2 + 2);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}
