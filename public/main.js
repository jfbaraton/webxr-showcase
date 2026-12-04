import * as THREE from "three";
import { VRButton } from "three/addons/webxr/VRButton.js";

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87ceeb);
scene.fog = new THREE.Fog(0x87ceeb, 65, 160);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.xr.enabled = true;
renderer.xr.setReferenceSpaceType("local-floor");
document.body.appendChild(renderer.domElement);
document.body.appendChild(
  VRButton.createButton(renderer, {
    optionalFeatures: ["hand-tracking", "local-floor"],
  }),
);
scene.add(new THREE.HemisphereLight(0xffffff, 0x9b8052, 2));
const sun = new THREE.DirectionalLight(0xfff3d5, 2);
sun.position.set(15, 25, 10);
scene.add(sun);
// Procedural sand keeps the scene self-contained.
const canvas = document.createElement("canvas");
canvas.width = canvas.height = 256;
const ctx = canvas.getContext("2d");
ctx.fillStyle = "#dfc28a";
ctx.fillRect(0, 0, 256, 256);
for (let i = 0; i < 18000; i++) {
  const c = Math.random() > 0.5 ? 255 : 105;
  ctx.fillStyle = `rgba(${c},${(c * 0.85) | 0},${(c * 0.6) | 0},${Math.random() * 0.13})`;
  ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
}
const sand = new THREE.CanvasTexture(canvas);
sand.wrapS = sand.wrapT = THREE.RepeatWrapping;
sand.repeat.set(90, 90);
sand.colorSpace = THREE.SRGBColorSpace;
const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(200, 200),
  new THREE.MeshStandardMaterial({ map: sand, roughness: 1 }),
);
ground.rotation.x = -Math.PI / 2;
scene.add(ground);
const lineMat = new THREE.MeshStandardMaterial({ color: 0x2061a5 });
function box(w, h, d, x, y, z, mat) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  scene.add(m);
  return m;
}
// Court is 8 by 16 metres; net crosses its centre.
for (const x of [-4, 4]) box(0.07, 0.012, 16, x, 0.012, 0, lineMat);
for (const z of [-8, 8]) box(8, 0.012, 0.07, 0, 0.012, z, lineMat);
const postMat = new THREE.MeshStandardMaterial({ color: 0xf5f2e7 });
for (const x of [-4.3, 4.3]) box(0.1, 2.55, 0.1, x, 1.275, 0, postMat);
const netMat = new THREE.MeshStandardMaterial({
  color: 0x25313b,
  side: THREE.DoubleSide,
});
for (let x = -4.25; x <= 4.26; x += 0.2)
  box(0.012, 1, 0.012, x, 1.94, 0, netMat);
for (let y = 1.44; y <= 2.45; y += 0.2) box(8.5, 0.012, 0.012, 0, y, 0, netMat);
box(8.5, 0.07, 0.045, 0, 2.44, 0, postMat);
const rig = new THREE.Group();
rig.position.set(0, 0, 5);
scene.add(rig);
const camera = new THREE.PerspectiveCamera(
  70,
  innerWidth / innerHeight,
  0.05,
  250,
);
camera.position.y = 1.65;
rig.add(camera);
const handMat = new THREE.MeshStandardMaterial({ color: 0xffc49b });
const hands = [];
for (let i = 0; i < 2; i++) {
  const controller = renderer.xr.getController(i);
  rig.add(controller);
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 12), handMat);
  rig.add(mesh);
  hands.push({
    controller,
    mesh,
    prev: new THREE.Vector3(),
    velocity: new THREE.Vector3(),
    position: new THREE.Vector3(),
    initialized: false,
  });
}
const ball = new THREE.Mesh(
  new THREE.SphereGeometry(0.21, 32, 20),
  new THREE.MeshStandardMaterial({ color: 0xfff5dc, roughness: 0.65 }),
);
ball.position.set(0, 2.5, 2);
scene.add(ball);
// Coloured curved panels make the sphere easy to read in VR.
for (let i = 0; i < 6; i++) {
  const panel = new THREE.Mesh(
    new THREE.SphereGeometry(0.212, 24, 12, (i * Math.PI) / 3, 0.9, 0, Math.PI),
    new THREE.MeshStandardMaterial({ color: i % 2 ? 0x1479c9 : 0xf6c830 }),
  );
  ball.add(panel);
}
const velocity = new THREE.Vector3(0, 0, 0),
  keys = {};
addEventListener("keydown", (e) => {
  keys[e.code] = true;
  if (e.code === "Space") {
    velocity.y = 6;
    velocity.z = -4;
  }
});
addEventListener("keyup", (e) => (keys[e.code] = false));
const status = document.querySelector("#status");
status.textContent = navigator.xr
  ? "Use Enter VR to begin."
  : "WebXR unavailable here; desktop preview is available.";
const temp = new THREE.Vector3(),
  forward = new THREE.Vector3();
