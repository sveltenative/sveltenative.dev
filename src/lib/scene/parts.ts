import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { at, part } from "#lib/scene/shapes.js";

type Piece = [THREE.BufferGeometry, number];

function rounded(w: number, h: number, d: number, r: number) {
  return new RoundedBoxGeometry(w, h, d, 3, r);
}

function wheel(x: number, z: number): Piece {
  return [
    at(
      new THREE.CylinderGeometry(0.12, 0.12, 0.09, 20),
      x,
      0.12,
      z,
      Math.PI / 2,
    ),
    1,
  ];
}

export function createParts() {
  const materials = [
    new THREE.MeshPhysicalMaterial({
      color: 0xec_ee_f2,
      roughness: 0.28,
      metalness: 0.15,
      clearcoat: 0.6,
    }),
    new THREE.MeshStandardMaterial({
      color: 0x3b_40_49,
      roughness: 0.4,
      metalness: 0.5,
    }),
    new THREE.MeshStandardMaterial({
      color: 0xa9_b0_bb,
      roughness: 0.3,
      metalness: 0.75,
    }),
    new THREE.MeshStandardMaterial({ color: 0xff_4d_1a, roughness: 0.4 }),
  ];

  const car = part([
    [at(rounded(0.92, 0.1, 0.5, 0.03), 0, 0.15, 0), 2],
    [at(rounded(0.86, 0.2, 0.48, 0.08), 0, 0.27, 0), 0],
    [at(rounded(0.44, 0.17, 0.42, 0.07), -0.06, 0.42, 0), 0],
    [at(rounded(0.3, 0.12, 0.44, 0.04), -0.06, 0.43, 0), 1],
    [at(rounded(0.06, 0.06, 0.4, 0.02), 0.44, 0.28, 0), 3],
    wheel(-0.28, -0.25),
    wheel(-0.28, 0.25),
    wheel(0.28, -0.25),
    wheel(0.28, 0.25),
  ]);
  const battery = part([
    [at(rounded(0.82, 0.36, 0.5, 0.05), 0, 0.18, 0), 1],
    [at(rounded(0.1, 0.3, 0.44, 0.03), 0.4, 0.18, 0), 0],
    [at(new THREE.CylinderGeometry(0.04, 0.04, 0.06, 12), 0.18, 0.39, 0.12), 2],
  ]);
  const arm = part([
    [at(new THREE.CylinderGeometry(0.26, 0.3, 0.12, 28), 0, 0.06, 0), 2],
    [at(new THREE.SphereGeometry(0.11, 18, 12), 0, 0.17, 0), 0],
    [at(rounded(0.12, 0.5, 0.14, 0.05), 0.12, 0.38, 0, 0, 0, -0.5), 0],
    [at(new THREE.SphereGeometry(0.085, 18, 12), 0.25, 0.6, 0), 2],
    [at(rounded(0.38, 0.1, 0.12, 0.04), 0.42, 0.6, 0, 0, 0, -0.25), 0],
    [at(rounded(0.06, 0.16, 0.06, 0.02), 0.6, 0.5, 0.04), 1],
    [at(rounded(0.06, 0.16, 0.06, 0.02), 0.6, 0.5, -0.04), 1],
  ]);
  const block = part([
    [at(rounded(0.62, 0.44, 0.5, 0.12), 0, 0.22, 0), 0],
    [
      at(
        new THREE.CylinderGeometry(0.13, 0.13, 0.08, 20),
        0.34,
        0.24,
        0,
        0,
        0,
        Math.PI / 2,
      ),
      2,
    ],
  ]);
  const legs = part([
    [at(rounded(0.5, 0.14, 0.36, 0.05), 0, 0.36, 0), 0],
    [at(rounded(0.1, 0.32, 0.1, 0.04), -0.18, 0.16, -0.12), 2],
    [at(rounded(0.1, 0.32, 0.1, 0.04), -0.18, 0.16, 0.12), 2],
    [at(rounded(0.1, 0.32, 0.1, 0.04), 0.18, 0.16, -0.12), 2],
    [at(rounded(0.1, 0.32, 0.1, 0.04), 0.18, 0.16, 0.12), 2],
    [at(new THREE.SphereGeometry(0.1, 16, 12), 0.26, 0.48, 0), 1],
  ]);

  const box = part([
    [at(rounded(0.66, 0.54, 0.66, 0.04), 0, 0.27, 0), 0],
    [at(new THREE.BoxGeometry(0.68, 0.01, 0.16), 0, 0.541, 0), 1],
    [at(new THREE.BoxGeometry(0.01, 0.2, 0.16), 0.331, 0.44, 0), 1],
    [at(new THREE.BoxGeometry(0.01, 0.2, 0.16), -0.331, 0.44, 0), 1],
  ]);
  const boxMaterials = [
    new THREE.MeshStandardMaterial({ color: 0xff_6a_3a, roughness: 0.66 }),
    new THREE.MeshStandardMaterial({ color: 0xff_b0_92, roughness: 0.45 }),
  ];

  return {
    raw: [car, legs, block, arm, battery],
    materials,
    box,
    boxMaterials,
  };
}
