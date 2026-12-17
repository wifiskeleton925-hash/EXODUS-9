class EventSystem {
  constructor(scene, mats, audio) {
    this.scene = scene;
    this.audio = audio;
    this.nextStationKm = 200;
    this.atStation = false;
    this.stormTimer = 0;
    this.sosActive = false;

    // 3D-платформа заброшенной станции с фонарём за окном
    this.stationGroup = new THREE.Group();
    const platform = new THREE.Mesh(new THREE.BoxGeometry(4.5, 1.2, 28), mats.darkSteel);
    platform.position.set(5.2, 0.2, 0);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.15, 28), mats.armorMetal);
    roof.position.set(5.2, 3.6, 0);
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.1, 1.2), mats.glowCyan);
    lamp.position.set(3.4, 3.45, 0);
    this.stationGroup.add(platform, roof, lamp);
    this.stationGroup.position.z = -180;
    this.stationGroup.visible = false;
    scene.add(this.stationGroup);

    // Интерфейс меню станции (апгрейды за запчасти)
    this.ui = document.createElement('div');
    this.ui.style.cssText = `
      position:fixed; inset:0; background:rgba(3,10,18,0.88); display:none;
      flex-direction:column; align-items:center; justify-content:center;
      color:#cde2f5; font-family:'Courier New',monospace; z-index:20;
    `;
    document.body.appendChild(this.ui);
  }

  openStationMenu(st) {
    this.atStation = true;
    this.ui.style.display = 'flex';
    const renderMenu = () => {
      this.ui.innerHTML = `
        <h2 style="color:#00e5ff;margin-bottom:10px;">СТАНЦИЯ ОБСЛУЖИВАНИЯ // ОТМЕТКА ${this.nextStationKm} КМ</h2>
        <p style="margin-bottom:18px;">ЗАПЧАСТИ В ТРЮМЕ: <b style="color:#ffaa00;">${st.parts}</b> | БРОНЯ: <b>${Math.ceil(st.hull)}/${st.maxHull}</b></p>
        <div style="display:flex;flex-direction:column;gap:10px;width:440px;">
          <button id="upg-hull" style="padding:10px;background:#0d2233;color:#7ef9ff;border:1px solid #00d8ff;cursor:pointer;font-family:inherit;">
            [1 ЗАПЧАСТЬ] УСИЛИТЬ БРОНЮ (+25 MAX HULL, Ур.${st.upgHull})
          </button>
          <button id="upg-cool" style="padding:10px;background:#0d2233;color:#7ef9ff;border:1px solid #00d8ff;cursor:pointer;font-family:inherit;">
            [1 ЗАПЧАСТЬ] РАДИАТОР РЕАКТОРА (-30% НАГРЕВА, Ур.${st.upgCool})
          </button>
          <button id="upg-heat" style="padding:10px;background:#0d2233;color:#7ef9ff;border:1px solid #00d8ff;cursor:pointer;font-family:inherit;">
            [1 ЗАПЧАСТЬ] ОБОГРЕВ СТЕКЛА (-40% ОБМЕРЗАНИЯ, Ур.${st.upgHeat})
          </button>
          <button id="upg-leave" style="margin-top:12px;padding:12px;background:#2b1608;color:#ff8833;border:1px solid #ff6a00;cursor:pointer;font-weight:bold;font-family:inherit;">
            ➔ ОТПРАВИТЬСЯ ДАЛЬШЕ ПО МАРШРУТУ
          </button>
        </div>
      `;
      this.ui.querySelector('#upg-hull').onclick = () => {
        if (st.parts > 0) { st.parts--; st.maxHull += 25; st.hull = st.maxHull; st.upgHull++; this.audio.playClick(720); renderMenu(); }
      };
      this.ui.querySelector('#upg-cool').onclick = () => {
        if (st.parts > 0) { st.parts--; st.upgCool++; this.audio.playClick(720); renderMenu(); }
      };
      this.ui.querySelector('#upg-heat').onclick = () => {
        if (st.parts > 0) { st.parts--; st.upgHeat++; this.audio.playClick(720); renderMenu(); }
      };
      this.ui.querySelector('#upg-leave').onclick = () => {
        this.atStation = false;
        this.ui.style.display = 'none';
        this.nextStationKm += 200;
        st.throttle = 0.45;
        this.audio.playHorn();
      };
    };
    renderMenu();
  }

  update(dt, st) {
    if (this.atStation) return;

    // Приближение станции каждые 200 км
    const distToStation = this.nextStationKm - st.distance;
    if (distToStation <= 25 && distToStation > -5 && this.nextStationKm < 100000) {
      this.stationGroup.visible = true;
      this.stationGroup.position.z = -distToStation * 6;
      if (Math.abs(distToStation) < 6 && st.throttle < 0.08) {
        this.openStationMenu(st);
      }
    } else {
      this.stationGroup.visible = false;
      if (distToStation <= -5) this.nextStationKm += 200;
    }

    // Случайные электромагнитные бури и сигналы SOS
    if (this.stormTimer > 0) {
      this.stormTimer -= dt;
    } else if (!st.hazard && Math.random() < 0.015 * dt) {
      if (Math.random() > 0.5) {
        this.stormTimer = 9.0; // 9 секунд помех на радаре
        this.audio.playClick(160);
      } else if (!this.sosActive) {
        this.sosActive = true;
        this.audio.playClick(880);
      }
    }
  }
}
