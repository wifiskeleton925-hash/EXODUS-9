import * as THREE from 'three';

export function buildBridgeScene(mats) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x060b12);
  scene.fog = new THREE.FogExp2(0x0a131f, 0.014);

  const camera = new THREE.PerspectiveCamera(68, window.innerWidth / window.innerHeight, 0.1, 250);
  camera.position.set(0, 1.55, 1.15);

  const cabinGroup = new THREE.Group();
  scene.add(cabinGroup);

  const floor = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.15, 3.6), mats.darkSteel);
  floor.position.set(0, 0, 0.2);
  floor.receiveShadow = true;
  cabinGroup.add(floor);

  const roof = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.18, 3.7), mats.armorMetal);
  roof.position.set(0, 2.35, 0.2);
  roof.castShadow = true;
  cabinGroup.add(roof);

  [-1.65, 1.65].forEach((x) => {
    const wall = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.35, 3.6), mats.armorMetal);
    wall.position.set(x, 1.18, 0.2);
    wall.castShadow = true;
    wall.receiveShadow = true;
    cabinGroup.add(wall);
  });

  const frontLower = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.05, 0.25), mats.armorMetal);
  frontLower.position.set(0, 0.52, -1.35);
  frontLower.castShadow = true;
  frontLower.receiveShadow = true;
  cabinGroup.add(frontLower);

  [-1.1, 0, 1.1].forEach((x) => {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.35, 0.22), mats.darkSteel);
    pillar.position.set(x, 1.68, -1.35);
    pillar.castShadow = true;
    cabinGroup.add(pillar);
  });

  const windshield = new THREE.Mesh(new THREE.PlaneGeometry(3.1, 1.25), mats.glass);
  windshield.position.set(0, 1.68, -1.32);
  cabinGroup.add(windshield);

  const desk = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.25, 0.85), mats.darkSteel);
  desk.position.set(0, 0.95, -0.95);
  desk.castShadow = true;
  desk.receiveShadow = true;
  cabinGroup.add(desk);

  const monitorFrame = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.62, 0.08), mats.darkSteel);
  monitorFrame.position.set(-0.45, 1.28, -0.95);
  monitorFrame.rotation.x = -0.28;
  monitorFrame.castShadow = true;
  cabinGroup.add(monitorFrame);

  const screenMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.06, 0.54), mats.radarScreen);
  screenMesh.position.set(-0.45, 1.29, -0.90);
  screenMesh.rotation.x = -0.28;
  cabinGroup.add(screenMesh);

  for (let i = 0; i < 6; i++) {
    const btn = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.03, 0.08),
      i % 2 === 0 ? mats.glowCyan : mats.glowOrange
    );
    btn.position.set(0.25 + i * 0.14, 1.08, -0.78);
    cabinGroup.add(btn);
  }

  const throttlePivot = new THREE.Group();
  throttlePivot.position.set(0.65, 1.06, -0.98);
  cabinGroup.add(throttlePivot);

  const leverStick = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.028, 0.34, 12), mats.armorMetal);
  leverStick.position.set(0, 0.17, 0);
  leverStick.castShadow = true;
  throttlePivot.add(leverStick);

  const leverHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.18, 12), mats.glowOrange);
  leverHandle.rotation.z = Math.PI / 2;
  leverHandle.position.set(0, 0.34, 0);
  throttlePivot.add(leverHandle);

  const ambient = new THREE.AmbientLight(0x162436, 0.7);
  scene.add(ambient);

  const cabinLampMesh = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.04, 0.14), mats.glowOrange);
  cabinLampMesh.position.set(0, 2.24, -0.3);
  cabinGroup.add(cabinLampMesh);

  const cabinLight = new THREE.PointLight(0xff7722, 2.4, 6.5);
  cabinLight.position.set(0, 2.1, -0.3);
  cabinLight.castShadow = true;
  cabinLight.shadow.mapSize.set(2048, 2048);
  cabinLight.shadow.bias = -0.001;
  cabinGroup.add(cabinLight);

  const screenLight = new THREE.PointLight(0x00d8ff, 1.1, 3.0);
  screenLight.position.set(-0.45, 1.45, -0.75);
  cabinGroup.add(screenLight);

  const headlight = new THREE.SpotLight(0xdbeeff, 95, 160, Math.PI / 5, 0.45, 1.2);
  headlight.position.set(0, 1.8, -1.6);
  headlight.target.position.set(0, 0.2, -45);
  scene.add(headlight);
  scene.add(headlight.target);

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(240, 320), mats.snow);
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(0, -0.4, -120);
  scene.add(ground);

  const poles = [];
  for (let i = 0; i < 16; i++) {
    const poleGroup = new THREE.Group();
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 6.5, 8), mats.darkSteel);
    post.position.set(-5.8, 2.8, 0);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.12, 0.12), mats.darkSteel);
    arm.position.set(-5.2, 5.6, 0);
    poleGroup.add(post, arm);
    poleGroup.position.z = -i * 16;
    scene.add(poleGroup);
    poles.push(poleGroup);
  }

  const snowCount = 2500;
  const snowGeo = new THREE.BufferGeometry();
  const snowPos = new Float32Array(snowCount * 3);
  for (let i = 0; i < snowCount; i++) {
    snowPos[i * 3] = (Math.random() - 0.5) * 45;
    snowPos[i * 3 + 1] = Math.random() * 14 - 0.5;
    snowPos[i * 3 + 2] = -Math.random() * 120 - 1.6;
  }
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
  const snowMat = new THREE.PointsMaterial({ color: 0xe6f4ff, size: 0.14, transparent: true, opacity: 0.85 });
  const snowParticles = new THREE.Points(snowGeo, snowMat);
  scene.add(snowParticles);

  const update = (dt, elapsed, throttle, headlightOn) => {
    const speed = throttle * 55;
    mats.updateRadar(elapsed, throttle);

    throttlePivot.rotation.x = 0.45 - throttle * 0.95;

    cabinLight.intensity = 2.3 + Math.sin(elapsed * 28) * 0.12 * throttle;
    const shake = throttle * 0.008;
    cabinGroup.position.y = Math.sin(elapsed * 24) * shake;
    cabinGroup.position.x = Math.cos(elapsed * 17) * shake * 0.6;

    headlight.intensity = headlightOn ? 95 : 0;

    for (const p of poles) {
      p.position.z += speed * dt;
      if (p.position.z > 8) p.position.z -= 16 * 16;
    }

    const posAttr = snowGeo.attributes.position;
    for (let i = 0; i < snowCount; i++) {
      let x = posAttr.getX(i) + Math.sin(elapsed + i) * 1.8 * dt;
      let y = posAttr.getY(i) - 2.4 * dt;
      let z = posAttr.getZ(i) + (speed + 8) * dt;
      if (z > -1.6) z = -120;
      if (y < -0.5) y = 13.5;
      posAttr.setXYZ(i, x, y, z);
    }
    posAttr.needsUpdate = true;
  };

  return { scene, camera, update };
}
