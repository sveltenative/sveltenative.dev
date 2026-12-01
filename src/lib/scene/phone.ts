import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { createPhoneScreen } from "#lib/scene/phone-screen.js";
import { roundedShape, slab } from "#lib/scene/shapes.js";

export const PHONE = {
  width: 3.8,
  height: 7.95,
  depth: 0.44,
  lean: 0.1,
  dock: 0.5,
};

function flatUvs(
  geometry: THREE.BufferGeometry,
  width: number,
  height: number,
) {
  const uv = geometry.getAttribute("uv");
  const position = geometry.getAttribute("position");
  for (let i = 0; i < position.count; i++)
    uv.setXY(
      i,
      (position.getX(i) + width / 2) / width,
      (position.getY(i) + height / 2) / height,
    );
  return geometry;
}

export function createPhone(renderer: THREE.WebGLRenderer, scale: number) {
  const { width, height, depth } = PHONE;
  const group = new THREE.Group();
  const device = new THREE.Group();
  device.position.y = PHONE.dock + height / 2 - 0.02;
  device.rotation.x = -PHONE.lean;
  group.add(device);

  const titanium = new THREE.MeshPhysicalMaterial({
    color: 0x55_57_5d,
    metalness: 0.9,
    roughness: 0.28,
    clearcoat: 0.4,
  });
  const frame = new THREE.ExtrudeGeometry(
    roundedShape(width - 0.1, height - 0.1, 0.62),
    {
      depth: depth - 0.1,
      bevelEnabled: true,
      bevelThickness: 0.05,
      bevelSize: 0.05,
      bevelSegments: 6,
      curveSegments: 24,
    },
  );
  frame.translate(0, 0, -depth / 2 + 0.05);
  const body = new THREE.Mesh(frame, titanium);
  body.castShadow = true;
  device.add(body);

  const glass = new THREE.Mesh(
    new THREE.ShapeGeometry(roundedShape(width - 0.06, height - 0.06, 0.6), 24),
    new THREE.MeshPhysicalMaterial({
      color: 0x04_04_05,
      roughness: 0.05,
      clearcoat: 1,
    }),
  );
  glass.position.z = depth / 2 + 0.002;
  device.add(glass);

  const screen = createPhoneScreen(scale);
  const { texture } = screen;
  texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
  const sh = height - 0.26;
  const sw = sh * screen.aspect;
  const display = new THREE.Mesh(
    flatUvs(new THREE.ShapeGeometry(roundedShape(sw, sh, 0.5), 24), sw, sh),
    new THREE.MeshBasicMaterial({ map: texture, toneMapped: false }),
  );
  display.position.z = depth / 2 + 0.004;
  device.add(display);
  const reflection = new THREE.Mesh(
    new THREE.ShapeGeometry(roundedShape(sw, sh, 0.5), 24),
    new THREE.MeshPhysicalMaterial({
      color: 0x00_00_00,
      transparent: true,
      opacity: 0.06,
      roughness: 0.04,
      clearcoat: 1,
      depthWrite: false,
    }),
  );
  reflection.position.z = depth / 2 + 0.006;
  device.add(reflection);
  const spill = new THREE.PointLight(0xb4_cc_ff, 7, 6, 1.6);
  spill.position.set(0, -height / 2 + 0.6, depth / 2 + 1.1);
  device.add(spill);

  for (const [x, y, h] of [
    [-1, 2.05, 0.42],
    [-1, 1.25, 0.72],
    [-1, 0.35, 0.72],
    [1, 1.4, 1.1],
  ] as const) {
    const button = new THREE.Mesh(
      new RoundedBoxGeometry(0.06, h, 0.15, 2, 0.025),
      titanium,
    );
    button.position.set(x * (width / 2 + 0.015), y, 0);
    device.add(button);
  }

  const portMaterial = new THREE.MeshBasicMaterial({
    color: 0xff_5a_1f,
    toneMapped: false,
  });
  const port = new THREE.Mesh(
    new RoundedBoxGeometry(0.56, 0.07, 0.13, 2, 0.03),
    portMaterial,
  );
  port.position.set(0, -height / 2 + 0.01, 0.02);
  device.add(port);

  const dock = new THREE.Mesh(
    slab(width + 1.1, 2.1, 0.7, PHONE.dock, 0.07),
    new THREE.MeshStandardMaterial({
      color: 0x2c_34_42,
      roughness: 0.5,
      metalness: 0.25,
    }),
  );
  dock.position.z = -0.2;
  dock.castShadow = true;
  dock.receiveShadow = true;
  group.add(dock);
  const strip = new THREE.Mesh(
    new RoundedBoxGeometry(width + 0.4, 0.04, 0.05, 1, 0.015),
    new THREE.MeshBasicMaterial({ color: 0xff_5a_1f, toneMapped: false }),
  );
  strip.position.set(0, PHONE.dock - 0.12, 0.86);
  group.add(strip);

  const portWorld = new THREE.Vector3();
  let arrival = 0;

  function update(time: number, dt: number) {
    arrival = Math.max(0, arrival - dt * 2.2);
    portMaterial.color
      .setRGB(1, 0.35, 0.12)
      .multiplyScalar(0.75 + arrival * 2.4);
    screen.update(time);
  }

  return {
    group,
    screen,
    update,
    port: () => port.getWorldPosition(portWorld),
    deliver: (time: number) => {
      arrival = 1;
      screen.deliver();
      screen.update(time);
    },
    complete: (time: number) => {
      screen.complete();
      screen.update(time);
    },
  };
}
