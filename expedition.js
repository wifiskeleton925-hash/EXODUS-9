const GOAL_KM = 100000;

const BIOMES = [
  { name: 'ICE WASTELAND', span: 2500, sky: 0x060b12, fog: 0x0a131f, snow: 0xe6f4ff, heatMult: 1.0, iceMult: 1.2 },
  { name: 'ASH DESERT',    span: 2500, sky: 0x1a0d06, fog: 0x29150a, snow: 0xffaa66, heatMult: 1.45, iceMult: 0.2 },
  { name: 'ANOMALY RIFT',  span: 2500, sky: 0x0f061a, fog: 0x180a29, snow: 0xc888ff, heatMult: 1.2, iceMult: 0.8 },
  { name: 'DEAD MEGACITY', span: 2500, sky: 0x080a0c, fog: 0x101418, snow: 0x99aabb, heatMult: 1.35, iceMult: 1.0 }
];
const RADIO_QUESTS = [
  {
    title: 'РАДИОПЕРЕХВАТ: ЗАСТРЯВШИЙ БРОНЕТРАНСПОРТЁР',
    text: 'У переезда вмёрз БТР учёных. Они просят 15 угля, обещая редкие запчасти.',
    choices: [
      { label: '[1] Отдать 15 угля (+3 запчасти, +10 мораль)', fn: (st) => { if (st.coal >= 15) { st.coal -= 15; st.parts += 3; st.morale = Math.min(100, st.morale + 10); } } },
      { label: '[2] Проехать мимо (-5 мораль)', fn: (st) => { st.morale = Math.max(0, st.morale - 5); } }
    ]
  },
  {
    title: 'ТРЕВОГА В ЖИЛОМ ВАГОНЕ: ЛИХОРАДКА',
    text: 'Среди пассажиров вспышка неизвестной лихорадки. Что предпринять?',
    choices: [
      { label: '[1] Выделить двойной паёк (-15 еды, +10 мораль)', fn: (st) => { if (st.food >= 15) { st.food -= 15; st.morale = Math.min(100, st.morale + 10); } else { st.crew = Math.max(1, st.crew - 2); } } },
      { label: '[2] Жёсткий карантин (-15 мораль, -1 выживший)', fn: (st) => { st.morale = Math.max(0, st.morale - 15); st.crew = Math.max(1, st.crew - 1); } }
    ]
  },
  {
    title: 'СИГНАЛ СО СНЕЖНОЙ ВЫШКИ',
    text: 'На заброшенной метеовышке мигает прожектор. Можно сбавить ход и забрать припасы.',
    choices: [
      { label: '[1] Обыскать вышку (+20 еды, +15 угля, риск урона)', fn: (st) => { st.food = Math.min(100, st.food + 20); st.coal = Math.min(100, st.coal + 15); if (Math.random() < 0.35) st.hull -= 15; } },
      { label: '[2] Не рисковать и держать скорость', fn: () => {} }
    ]
  },
  {
    title: 'ГРУППА БЕЖЕНЦЕВ НА ПУТЯХ',
    text: 'Около 4 человек машут сигнальными огнями. Взять их на борт?',
    choices: [
      { label: '[1] Принять на борт (+3 выживших, -10 еды, +15 мораль)', fn: (st) => { st.crew += 3; st.food = Math.max(0, st.food - 10); st.morale = Math.min(100, st.morale + 15); } },
      { label: '[2] Пройти без остановки (-12 мораль)', fn: (st) => { st.morale = Math.max(0, st.morale - 12); } }
    ]
  },
  {
    title: 'АНОМАЛЬНЫЙ ШЁПОТ В ЭФИРЕ',
    text: 'Из рации доносится странный гул. Радист предлагает отключить связь на время.',
    choices: [
      { label: '[1] Отключить рацию (-5 мораль, безопасно)', fn: (st) => { st.morale = Math.max(0, st.morale - 5); } },
      { label: '[2] Записать частоту (+2 запчасти, -15 мораль)', fn: (st) => { st.parts += 2; st.morale = Math.max(0, st.morale - 15); } }
    ]
  }
];

