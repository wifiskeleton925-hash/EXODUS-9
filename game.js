const audio = new TrainAudio();
const promptEl = document.getElementById('prompt');

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.25;
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x060b12);
scene.fog = new THREE.FogExp2(0x0a131f, 0.014);

const camera = new THREE.PerspectiveCamera(68, window.innerWidth / window.innerHeight, 0.1, 250);
camera.position.set(0, 1.55, 1.15);

const mats = createMaterials();
const expMgr = new ExpeditionManager(audio);
const evSys = new EventSystem(scene, mats, audio, expMgr);

const st = {
  throttle: 0.45, headlightOn: true,
  distance: 0, hull: 100, maxHull: 100, temp: 420, frost: 0, parts: 4,
  coal: 100, food: 100, morale: 85, crew: 12,
  upgEngine: 1, upgHull: 1, upgCool: 1, upgHeat: 1,
  specEng: false, specMed: false, specRad: false,
  hazard: null, hazardTimer: 8, gameOver: false, victory: false
};

// Автозагрузка сохранённого рейса при открытии игры
expMgr.load(st, evSys);

const env = buildCabin(scene, mats, audio, st, evSys);
const sunLight = new THREE.DirectionalLight(0x88b4e6, 0.2);
sunLight.position.set(15, 25, -40);
scene.add(sunLight);

// Окно концовок
const endScreen = document.createElement('div');
endScreen.style.cssText = `
  position:fixed; inset:0; background:rgba(3,7,14,0.94); display:none;
  flex-direction:column; align-items:center; justify-content:center; text-align:center;
  color:#cde2f5; font-family:'Courier New',monospace; z-index:30; padding:24px;
`;
document.body.appendChild(endScreen);

function showEnding(won) {
  endScreen.style.display = 'flex';
  let title = 'КОНЦОВКА 4: ЗАМЁРЗШИЙ В ПУСТОШИ';
  let desc = `Бронепоезд EXODUS-9 остановился на отметке ${Math.floor(st.distance)} км. Снег заметает мёртвые вагоны.`;
  let col = '#ff4444';

  if (won) {
    if (st.crew >= 14 && st.morale >= 75 && st.hull >= 80) {
      title = 'КОНЦОВКА 1: ЛЕГЕНДА ТРАНССИБА (ИДЕАЛЬНЫЙ РЕЙС)';
      desc = `Вы преодолели все 100 000 км, спасли ${st.crew} человек и привели бронепоезд к вратам Ковчега почти без царапин!`;
      col = '#44ff88';
    } else if (st.crew >= 8) {
      title = 'КОНЦОВКА 2: ЦЕНА ВЫЖИВАНИЯ';
      desc = `Израненный бронепоезд прорвался через 100 000 км пустоши. Выживших (${st.crew} чел.) встречают как героев.`;
      col = '#00e5ff';
    } else {
      title = 'КОНЦОВКА 3: ПОЕЗД-ПРИЗРАК';
      desc = `Вы дотянули до Ковчега спустя 100 000 км, но почти весь экипаж погиб в пути. В вагонах царит тишина.`;
      col = '#ffaa00';
    }
  }

  endScreen.innerHTML = `
    <h1 style="color:${col};margin-bottom:14px;">${title}</h1>
    <p style="max-width:600px;line-height:1.5;margin-bottom:22px;">${desc}</p>
    <button id="restart-btn" style="padding:12px 24px;background:#0d2233;color:#7ef9ff;border:1px solid #00d8ff;cursor:pointer;font-weight:bold;font-family:inherit;">
      [ НАЧАТЬ НОВУЮ ЭКСПЕДИЦИЮ ]
    </button>
  `;
  endScreen.querySelector('#restart-btn').onclick = () => {
    localStorage.removeItem('exodus9_save');
    location.reload();
  };
}

const raycaster = new THREE.Raycaster();
let hoveredBtn = null, tYaw = 0, tPitch = -0.05, cYaw = 0, cPitch = -0.05;
const keys = {};

window.addEventListener('keydown', e => {
  audio.init();
  keys[e.code] = true;
  if (e.code === 'KeyF') { st.headlightOn = !st.headlightOn; audio.playClick(480); }
  if (e.code === 'KeyH') { audio.playHorn(); if (st.hazard && st.hazard.type === 'ENTITY') st.hazard = null; }
  if (e.code === 'KeyY' && evSys.sosActive) {
    evSys.sosActive = false;
    if (Math.random() > 0.3) { st.parts = Math.min(12, st.parts + 2); st.crew++; audio.playClick(860); }
    else { st.hull -= 15; audio.playClick(120); }
  }
  if (e.code === 'Digit1' && expMgr.activeQuest) expMgr.resolveQuest(0, st);
  if (e.code === 'Digit2' && expMgr.activeQuest) expMgr.resolveQuest(1, st);
  if (e.code === 'F5') { e.preventDefault(); expMgr.save(st, evSys.nextStationKm); promptEl.textContent = 'ИГРА СОХРАНЕНА'; audio.playClick(900); }
  if (e.code === 'F9') { e.preventDefault(); if (expMgr.load(st, evSys)) { promptEl.textContent = 'СОХРАНЕНИЕ ЗАГРУЖЕНО'; audio.playClick(900); } }
});
window.addEventListener('keyup', e => keys[e.code] = false);
window.addEventListener('mousemove', e => {
  if (evSys.atStation || expMgr.activeQuest) return;
  tYaw = -((e.clientX / window.innerWidth) * 2 - 1) * 0.65;
  tPitch = -0.05 - ((e.clientY / window.innerHeight) * 2 - 1) * 0.35;
});
window.addEventListener('mousedown', () => {
  audio.init();
  if (hoveredBtn && !st.gameOver && !st.victory && !evSys.atStation) {
    hoveredBtn.userData.action();
    hoveredBtn.position.y = 1.075;
    setTimeout(() => { if (hoveredBtn) hoveredBtn.position.y = 1.09; }, 120);
  }
});
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

