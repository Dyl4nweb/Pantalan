import * as THREE from "three";

export interface JellyUniforms {
  uTime: { value: number };
  uWobbleX: { value: number };
  uWobbleZ: { value: number };
  uPokePos: { value: THREE.Vector3 };
  uPokeAmp: { value: number };
  uPokeTime: { value: number };
}

export interface FishData {
  group: THREE.Group;
  tail: THREE.Mesh;
  finL: THREE.Mesh;
  finR: THREE.Mesh;
  orbitRadius: number;
  speed: number;
  angle: number;
  baseY: number;
  swimFreq: number;
  phase: number;
  verticalAmp: number;
}

export interface BirdData {
  group: THREE.Group;
  wingLeft: THREE.Group;
  wingRight: THREE.Group;
  orbitRadius: number;
  speed: number;
  angle: number;
  baseY: number;
  flapSpeed: number;
  bankFactor: number;
}

export interface BubbleData {
  mesh: THREE.Mesh;
  speed: number;
  resetY: number;
  maxY: number;
  wobbleSpeed: number;
  wobbleOffset: number;
}

export interface CruisingBangka {
  group: THREE.Group;
  wakeGroup: THREE.Group;
  t: number;
  speed: number;
  propeller: THREE.Group;
}

export interface SeagrassData {
  mesh: THREE.Mesh;
  baseRotationZ: number;
  freq: number;
  phase: number;
  swayAmp: number;
}

export interface SkyUniforms {
  uTime: { value: number };
  uSunsetBlend: { value: number };
  uSunDir: { value: THREE.Vector3 };
}

export type CameraPreset = "overview" | "pier" | "reef" | "parola" | "sandbar";
