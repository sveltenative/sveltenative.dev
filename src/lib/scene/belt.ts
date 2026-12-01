import * as THREE from "three";
import { canvasTexture } from "#lib/scene/shapes.js";

export const BELT = { width: 1.9, top: 0.7, bottom: 0.04, tile: 3.28 };

const up = new THREE.Vector3(0, 1, 0);

export function createBelt(
  points: Array<THREE.Vector3>,
  renderer: THREE.WebGLRenderer,
) {
  const curve = new THREE.CatmullRomCurve3(points, false, "centripetal", 0.5);
  const lengths = curve.getLengths(3000);
  const total = lengths.at(-1) ?? curve.getLength();
  const frames = Math.round(total * 14);
  const centers = curve.getSpacedPoints(frames);
  const sides: Array<THREE.Vector3> = [];
  for (let i = 0; i <= frames; i++) {
    const tangent = curve
      .getTangentAt(i / frames)
      .setY(0)
      .normalize();
    sides.push(new THREE.Vector3().crossVectors(tangent, up).normalize());
  }

  function sweep(
    profile: Array<[number, number]>,
    isClosed: boolean,
    uLength: number,
  ) {
    const positions: Array<number> = [];
    const uvs: Array<number> = [];
    const indices: Array<number> = [];
    const n = profile.length;
    for (let i = 0; i <= frames; i++) {
      const p = centers[i] ?? new THREE.Vector3();
      const side = sides[i] ?? new THREE.Vector3();
      for (const [j, [s, y]] of profile.entries()) {
        positions.push(p.x + side.x * s, y, p.z + side.z * s);
        uvs.push(((i / frames) * total) / uLength, j / (n - 1));
      }
    }
    const segments = isClosed ? n : n - 1;
    for (let i = 0; i < frames; i++) {
      for (let j = 0; j < segments; j++) {
        const a = i * n + j;
        const b = i * n + ((j + 1) % n);
        const c = (i + 1) * n + j;
        const d = (i + 1) * n + ((j + 1) % n);
        indices.push(a, c, b, b, c, d);
      }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(positions, 3),
    );
    geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    return geometry;
  }

  function roundedProfile(
    left: number,
    right: number,
    bottom: number,
    top: number,
    radius: number,
  ) {
    const profile: Array<[number, number]> = [];
    const corners = [
      [right - radius, top - radius, 0],
      [left + radius, top - radius, Math.PI / 2],
      [left + radius, bottom + radius, Math.PI],
      [right - radius, bottom + radius, (Math.PI * 3) / 2],
    ] as const;
    for (const [cx, cy, start] of corners) {
      for (let k = 0; k <= 5; k++) {
        const angle = start + (k / 5) * (Math.PI / 2);
        profile.push([
          cx + Math.cos(angle) * radius,
          cy + Math.sin(angle) * radius,
        ]);
      }
    }
    return profile;
  }

  const half = BELT.width / 2;
  const group = new THREE.Group();
  const metal = new THREE.MeshPhysicalMaterial({
    color: 0xb3_ba_c8,
    roughness: 0.26,
    metalness: 0.62,
    clearcoat: 0.6,
    clearcoatRoughness: 0.2,
    sheen: 0.7,
    sheenColor: 0xff_b4_d2,
    sheenRoughness: 0.4,
  });
  const body = new THREE.Mesh(
    sweep(roundedProfile(-half, half, BELT.bottom, BELT.top, 0.11), true, 4),
    metal,
  );
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  for (const [left, right] of [
    [-half, -half + 0.16],
    [half - 0.16, half],
  ] as const) {
    const lip = new THREE.Mesh(
      sweep(
        roundedProfile(left, right, BELT.top - 0.04, BELT.top + 0.055, 0.04),
        true,
        4,
      ),
      metal,
    );
    lip.castShadow = true;
    lip.receiveShadow = true;
    group.add(lip);
  }

  const texture = canvasTexture(1024, 256, (ctx) => {
    ctx.fillStyle = "#c3c8d3";
    ctx.fillRect(0, 0, 1024, 256);
    const sheen = ctx.createLinearGradient(0, 0, 0, 256);
    sheen.addColorStop(0, "rgba(255, 255, 255, 0.05)");
    sheen.addColorStop(0.5, "rgba(255, 255, 255, 0)");
    sheen.addColorStop(1, "rgba(0, 0, 0, 0.04)");
    ctx.fillStyle = sheen;
    ctx.fillRect(0, 0, 1024, 256);
    for (let x = 0; x < 1024; x += 128) {
      ctx.fillStyle = "rgba(120, 128, 142, 0.35)";
      ctx.fillRect(x, 0, 2, 256);
      ctx.fillStyle = "rgba(255, 255, 255, 0.5)";
      ctx.fillRect(x + 2, 0, 1, 256);
    }
    ctx.fillStyle = "#858c99";
    for (const [x0, y0] of [
      [40, 22],
      [40, 198],
      [552, 22],
      [552, 198],
      [300, 112],
    ] as const) {
      for (let r = 0; r < 4; r++) {
        for (let c = 0; c < 8; c++) {
          ctx.beginPath();
          ctx.arc(x0 + c * 11, y0 + r * 11, 2.6, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  });
  texture.wrapS = THREE.RepeatWrapping;
  texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
  const inset = half - 0.15;
  const surfaceProfile: Array<[number, number]> = [];
  for (let k = 0; k <= 4; k++)
    surfaceProfile.push([-inset + (k / 4) * inset * 2, BELT.top + 0.003]);
  const surface = new THREE.Mesh(
    sweep(surfaceProfile, false, BELT.tile),
    new THREE.MeshPhysicalMaterial({
      map: texture,
      roughness: 0.36,
      metalness: 0.3,
      sheen: 0.5,
      sheenColor: 0xd8_c4_ff,
    }),
  );
  surface.receiveShadow = true;
  group.add(surface);

  const slot = new THREE.BoxGeometry(0.2, 0.034, 0.03);
  const step = 0.36;
  const count = Math.floor(total / step);
  const slots = new THREE.InstancedMesh(
    slot,
    new THREE.MeshStandardMaterial({ color: 0x4a_50_5b, roughness: 0.6 }),
    count * 6,
  );
  const dummy = new THREE.Object3D();
  let used = 0;
  const middle = (BELT.top + BELT.bottom) / 2;
  for (let k = 0; k < count; k++) {
    if (k % 9 > 6) continue;
    const u = (k * step) / total;
    const p = curve.getPointAt(u);
    const tangent = curve.getTangentAt(u).setY(0).normalize();
    const side = new THREE.Vector3().crossVectors(tangent, up).normalize();
    for (const s of [1, -1]) {
      for (const dy of [-0.085, 0, 0.085]) {
        dummy.position.set(
          p.x + side.x * (half + 0.004) * s,
          middle + dy,
          p.z + side.z * (half + 0.004) * s,
        );
        dummy.rotation.set(0, Math.atan2(-tangent.z, tangent.x), 0);
        dummy.updateMatrix();
        slots.setMatrixAt(used++, dummy.matrix);
      }
    }
  }
  slots.count = used;
  group.add(slots);

  function sAtX(x: number) {
    let lo = 0;
    let hi = 1;
    for (let i = 0; i < 40; i++) {
      const mid = (lo + hi) / 2;
      if (curve.getPointAt(mid).x < x) lo = mid;
      else hi = mid;
    }
    return lo * total;
  }

  return { group, curve, total, texture, sAtX };
}
