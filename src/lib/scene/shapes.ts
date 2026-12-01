import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

export function roundedLoop(
  width: number,
  depth: number,
  radius: number,
  steps = 10,
) {
  const a = width / 2;
  const b = depth / 2;
  const points: Array<THREE.Vector2> = [];
  const corners = [
    [a - radius, b - radius, 0],
    [-a + radius, b - radius, Math.PI / 2],
    [-a + radius, -b + radius, Math.PI],
    [a - radius, -b + radius, (Math.PI * 3) / 2],
  ] as const;
  for (const [cx, cy, start] of corners) {
    for (let k = 0; k <= steps; k++) {
      const angle = start + (k / steps) * (Math.PI / 2);
      points.push(
        new THREE.Vector2(
          cx + Math.cos(angle) * radius,
          cy + Math.sin(angle) * radius,
        ),
      );
    }
  }
  return points;
}

export function roundedShape(width: number, depth: number, radius: number) {
  return new THREE.Shape(roundedLoop(width, depth, radius));
}

export function signedArea(points: Array<THREE.Vector2>) {
  let area = 0;
  for (const [i, p] of points.entries()) {
    const q = points[(i + 1) % points.length] ?? p;
    area += p.x * q.y - q.x * p.y;
  }
  return area / 2;
}

export function offsetLoop(points: Array<THREE.Vector2>, distance: number) {
  const sign = signedArea(points) > 0 ? 1 : -1;
  const count = points.length;
  return points.map((p, i) => {
    const prev = points[(i - 1 + count) % count] ?? p;
    const next = points[(i + 1) % count] ?? p;
    const e1 = new THREE.Vector2().subVectors(p, prev).normalize();
    const e2 = new THREE.Vector2().subVectors(next, p).normalize();
    const n1 = new THREE.Vector2(e1.y, -e1.x).multiplyScalar(sign);
    const n2 = new THREE.Vector2(e2.y, -e2.x).multiplyScalar(sign);
    const normal = n1.add(n2).normalize();
    const cos = Math.max(
      0.35,
      normal.dot(new THREE.Vector2(e2.y, -e2.x).multiplyScalar(sign)),
    );
    return p.clone().addScaledVector(normal, distance / cos);
  });
}

export function extrudeUp(
  shape: THREE.Shape | Array<THREE.Shape>,
  height: number,
  bevel = 0,
  curveSegments = 18,
) {
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.001, height - bevel * 2),
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 4,
    curveSegments,
  });
  geometry.rotateX(-Math.PI / 2);
  geometry.translate(0, bevel, 0);
  return geometry;
}

export function slab(
  width: number,
  depth: number,
  radius: number,
  height: number,
  bevel: number,
) {
  return extrudeUp(
    roundedShape(
      width - bevel * 2,
      depth - bevel * 2,
      Math.max(0.01, radius - bevel),
    ),
    height,
    bevel,
  );
}

export function canvasTexture(
  width: number,
  height: number,
  paint: (ctx: CanvasRenderingContext2D) => void,
) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (ctx != null) paint(ctx);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function at<T extends THREE.BufferGeometry>(
  geometry: T,
  x: number,
  y: number,
  z: number,
  rx = 0,
  ry = 0,
  rz = 0,
) {
  geometry.rotateX(rx);
  geometry.rotateY(ry);
  geometry.rotateZ(rz);
  geometry.translate(x, y, z);
  return geometry;
}

export function part(pieces: Array<[THREE.BufferGeometry, number]>) {
  const prepared = pieces.map(([geometry]) => {
    const flat = geometry.index == null ? geometry : geometry.toNonIndexed();
    for (const name of Object.keys(flat.attributes)) {
      if (name !== "position" && name !== "normal" && name !== "uv")
        flat.deleteAttribute(name);
    }
    if (!("uv" in flat.attributes)) {
      const count = flat.getAttribute("position").count;
      flat.setAttribute(
        "uv",
        new THREE.Float32BufferAttribute(new Float32Array(count * 2), 2),
      );
    }
    return flat;
  });
  const merged = mergeGeometries(prepared, true);
  for (const [i, group] of merged.groups.entries())
    group.materialIndex = pieces[i]?.[1] ?? 0;
  return merged;
}
