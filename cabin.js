function buildCabin(scene, mats, audio, st, evSys) {
  const cabinGroup = new THREE.Group();
  scene.add(cabinGroup);

  const addBox = (w, h, d, mat, x, y, z, rx = 0) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z); m.rotation.x = rx;
    m.castShadow = true; m.receiveShadow = true;
    cabinGroup.add(m);
    return m;
  };

  addBox(3.4, 0.15, 3.6, mats.darkSteel, 0, 0, 0.2);
  addBox(3.5, 0.18, 3.7, mats.armorMetal, 0, 2.35, 0.2);
  addBox(0.18, 2.35, 3.6, mats.armorMetal, -1.65, 1.18, 0.2);
  addBox(0.18, 2.35, 3.6, mats.armorMetal, 1.65, 1.18, 0.2);
  addBox(3.4, 1.05, 0.25, mats.armorMetal, 0, 0.52, -1.35);
  [-1.1, 0, 1.1].forEach(x => addBox(0.12, 1.35, 0.22, mats.darkSteel, x, 1.68, -1.35));

  const windshield = new THREE.Mesh(new THREE.PlaneGeometry(3.1, 1.25), mats.glassMat);
  windshield.position.set(0, 1.68, -1.32);
  cabinGroup.add(windshield);

  addBox(2.8, 0.25, 0.85, mats.darkSteel, 0, 0.95, -0.95);
  addBox(1.15, 0.62, 0.08, mats.darkSteel, -0.45, 1.28, -0.95, -0.28);

  const screenMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.06, 0.54), mats.radarMat);
  screenMesh.position.set(-0.45, 1.29, -0.90);
  screenMesh.rotation.x = -0.28;
  cabinGroup.add(screenMesh);

  const buttons = [];
  const btnDefs = [
    { label: '[ЛКМ] СБРОС ТЕПЛА РЕАКТОРА', mat: mats.glowOrange, action: () => { st.temp = Math.max(300, st.temp - 260); audio.playClick(420); } },
    { label: '[ЛКМ] ОБОГРЕВ БРОНЕСТЕКЛА', mat: mats.glowCyan, action: () => { st.frost = 0; audio.playClick(640); } },
    { label: '[ЛКМ] РЕВУН / ОТПУГИВАТЕЛЬ', mat: mats.glowOrange, action: () => { audio.playHorn(); if (st.hazard && st.hazard.type === 'ENTITY') st.hazard = null; } },
    { label: '[ЛКМ] РЕМОНТ БРОНИ (-1 ЗАПЧАСТЬ)', mat: mats.glowCyan, action: () => { if (st.parts > 0 && st.hull < st.maxHull) { st.parts--; st.hull = Math.min(st.maxHull, st.hull + 35); audio.playClick(760); } } }
  ];

  btnDefs.forEach((def, i) => {
    const btn = addBox(0.14, 0.04, 0.14, def.mat, 0.24 + i * 0.21, 1.09, -0.76);
    btn.userData = def;
    buttons.push(btn);
  });

  const throttlePivot = new THREE.Group();
  throttlePivot.position.set(0.65, 1.06, -1.05);
  cabinGroup.add(throttlePivot);
  const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.028, 0.34, 12), mats.armorMetal);
  stick.position.y = 0.17;
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.18, 12), mats.glowOrange);
  handle.rotation.z = Math.PI / 2; handle.position.y = 0.34;
  throttlePivot.add(stick, handle);

  scene.add(new THREE.AmbientLight(0x1b2c42, 0.9));
  addBox(0.6, 0.04, 0.14, mats.glowOrange, 0, 2.24, -0.3);
  const cabinLight = new THREE.PointLight(0xff7722, 2.5, 7);
  cabinLight.position.set(0, 2.1, -0.3);
  cabinLight.castShadow = true; cabinLight.shadow.mapSize.set(2048, 2048);
  cabinGroup.add(cabinLight);

  const screenLight = new THREE.PointLight(0x00d8ff, 1.2, 3.2);
  screenLight.position.set(-0.45, 1.45, -0.75);
  cabinGroup.add(screenLight);

  const headlight = new THREE.SpotLight(0xdbeeff, 4.5, 160, Math.PI / 5, 0.45, 1.0);
  headlight.position.set(0, 1.8, -1.6); headlight.target.position.set(0, 0.2, -45);
  scene.add(headlight, headlight.target);

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(240, 320), new THREE.MeshStandardMaterial({ color: 0xc8daea, roughness: 0.85 }));
  ground.rotation.x = -Math.PI / 2; ground.position.set(0, -0.4, -120);
  scene.add(ground);

  const poles = [];
  for (let i = 0; i < 16; i++) {
    const pg = new THREE.Group();
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 6.5, 8), mats.darkSteel);
    post.position.set(-5.8, 2.8, 0);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.12, 0.12), mats.darkSteel);
    arm.position.set(-5.2, 5.6, 0);
    pg.add(post, arm); pg.position.z = -i * 16;
    scene.add(pg); poles.push(pg);
  }

  const hazardMesh = new THREE.Mesh(new THREE.DodecahedronGeometry(1.4, 1), mats.darkSteel);
  hazardMesh.visible = false;
  scene.add(hazardMesh);

  const snowCount = 2500;
  const snowGeo = new THREE.BufferGeometry();
  const snowPos = new Float32Array(snowCount * 3);
  for (let i = 0; i < snowCount; i++) {
    snowPos[i * 3] = (Math.random() - 0.5) * 45;
    snowPos[i * 3 + 1] = Math.random() * 14 - 0.5;
    snowPos[i * 3 + 2] = -Math.random() * 120 - 1.6;
  }
  snowGeo.setAttribute('position', new THREE.BufferAttribute(snowPos, 3));
  scene.add(new THREE.Points(snowGeo, new THREE.PointsMaterial({ color: 0xe6f4ff, size: 0.15, transparent: true, opacity: 0.85 })));

  return { cabinGroup, buttons, throttlePivot, cabinLight, headlight, poles, hazardMesh, snowGeo, snowCount };
}