class ExpeditionManager {
  constructor(audio) {
    this.audio = audio;
    this.questTimer = 38;
    this.activeQuest = null;

    this.qBox = document.createElement('div');
    this.qBox.style.cssText = `
      position:fixed; bottom:24px; left:50%; transform:translateX(-50%);
      width:620px; background:rgba(4,14,24,0.94); border:2px solid #00d8ff;
      padding:16px; color:#cde2f5; font-family:'Courier New',monospace;
      display:none; z-index:25; box-shadow:0 0 25px rgba(0,216,255,0.3);
    `;
    document.body.appendChild(this.qBox);
  }

  getBiome(dist) {
    const cycleDist = dist % 10000;
    const idx = Math.floor(cycleDist / 2500);
    return BIOMES[idx] || BIOMES[0];
  }


  save(st, nextStationKm) {
    const data = {
      distance: st.distance, hull: st.hull, maxHull: st.maxHull,
      coal: st.coal, food: st.food, morale: st.morale, crew: st.crew,
      parts: st.parts, upgHull: st.upgHull, upgCool: st.upgCool, upgHeat: st.upgHeat,
      specEng: st.specEng, specMed: st.specMed, specRad: st.specRad,
      nextStationKm
    };
    localStorage.setItem('exodus9_save', JSON.stringify(data));
  }

  load(st, evSys) {
    const raw = localStorage.getItem('exodus9_save');
    if (!raw) return false;
    try {
      const d = JSON.parse(raw);
      Object.assign(st, d);
      if (d.nextStationKm) evSys.nextStationKm = d.nextStationKm;
      return true;
    } catch { return false; }
  }

  triggerQuest(st) {
    this.activeQuest = RADIO_QUESTS[Math.floor(Math.random() * RADIO_QUESTS.length)];
    this.audio.playClick(920);
    this.qBox.style.display = 'block';
    this.qBox.innerHTML = `
      <div style="color:#ffaa00;font-weight:bold;margin-bottom:6px;">${this.activeQuest.title}</div>
      <div style="font-size:13px;margin-bottom:12px;line-height:1.4;">${this.activeQuest.text}</div>
      <div style="display:flex;flex-direction:column;gap:6px;">
        ${this.activeQuest.choices.map((c, idx) => `
          <button data-idx="${idx}" style="text-align:left;padding:8px;background:#0b2236;color:#7ef9ff;border:1px solid #00a8cc;cursor:pointer;font-family:inherit;">
            ${c.label}
          </button>
        `).join('')}
      </div>
    `;
    this.qBox.querySelectorAll('button').forEach(btn => {
      btn.onclick = () => this.resolveQuest(Number(btn.dataset.idx), st);
    });
  }

  resolveQuest(idx, st) {
    if (!this.activeQuest) return;
    const choice = this.activeQuest.choices[idx];
    if (choice) choice.fn(st);
    this.activeQuest = null;
    this.qBox.style.display = 'none';
    this.audio.playClick(600);
  }

  update(dt, st, scene, snowPts) {
    const biome = this.getBiome(st.distance);

    // Плавная смена цвета неба, тумана и частиц по биому
    scene.background.lerp(new THREE.Color(biome.sky), dt * 0.8);
    scene.fog.color.lerp(new THREE.Color(biome.fog), dt * 0.8);
    snowPts.material.color.lerp(new THREE.Color(biome.snow), dt * 0.8);

    // Расход угля и еды в реальном времени
    st.coal = Math.max(0, st.coal - (0.08 + st.throttle * 0.28) * dt);
    st.food = Math.max(0, st.food - (0.04 + st.crew * 0.004) * dt);

    if (st.coal <= 0) st.throttle = Math.min(st.throttle, 0.15); // Аварийный ход без угля
    if (st.food <= 0) st.morale = Math.max(0, st.morale - 0.8 * dt);

    // Пассивные бонусы нанятых специалистов
    if (st.specEng && st.hull < st.maxHull) st.hull = Math.min(st.maxHull, st.hull + 0.35 * dt);
    if (st.specMed && st.morale < 100) st.morale = Math.min(100, st.morale + 0.25 * dt);

    // Таймер случайных радио-квестов
    if (!this.activeQuest) {
      this.questTimer -= dt;
      if (this.questTimer <= 0) {
        this.triggerQuest(st);
        this.questTimer = 42 + Math.random() * 25;
      }
    }

    return biome;
  }
}