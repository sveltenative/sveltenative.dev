import * as THREE from "three";
import { SVGLoader } from "three/addons/loaders/SVGLoader.js";
import markSvg from "#lib/assets/mark.svg?raw";
import { canvasTexture, extrudeUp, offsetLoop } from "#lib/scene/shapes.js";

const MARK_W = 90.6343;
const MARK_H = 111.2365;
const SCALE = 7.3 / MARK_H;
const WALL = 0.14;
const BASE = 0.2;
const DOOR_TOP = 1.8;
const DOOR_HALF = 1.3;
const BODY_TOP = 2.55;
const RIM = 3.35;
const FLOOR = 2.8;
const BAND = 0.72;

export const MACHINE = {
  left: (-MARK_W / 2) * SCALE,
  right: (MARK_W / 2) * SCALE,
  depth: MARK_H * SCALE,
  height: FLOOR + BAND,
  door: DOOR_HALF,
};

function toPlan(px: number, py: number) {
  return new THREE.Vector2(
    (px - MARK_W / 2) * SCALE,
    -(py - MARK_H / 2) * SCALE,
  );
}

function outlineOf(path: THREE.ShapePath | undefined) {
  const shape = path?.toShapes()[0];
  if (shape == null) return [];
  const points: Array<THREE.Vector2> = [];
  for (const p of shape.extractPoints(14).shape) {
    const q = toPlan(p.x, p.y);
    const last = points.at(-1);
    if (last == null || last.distanceTo(q) > 0.01) points.push(q);
  }
  const first = points[0];
  const last = points.at(-1);
  if (first != null && last != null && first.distanceTo(last) < 0.01)
    points.pop();
  return points;
}

function densify(points: Array<THREE.Vector2>, step: number) {
  const dense: Array<THREE.Vector2> = [];
  for (const [i, p] of points.entries()) {
    const q = points[(i + 1) % points.length] ?? p;
    const n = Math.max(1, Math.ceil(p.distanceTo(q) / step));
    for (let k = 0; k < n; k++) dense.push(p.clone().lerp(q, k / n));
  }
  return dense;
}

function isOutside(p: THREE.Vector2) {
  return Math.abs(p.y) >= DOOR_HALF;
}

function crossing(a: THREE.Vector2, b: THREE.Vector2, edge: number) {
  return a.clone().lerp(b, (edge - a.y) / (b.y - a.y));
}

function sides(points: Array<THREE.Vector2>) {
  const count = points.length;
  const at = (i: number) =>
    points[((i % count) + count) % count] ?? new THREE.Vector2();
  let start = 0;
  while (start < count && (!isOutside(at(start)) || isOutside(at(start - 1))))
    start++;
  const chunks: Array<Array<THREE.Vector2>> = [];
  let current: Array<THREE.Vector2> = [];
  for (let k = 0; k <= count; k++) {
    const p = at(start + k);
    const prev = at(start + k - 1);
    const isOut = isOutside(p);
    const wasOut = isOutside(prev);
    if (isOut && !wasOut)
      current = [crossing(prev, p, Math.sign(p.y) * DOOR_HALF)];
    if (isOut) {
      current.push(p.clone());
      continue;
    }
    if (k === 0 || !wasOut) continue;
    current.push(crossing(prev, p, Math.sign(prev.y) * DOOR_HALF));
    chunks.push(current);
    current = [];
  }
  return chunks.map((chunk) => ({
    front: (chunk[Math.floor(chunk.length / 2)]?.y ?? 0) < 0,
    points: chunk,
  }));
}

function ribbon(path: Array<THREE.Vector2>, y0: number, y1: number) {
  const lengths = [0];
  for (let i = 1; i < path.length; i++)
    lengths.push(
      (lengths[i - 1] ?? 0) +
        (path[i] ?? new THREE.Vector2()).distanceTo(
          path[i - 1] ?? new THREE.Vector2(),
        ),
    );
  const total = lengths.at(-1) ?? 1;
  const positions: Array<number> = [];
  const uvs: Array<number> = [];
  const indices: Array<number> = [];
  for (const [i, p] of path.entries()) {
    const u = (lengths[i] ?? 0) / total;
    positions.push(p.x, y0, -p.y, p.x, y1, -p.y);
    uvs.push(u, 0, u, 1);
    if (i === 0) continue;
    const s = (i - 1) * 2;
    indices.push(s, s + 2, s + 1, s + 1, s + 2, s + 3);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(positions, 3),
  );
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return { geometry, length: total };
}