const dummySnow = { material: { color: new THREE.Color(0xe6f4ff) } };
const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  const elapsed = clock.getElapsedTime();

  let currentBiome = expMgr.getBiome(st.distance);

  if (!st.gameOver && !st.victory && !evSys.atStation) {
    if (keys['KeyW'] || keys['ArrowUp']) st.throttle = Math.min(1, st.throttle + 0.45 * dt);
    if (keys['KeyS'] || keys['ArrowDown']) st.throttle = Math.max(0, st.throttle - 0.45 * dt);

    const speedMult = 1 + (st.upgEngine - 1) * 0.35;
    st.distance += st.throttle * 18 * speedMult * dt;
    if (st.distance >= GOAL_KM) {
      st.distance = GOAL_KM;
      st.victory = true;
      showEnding(true);
    }

    currentBiome = expMgr.update(dt, st, scene, env.snowPts || dummySnow);

    // Цикл смены дня и полярной ночи
    const dayCycle = (Math.sin(elapsed * 0.03) + 1) * 0.5;
    sunLight.intensity = 0.08 + dayCycle * 0.65;

    const heatRate = 40 * currentBiome.heatMult * Math.pow(0.75, st.upgCool - 1);
    st.temp = Math.max(300, st.temp + (st.throttle > 0.72 ? heatRate : -24) * dt);
    if (st.temp > 920) st.hull -= 12 * dt;

    const iceRate = 2.4 * currentBiome.iceMult * Math.pow(0.65, st.upgHeat - 1);
    st.frost = Math.min(85, st.frost + iceRate * dt);
    mats.glassMat.opacity = 0.16 + (st.frost / 100) * 0.58;
    mats.glassMat.roughness = 0.1 + (st.frost / 100) * 0.65;

    evSys.update(dt, st);

    if (!st.hazard && !evSys.stationGroup.visible) {
      env.hazardMesh.visible = false;
      st.hazardTimer -= dt;
      if (st.hazardTimer <= 0) {
        st.hazard = { type: Math.random() > 0.45 ? 'DEBRIS' : 'ENTITY', dist: 100 };
        st.hazardTimer = 11 + Math.random() * 6;
      }
    } else if (st.hazard) {
      st.hazard.dist -= (12 + st.throttle * 35 * speedMult) * dt;
      env.hazardMesh.visible = true;
      env.hazardMesh.position.set(st.hazard.type === 'ENTITY' ? Math.sin(elapsed * 4) * 2.2 : 0, 0.8, -2.5 - st.hazard.dist * 0.9);
      env.hazardMesh.rotation.y += 2 * dt;

      if (st.hazard.dist <= 0) {
        if (st.hazard.type === 'DEBRIS' && st.throttle > 0.42) { st.hull -= 26; audio.playClick(110); }
        else if (st.hazard.type === 'ENTITY') { st.hull -= 24; audio.playClick(95); }
        else { st.parts = Math.min(12, st.parts + 1); audio.playClick(820); }
        st.hazard = null;
      }
    }

    if (st.hull <= 0 || st.morale <= 0) {
      st.hull = Math.max(0, st.hull);
      st.gameOver = true;
      showEnding(false);
    }
  }

  audio.update(dt, (st.gameOver || st.victory || evSys.atStation) ? 0 : st.throttle);
  cYaw += (tYaw - cYaw) * 6 * dt;
  cPitch += (tPitch - cPitch) * 6 * dt;
  camera.rotation.order = 'YXZ';
  camera.rotation.y = cYaw;
  camera.rotation.x = cPitch;

  raycaster.setFromCamera(new THREE.Vector2(0, 0), camera);
  const hits = raycaster.intersectObjects(env.buttons);
  hoveredBtn = hits.length > 0 ? hits[0].object : null;
  if (hoveredBtn) promptEl.textContent = hoveredBtn.userData.label;
  else if (!promptEl.textContent.includes('СОХРАН') && !promptEl.textContent.includes('ЗАГРУЖ')) promptEl.textContent = '';

  const speed = (st.gameOver || st.victory || evSys.atStation) ? 0 : st.throttle * 55 * (1 + (st.upgEngine - 1) * 0.35);
  mats.updateRadar(elapsed, st, evSys, currentBiome);
  env.throttlePivot.rotation.x = 0.45 - st.throttle * 0.95;
  env.cabinLight.intensity = 2.4 + Math.sin(elapsed * 28) * 0.12 * st.throttle;
  env.cabinGroup.position.y = Math.sin(elapsed * 24) * st.throttle * 0.008;
  env.cabinGroup.position.x = Math.cos(elapsed * 17) * st.throttle * 0.005;
  env.headlight.intensity = st.headlightOn ? 4.5 : 0;

  for (const p of env.poles) { p.position.z += speed * dt; if (p.position.z > 8) p.position.z -= 256; }
  const attr = env.snowGeo.attributes.position;
  for (let i = 0; i < env.snowCount; i++) {
    let x = attr.getX(i) + Math.sin(elapsed + i) * 1.8 * dt;
    let y = attr.getY(i) - 2.4 * dt;
    let z = attr.getZ(i) + (speed + 8) * dt;
    if (z > -1.6) z = -120;
    if (y < -0.5) y = 13.5;
    attr.setXYZ(i, x, y, z);
  }
  attr.needsUpdate = true;
  renderer.render(scene, camera);
}
animate();
