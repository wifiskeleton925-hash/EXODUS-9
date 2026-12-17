import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { createBridgeMaterials } from './materials.js';
import { buildBridgeScene } from './bridgeScene.js';

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
document.body.appendChild(renderer.domElement);

const mats = createBridgeMaterials();
const world = buildBridgeScene(mats);

const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(world.scene, world.camera));

const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(window.innerWidth, window.innerHeight),
  0.65,
  0.4,
  0.82
);
composer.addPass(bloomPass);

let throttle = 0.45;
let headlightOn = true;
let targetYaw = 0;
let targetPitch = -0.05;
let currentYaw = 0;
let currentPitch = -0.05;

const keys = {};
window.addEventListener('keydown', (e) => {
  keys[e.code] = true;
  if (e.code === 'KeyF') headlightOn = !headlightOn;
});
window.addEventListener('keyup', (e) => (keys[e.code] = false));

window.addEventListener('mousemove', (e) => {
  const nx = (e.clientX / window.innerWidth) * 2 - 1;
  const ny = (e.clientY / window.innerHeight) * 2 - 1;
  targetYaw = -nx * 0.65;
  targetPitch = -0.05 - ny * 0.35;
});

window.addEventListener('resize', () => {
  world.camera.aspect = window.innerWidth / window.innerHeight;
  world.camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  composer.setSize(window.innerWidth, window.innerHeight);
});

const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  const elapsed = clock.getElapsedTime();

  if (keys['KeyW'] || keys['ArrowUp']) throttle = Math.min(1, throttle + 0.45 * dt);
  if (keys['KeyS'] || keys['ArrowDown']) throttle = Math.max(0, throttle - 0.45 * dt);

  currentYaw += (targetYaw - currentYaw) * 6 * dt;
  currentPitch += (targetPitch - currentPitch) * 6 * dt;
  world.camera.rotation.order = 'YXZ';
  world.camera.rotation.y = currentYaw;
  world.camera.rotation.x = currentPitch;

  world.update(dt, elapsed, throttle, headlightOn);
  composer.render();
}

animate();