function dots(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  cols: number,
  unit: number,
) {
  const gap = 0.085 * unit;
  const w = 0.05 * unit;
  const h = 0.028 * unit;
  const path = new Path2D();
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < cols; c++)
      path.roundRect(
        x + c * gap + (r % 2) * (gap / 2),
        y + r * gap * 0.9,
        w,
        h,
        h / 2,
      );
  }
  ctx.fill(path);
}

function shadowed(mesh: THREE.Mesh) {
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

export function createMachine() {
  const group = new THREE.Group();
  const orange = new THREE.MeshPhysicalMaterial({
    color: 0xff_3e_00,
    roughness: 0.24,
    clearcoat: 1,
    clearcoatRoughness: 0.12,
    sheen: 0.4,
    sheenColor: 0xff_9a_6a,
  });
  const shell = new THREE.MeshPhysicalMaterial({
    color: 0xdc_8d_84,
    roughness: 0.3,
    metalness: 0.12,
    clearcoat: 0.8,
    clearcoatRoughness: 0.2,
    iridescence: 0.3,
    iridescenceIOR: 1.4,
  });
  const plate = new THREE.MeshStandardMaterial({
    color: 0x32_3a_4a,
    roughness: 0.42,
    metalness: 0.4,
  });
  const white = new THREE.MeshPhysicalMaterial({
    color: 0xf4_f5_f8,
    roughness: 0.26,
    clearcoat: 0.8,
    clearcoatRoughness: 0.18,
  });
  const rod = new THREE.MeshStandardMaterial({
    color: 0x2a_2e_36,
    roughness: 0.35,
    metalness: 0.7,
  });

  const parsed = new SVGLoader().parse(markSvg);
  const outline = densify(outlineOf(parsed.paths[0]), 0.12);
  const bandOutline = outlineOf(parsed.paths[1]);

  const base = shadowed(
    new THREE.Mesh(
      extrudeUp(new THREE.Shape(offsetLoop(outline, 0.24)), BASE, 0.05, 14),
      plate,
    ),
  );
  group.add(base);
  const seam = new THREE.Mesh(
    extrudeUp(new THREE.Shape(offsetLoop(outline, 0.03)), 0.04, 0, 14),
    new THREE.MeshBasicMaterial({ color: 0xff_4d_10, toneMapped: false }),
  );
  seam.position.y = BASE;
  group.add(seam);

  const inner = offsetLoop(outline, -WALL);
  const outerSides = sides(outline);
  const innerSides = sides(inner);
  for (const side of outerSides) {
    const partner = innerSides.find(
      (candidate) => candidate.front === side.front,
    );
    if (partner == null) continue;
    const wall = shadowed(
      new THREE.Mesh(
        extrudeUp(
          new THREE.Shape([...side.points, ...partner.points.toReversed()]),
          DOOR_TOP - BASE + 0.01,
          0,
          14,
        ),
        shell,
      ),
    );
    wall.position.y = BASE;
    group.add(wall);
  }
  const upper = shadowed(
    new THREE.Mesh(
      extrudeUp(new THREE.Shape(outline), BODY_TOP - DOOR_TOP, 0, 14),
      shell,
    ),
  );
  upper.position.y = DOOR_TOP;
  group.add(upper);

  const tunnelTexture = canvasTexture(256, 256, (ctx) => {
    const g = ctx.createLinearGradient(0, 256, 0, 0);
    g.addColorStop(0, "#ffd08a");
    g.addColorStop(0.3, "#ff7a1a");
    g.addColorStop(0.7, "#b02a04");
    g.addColorStop(1, "#3a0e04");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
  });
  const tunnelMaterial = new THREE.MeshBasicMaterial({
    map: tunnelTexture,
    side: THREE.BackSide,
    toneMapped: false,
  });
  const tunnel = new THREE.Mesh(
    new THREE.BoxGeometry(
      MACHINE.right * 2 - 0.3,
      DOOR_TOP - BASE,
      DOOR_HALF * 2 - 0.02,
    ),
    tunnelMaterial,
  );
  tunnel.position.y = (DOOR_TOP + BASE) / 2;
  group.add(tunnel);

  const trayShape = new THREE.Shape(offsetLoop(outline, 0.07));
  trayShape.holes.push(new THREE.Path(offsetLoop(outline, -0.1).toReversed()));
  const tray = shadowed(
    new THREE.Mesh(
      extrudeUp(trayShape, RIM - BODY_TOP + 0.01, 0.04, 14),
      orange,
    ),
  );
  tray.position.y = BODY_TOP - 0.01;
  group.add(tray);
  const floor = shadowed(
    new THREE.Mesh(
      extrudeUp(
        new THREE.Shape(offsetLoop(outline, -0.06)),
        FLOOR - BODY_TOP,
        0,
        14,
      ),
      orange,
    ),
  );
  floor.position.y = BODY_TOP;
  group.add(floor);

  const press = new THREE.Group();
  press.position.y = FLOOR;
  group.add(press);
  const bandPaths = markSvg
    .matchAll(/d="([^"]+)"/g)
    .map((match) => match[1] ?? "")
    .toArray();
  const detail = canvasTexture(
    1024,
    Math.round((1024 * MARK_H) / MARK_W),
    (ctx) => {
      ctx.scale(1024 / MARK_W, ctx.canvas.height / MARK_H);
      ctx.fillStyle = "#f4f5f8";
      ctx.fillRect(0, 0, MARK_W, MARK_H);
      ctx.save();
      ctx.clip(new Path2D(bandPaths[1] ?? ""));
      ctx.strokeStyle = "rgba(120, 126, 138, 0.55)";
      ctx.lineWidth = 0.35;
      for (const [x, y, w, h] of [
        [63.5, 44, 14.2, 13],
        [13, 52, 14, 12],
        [36.5, 52, 14, 9],
      ] as const) {
        ctx.fillStyle = "#e9ebef";
        ctx.fillRect(x, y, w, h);
        ctx.strokeRect(x, y, w, h);
      }
      const seams = new Path2D();
      for (const y of [36, 70]) {
        seams.moveTo(63.5, y);
        seams.lineTo(77.6, y);
        seams.moveTo(13, y + 6);
        seams.lineTo(27, y + 6);
      }
      ctx.stroke(seams);
      const holes = new Path2D();
      for (const [x0, y0, rows] of [
        [16.2, 69, 5],
        [66, 62, 3],
      ] as const) {
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < 4; c++) {
            const cx = x0 + c * 2.6 + (r % 2) * 1.3;
            const cy = y0 + r * 2.4;
            holes.moveTo(cx + 0.6, cy);
            holes.arc(cx, cy, 0.6, 0, Math.PI * 2);
          }
        }
      }
      ctx.fillStyle = "#3d424b";
      ctx.fill(holes);
      ctx.restore();
    },
  );
  detail.repeat.set(1 / (MARK_W * SCALE), 1 / (MARK_H * SCALE));
  detail.offset.set(0.5, 0.5);
  detail.anisotropy = 8;
  const bandTop = new THREE.MeshPhysicalMaterial({
    map: detail,
    roughness: 0.26,
    clearcoat: 0.8,
    clearcoatRoughness: 0.18,
  });
  if (bandOutline.length > 0)
    press.add(
      shadowed(
        new THREE.Mesh(
          extrudeUp(new THREE.Shape(bandOutline), BAND, 0.08, 14),
          [bandTop, white],
        ),
      ),
    );

  const tips: Array<THREE.MeshStandardMaterial> = [];
  for (const [px, py, h] of [
    [69, 30, 2.6],
    [72.5, 37, 2.15],
  ] as const) {
    const spot = toPlan(px, py);
    const z = -spot.y;
    for (const [radius, height, y] of [
      [0.035, h, BAND + h / 2],
      [0.075, 0.36, BAND + h * 0.74],
      [0.12, 0.08, BAND + 0.04],
    ] as const) {
      const piece = new THREE.Mesh(
        new THREE.CylinderGeometry(radius, radius * 1.12, height, 14),
        rod,
      );
      piece.position.set(spot.x, y, z);
      piece.castShadow = true;
      press.add(piece);
    }
    const tip = new THREE.MeshStandardMaterial({
      color: 0x40_24_1c,
      emissive: 0xff_4a_10,
      emissiveIntensity: 0.4,
      roughness: 0.3,
    });
    tips.push(tip);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.065, 16, 12), tip);
    bulb.position.set(spot.x, BAND + h + 0.04, z);
    press.add(bulb);
  }

  const front = sides(offsetLoop(outline, 0.012)).find((side) => side.front);
  const labelMaterial = new THREE.MeshStandardMaterial({
    transparent: true,
    roughness: 0.4,
    emissive: 0xff_5a_1f,
    emissiveIntensity: 0.4,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  });
  if (front != null) {
    const y0 = 0.62;
    const y1 = BODY_TOP - 0.12;
    const path =
      (front.points[0]?.x ?? 0) > (front.points.at(-1)?.x ?? 0)
        ? front.points.toReversed()
        : front.points;
    const strip = ribbon(path, y0, y1);
    const width = 4096;
    const height = Math.round((width * (y1 - y0)) / strip.length);
    const k = height / (y1 - y0);
    const paint = (ctx: CanvasRenderingContext2D, isGlow: boolean) => {
      const left = width * 0.2;
      const spacing = 0.11 * k;
      ctx.font = `500 ${Math.round(0.42 * k)}px "Fira Sans"`;
      ctx.letterSpacing = `${Math.round(spacing)}px`;
      ctx.textBaseline = "middle";
      const span =
        Math.max(
          ctx.measureText("SVELTE").width,
          ctx.measureText("NATIVE").width,
        ) - spacing;
      const gap = 0.085 * k;
      const cols = Math.floor((span - gap / 2 - 0.05 * k) / gap) + 1;
      ctx.fillStyle = isGlow ? "#ff7a35" : "rgba(70, 22, 14, 0.82)";
      dots(ctx, left, 0.16 * k, cols, k);
      dots(ctx, left, 1.43 * k, cols, k);
      if (isGlow) return;
      ctx.fillStyle = "rgba(40, 14, 10, 0.85)";
      const bracket = new Path2D();
      bracket.roundRect(left - 0.3 * k, 0.7 * k, 0.12 * k, 0.38 * k, 0.03 * k);
      ctx.fill(bracket);
      for (const [word, y] of [
        ["SVELTE", 0.66],
        ["NATIVE", 1.12],
      ] as const) {
        ctx.fillStyle = "rgba(120, 30, 12, 0.35)";
        ctx.fillText(word, left + 0.02 * k, y * k + 0.025 * k);
        ctx.fillStyle = "#fbf4f1";
        ctx.fillText(word, left, y * k);
      }
    };
    labelMaterial.map = canvasTexture(width, height, (ctx) =>
      paint(ctx, false),
    );
    labelMaterial.emissiveMap = canvasTexture(width, height, (ctx) => {
      ctx.fillStyle = "#000000";
      ctx.fillRect(0, 0, width, height);
      paint(ctx, true);
    });
    group.add(new THREE.Mesh(strip.geometry, labelMaterial));
  }

  const glow = new THREE.PointLight(0xff_6a_1a, 0, 9, 1.6);
  glow.position.set(MACHINE.left - 0.4, 1.1, 0.3);
  const exit = new THREE.PointLight(0xff_7a_2a, 0, 6, 1.8);
  exit.position.set(MACHINE.right + 0.3, 1.1, 0.3);
  group.add(glow, exit);

  let pulse = 0;
  function update(phase: number, dt: number) {
    pulse = Math.max(0, pulse - dt * 1.3);
    const stamp = Math.sin(Math.min(1, (1 - pulse) * 1.7) * Math.PI) * pulse;
    press.position.y = FLOOR - stamp * 0.2;
    const flicker = 0.92 + 0.08 * Math.sin(phase * 68) * Math.sin(phase * 38);
    glow.intensity = (26 + pulse * 50) * flicker;
    exit.intensity = 10 + pulse * 18;
    tunnelMaterial.color.setScalar((0.85 + pulse * 0.45) * flicker);
    labelMaterial.emissiveIntensity =
      0.5 + pulse * 2.2 + 0.2 * Math.sin(phase * 11);
    const blink = 0.5 + 0.5 * Math.sin(phase * 18);
    for (const [i, tip] of tips.entries())
      tip.emissiveIntensity =
        0.6 + (i === 0 ? blink : 1 - blink) * 2.4 + pulse * 2;
  }

  return {
    group,
    update,
    work: () => {
      pulse = 1;
    },
  };
}