let last = 0;
function tick(t, frame) {
  const dt = Math.min((t - last) / 1000 || 0, 0.033);
  last = t;
  let mx = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0),
    mz = (keys.KeyS ? 1 : 0) - (keys.KeyW ? 1 : 0),
    turn = (keys.ArrowLeft ? 1 : 0) - (keys.ArrowRight ? 1 : 0);
  const session = renderer.xr.getSession();
  if (session) {
    for (const source of session.inputSources) {
      const a = source.gamepad?.axes;
      if (!a) continue;
      const x = a.length >= 4 ? a[2] : a[0],
        y = a.length >= 4 ? a[3] : a[1];
      if (source.handedness === "left") {
        mx += Math.abs(x) > 0.15 ? x : 0;
        mz += Math.abs(y) > 0.15 ? y : 0;
      }
      if (source.handedness === "right") turn -= Math.abs(x) > 0.2 ? x : 0;
    }
  }
  rig.rotation.y += turn * 1.8 * dt;
  const pose = frame?.getViewerPose(renderer.xr.getReferenceSpace());
  if (pose) {
    const q = pose.transform.orientation;
    forward
      .set(0, 0, -1)
      .applyQuaternion(new THREE.Quaternion(q.x, q.y, q.z, q.w))
      .applyQuaternion(rig.quaternion);
  } else {
    camera.getWorldDirection(forward);
  }
  forward.y = 0;
  if (forward.lengthSq() < 0.0001)
    forward.set(0, 0, -1).applyQuaternion(rig.quaternion);
  forward.normalize();
  const right = new THREE.Vector3(-forward.z, 0, forward.x);
  rig.position
    .addScaledVector(forward, -mz * 3 * dt)
    .addScaledVector(right, mx * 3 * dt);
  rig.position.x = THREE.MathUtils.clamp(rig.position.x, -95, 95);
  rig.position.z = THREE.MathUtils.clamp(rig.position.z, -95, 95);
  hands.forEach((h, i) => {
    const source =
      session &&
      [...session.inputSources].find(
        (s) => s.handedness === (i === 0 ? "left" : "right"),
      );
    if (source) {
      h.controller.getWorldPosition(h.position);
    } else {
      h.position
        .set(i === 0 ? -0.35 : 0.35, -0.3, -0.55)
        .applyMatrix4(camera.matrixWorld);
    }
    if (h.initialized && dt > 0)
      h.velocity
        .copy(h.position)
        .sub(h.prev)
        .divideScalar(dt)
        .clampLength(0, 12);
    h.prev.copy(h.position);
    h.initialized = true;
    rig.worldToLocal(h.mesh.position.copy(h.position));
  });
  velocity.y -= 9.81 * dt;
  ball.position.addScaledVector(velocity, dt);
  ball.rotation.x += velocity.z * dt;
  ball.rotation.z -= velocity.x * dt;
  if (ball.position.y < 0.21) {
    ball.position.y = 0.21;
    if (velocity.y < 0) velocity.y *= -0.7;
    velocity.x *= 0.98;
    velocity.z *= 0.98;
  }
  // Net volume and player capsule approximation.
  if (
    Math.abs(ball.position.x) < 4.4 &&
    ball.position.y > 1.23 &&
    ball.position.y < 2.66 &&
    Math.abs(ball.position.z) < 0.23
  ) {
    ball.position.z = ball.position.z >= 0 ? 0.23 : -0.23;
    velocity.z = (ball.position.z > 0 ? 1 : -1) * Math.abs(velocity.z) * 0.6;
  }
  camera.getWorldPosition(temp);
  const dx = ball.position.x - temp.x,
    dz = ball.position.z - temp.z,
    dist = Math.hypot(dx, dz);
  if (
    dist < 0.46 &&
    ball.position.y < temp.y + 0.15 &&
    ball.position.y > 0.21
  ) {
    const nx = dist ? dx / dist : 1,
      nz = dist ? dz / dist : 0;
    ball.position.x = temp.x + nx * 0.46;
    ball.position.z = temp.z + nz * 0.46;
    velocity.x += nx * 2;
    velocity.z += nz * 2;
  }
  for (const h of hands) {
    const delta = ball.position.clone().sub(h.position),
      d = delta.length();
    if (d < 0.33) {
      delta.normalize();
      if (!d) delta.set(0, 1, 0);
      ball.position.copy(h.position).addScaledVector(delta, 0.33);
      const impulse = Math.max(2, h.velocity.dot(delta) + 2);
      velocity.addScaledVector(delta, impulse);
      velocity.y = Math.max(velocity.y, 2);
    }
  }
  if (
    ball.position.y < -10 ||
    Math.abs(ball.position.x) > 98 ||
    Math.abs(ball.position.z) > 98
  ) {
    ball.position.set(0, 2.5, 2);
    velocity.set(0, 0, 0);
  }
  renderer.render(scene, camera);
}
renderer.setAnimationLoop(tick);
addEventListener("resize", () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});
