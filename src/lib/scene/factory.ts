import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { BELT, createBelt } from "#lib/scene/belt.js";
import { createMachine, MACHINE } from "#lib/scene/machine.js";
import { createParts } from "#lib/scene/parts.js";
import { createPhone } from "#lib/scene/phone.js";
import { canvasTexture } from "#lib/scene/shapes.js";

const SPEED = 1;
const SPACING = 2.05;
const INTAKE = 1.25;
const ELEVATION = 0.58;
const YAW = 0.46;

export async function mountFactory(canvas: HTMLCanvasElement) {
  await document.fonts.load('500 64px "Fira Sans"');

  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: "high-performance",
  });
  renderer.setClearColor(0x00_00_00, 0);
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.26;
  pmrem.dispose();

  const camera = new THREE.PerspectiveCamera(13, 1, 1, 600);
  const dir = new THREE.Vector3(
    -Math.sin(YAW) * Math.cos(ELEVATION),
    Math.sin(ELEVATION),
    Math.cos(YAW) * Math.cos(ELEVATION),
  );
  const facing = new THREE.Vector3(dir.x, 0, dir.z).normalize();

  scene.add(new THREE.HemisphereLight(0xd8_e2_ff, 0x1a_14_12, 0.2));
  const sun = new THREE.DirectionalLight(0xff_f1_e6, 4.2);
  sun.position.set(-7, 16, 11);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, {
    left: -26,
    right: 26,
    top: 16,
    bottom: -16,
    near: 1,
    far: 70,
  });
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.025;
  sun.shadow.radius = 4;
  scene.add(sun, sun.target);
  const warm = new THREE.DirectionalLight(0xff_84_66, 3.2);
  warm.position.set(16, 5, -9);
  const cool = new THREE.DirectionalLight(0x9d_b4_ff, 0.9);
  cool.position.set(-16, 7, 12);
  scene.add(warm, cool);

  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(400, 400),
    new THREE.ShadowMaterial({ color: 0x04_05_07, opacity: 0.58 }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);
  const blob = canvasTexture(256, 256, (ctx) => {
    const g = ctx.createRadialGradient(128, 128, 8, 128, 128, 128);
    g.addColorStop(0, "rgba(0, 0, 0, 0.7)");
    g.addColorStop(0.5, "rgba(0, 0, 0, 0.28)");
    g.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
  });
  const blobMaterial = new THREE.MeshBasicMaterial({
    map: blob,
    transparent: true,
    depthWrite: false,
  });
  function contactShadow(x: number, z: number, w: number, d: number, yaw = 0) {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, d), blobMaterial);
    mesh.rotation.set(-Math.PI / 2, 0, yaw);
    mesh.position.set(x, 0.004, z);
    scene.add(mesh);
  }

  const phoneCenter = new THREE.Vector3(11.4, 0, -5.6);
  const points = [
    new THREE.Vector3(-48, 0, -13.4),
    new THREE.Vector3(-33, 0, -8.6),
    new THREE.Vector3(-20, 0, -4.2),
    new THREE.Vector3(-11, 0, -0.9),
    new THREE.Vector3(-5.6, 0, 0),
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(5.6, 0, 0),
    new THREE.Vector3(8.1, 0, -0.4),
    phoneCenter.clone().addScaledVector(facing, 3.1),
    phoneCenter.clone().addScaledVector(facing, 0.4),
  ];
  const belt = createBelt(points, renderer);
  scene.add(belt.group);

  const machine = createMachine();
  scene.add(machine.group);
  contactShadow(0, 0, 11, 12);

  const phone = createPhone(renderer, window.innerWidth < 800 ? 1.6 : 2);
  phone.group.position.copy(phoneCenter);
  phone.group.rotation.y = Math.atan2(facing.x, facing.z);
  scene.add(phone.group);
  phone.group.updateMatrixWorld(true);
  contactShadow(phoneCenter.x, phoneCenter.z, 6.5, 4, phone.group.rotation.y);
  const port = phone.port().clone();

  const sIn = belt.sAtX(MACHINE.left - 0.9);
  const sOut = belt.sAtX(MACHINE.right + 0.9);
  const sEnd = belt.total;
  const parts = createParts();
  const steps = phone.screen.steps;
  const cycle = (steps * SPACING) / SPEED;
  const count = Math.ceil((sEnd / SPACING + 1) / steps) * steps;
  const loop = count * SPACING;
  const items: Array<{
    raw: THREE.Mesh;
    box: THREE.Mesh;
    prev: number;
    offset: number;
    yaw: number;
  }> = [];
  for (let i = 0; i < count; i++) {
    const geometry = parts.raw[(i % steps) % parts.raw.length] ?? parts.raw[0];
    if (geometry == null) continue;
    const raw = new THREE.Mesh(geometry, parts.materials);
    const box = new THREE.Mesh(parts.box, parts.boxMaterials);
    raw.castShadow = true;
    box.castShadow = true;
    scene.add(raw, box);
    items.push({
      raw,
      box,
      prev: -1,
      offset: i * SPACING,
      yaw: ((((i % steps) * 7919) % 100) / 100 - 0.5) * 0.8,
    });
  }

  const point = new THREE.Vector3();
  const tangent = new THREE.Vector3();

  function pose(mesh: THREE.Mesh, s: number, yaw: number) {
    const u = Math.min(s, sEnd) / belt.total;
    belt.curve.getPointAt(u, point);
    belt.curve.getTangentAt(u, tangent);
    mesh.position.set(point.x, BELT.top, point.z);
    mesh.rotation.set(0, Math.atan2(-tangent.z, tangent.x) + yaw, 0);
    mesh.scale.setScalar(1.25);
    if (s <= sEnd - INTAKE) return;
    const q = (s - (sEnd - INTAKE)) / INTAKE;
    const e = q * q * (3 - 2 * q);
    mesh.position.lerp(port, e * e);
    mesh.position.y =
      BELT.top + (port.y - BELT.top) * e + Math.sin(q * Math.PI) * 0.18;
    mesh.scale.setScalar(1.25 * (1 - 0.88 * e * e));
  }

  function place(time: number) {
    for (const item of items) {
      const s = (item.offset + time * SPEED) % loop;
      const hasPrevious = item.prev >= 0;
      if (hasPrevious && item.prev < sEnd && s >= sEnd) phone.deliver(time);
      if (hasPrevious && item.prev < sIn && s >= sIn) machine.work();
      item.prev = s;
      const isRaw = s < sIn;
      const isBox = s >= sOut && s < sEnd;
      item.raw.visible = isRaw;
      item.box.visible = isBox;
      if (isRaw) pose(item.raw, s, item.yaw);
      else if (isBox) pose(item.box, s, 0);
    }
  }

  const view = { target: new THREE.Vector3(), distance: 80 };
  const keyBox = new THREE.Box3();
  const corners: Array<THREE.Vector3> = Array.from(
    { length: 8 },
    () => new THREE.Vector3(),
  );
  const ndc = new THREE.Vector3();
  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  const up = new THREE.Vector3(0, 1, 0);

  function frame(width: number, height: number) {
    const isWide = width / height >= 1.25;
    camera.aspect = width / height;
    camera.clearViewOffset();
    keyBox.makeEmpty();
    keyBox.expandByPoint(new THREE.Vector3(MACHINE.left - 0.5, 0, -3.4));
    keyBox.expandByPoint(
      new THREE.Vector3(MACHINE.right + 0.5, MACHINE.height + 2.4, 3.4),
    );
    keyBox.expandByObject(phone.group);
    let k = 0;
    for (const x of [keyBox.min.x, keyBox.max.x])
      for (const y of [keyBox.min.y, keyBox.max.y])
        for (const z of [keyBox.min.z, keyBox.max.z])
          corners[k++]?.set(x, y, z);
    keyBox.getCenter(view.target);
    const fitW = isWide ? 0.6 : 0.95;
    const fitH = isWide ? 0.78 : 0.86;
    const lo = new THREE.Vector2();
    const hi = new THREE.Vector2();
    for (let pass = 0; pass < 5; pass++) {
      camera.position.copy(view.target).addScaledVector(dir, view.distance);
      camera.lookAt(view.target);
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld();
      lo.set(Infinity, Infinity);
      hi.set(-Infinity, -Infinity);
      for (const c of corners) {
        ndc.copy(c).project(camera);
        lo.min(new THREE.Vector2(ndc.x, ndc.y));
        hi.max(new THREE.Vector2(ndc.x, ndc.y));
      }
      view.distance *= Math.max(
        (hi.x - lo.x) / (2 * fitW),
        (hi.y - lo.y) / (2 * fitH),
      );
    }
    const want = isWide
      ? new THREE.Vector2(0.37, -0.1)
      : new THREE.Vector2(0.02, 0.02);
    const cx = (lo.x + hi.x) / 2;
    const cy = (lo.y + hi.y) / 2;
    camera.setViewOffset(
      width,
      height,
      ((cx - want.x) * width) / 2,
      ((want.y - cy) * height) / 2,
      width,
      height,
    );
    sun.target.position.copy(view.target).setY(0);
    sun.position.copy(view.target).add(new THREE.Vector3(-11, 19, 5));
  }

  let dpr = Math.min(window.devicePixelRatio, 1.75);
  function resize() {
    const rect = canvas.getBoundingClientRect();
    const width = Math.max(1, Math.round(rect.width));
    const height = Math.max(1, Math.round(rect.height));
    renderer.setPixelRatio(dpr);
    renderer.setSize(width, height, false);
    frame(width, height);
  }

  const offset = new THREE.Vector3();
  function render() {
    offset
      .crossVectors(dir, up)
      .normalize()
      .multiplyScalar(pointer.x * view.distance * 0.01);
    camera.position
      .copy(view.target)
      .addScaledVector(dir, view.distance)
      .add(offset)
      .addScaledVector(up, pointer.y * view.distance * 0.006);
    camera.lookAt(view.target);
    renderer.render(scene, camera);
  }

  let clock = 0;
  function animate(dt: number) {
    clock += dt;
    place(clock);
    machine.update((clock / cycle) * Math.PI * 2, dt);
    phone.update(clock, dt);
    belt.texture.offset.x = -((clock * SPEED) / BELT.tile) % 1;
    pointer.x += (pointer.tx - pointer.x) * Math.min(1, dt * 2.5);
    pointer.y += (pointer.ty - pointer.y) * Math.min(1, dt * 2.5);
  }

  let isRunning = false;
  let isVisible = true;
  let last = 0;
  let sampled = 0;
  let slow = 0;
  function tick(now: number) {
    const dt = last === 0 ? 1 / 60 : Math.min(0.05, (now - last) / 1000);
    last = now;
    animate(dt);
    render();
    sampled++;
    if (sampled > 30 && dt > 0.026) slow++;
    if (sampled < 150) return;
    if (slow > 60 && dpr > 1) {
      dpr = Math.max(1, dpr * 0.72);
      resize();
    }
    sampled = 0;
    slow = 0;
  }

  function still() {
    renderer.setAnimationLoop(null);
    isRunning = false;
    clock = 4.4;
    for (const item of items) item.prev = -1;
    place(clock);
    phone.complete(clock);
    machine.update((clock / cycle) * Math.PI * 2, 0);
    render();
  }

  function sync() {
    if (motion.matches) {
      still();
      return;
    }
    const isShould = isVisible && !document.hidden;
    if (isShould && !isRunning) {
      isRunning = true;
      last = 0;
      renderer.setAnimationLoop(tick);
    } else if (!isShould && isRunning) {
      isRunning = false;
      renderer.setAnimationLoop(null);
    }
  }

  resize();
  if (motion.matches) still();
  else {
    for (let i = 0; i < 4; i++) phone.deliver(0);
    animate(0);
    render();
  }

  const resizer = new ResizeObserver(() => {
    resize();
    if (!isRunning) render();
  });
  resizer.observe(canvas);
  const watcher = new IntersectionObserver((entries) => {
    for (const entry of entries) isVisible = entry.isIntersecting;
    sync();
  });
  watcher.observe(canvas);
  const follow = (event: PointerEvent) => {
    pointer.tx = (event.clientX / window.innerWidth) * 2 - 1;
    pointer.ty = (event.clientY / window.innerHeight) * 2 - 1;
  };
  document.addEventListener("visibilitychange", sync);
  motion.addEventListener("change", sync);
  addEventListener("pointermove", follow, { passive: true });
  sync();

  return () => {
    renderer.setAnimationLoop(null);
    resizer.disconnect();
    watcher.disconnect();
    document.removeEventListener("visibilitychange", sync);
    motion.removeEventListener("change", sync);
    removeEventListener("pointermove", follow);
    scene.traverse((object) => {
      if (
        object instanceof THREE.Mesh &&
        object.geometry instanceof THREE.BufferGeometry
      )
        object.geometry.dispose();
    });
    renderer.dispose();
  };
}
