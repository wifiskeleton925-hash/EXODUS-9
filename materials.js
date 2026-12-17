function createMaterials() {
  const mCanvas = document.createElement('canvas');
  mCanvas.width = 512; mCanvas.height = 512;
  const mCtx = mCanvas.getContext('2d');
  mCtx.fillStyle = '#3a404a';
  mCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 4500; i++) {
    const v = 45 + Math.floor(Math.random() * 35);
    mCtx.fillStyle = `rgb(${v},${v + 3},${v + 7})`;
    mCtx.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
  }
  mCtx.strokeStyle = 'rgba(150, 165, 180, 0.28)';
  for (let i = 0; i < 90; i++) {
    mCtx.beginPath();
    const sx = Math.random() * 512, sy = Math.random() * 512;
    mCtx.moveTo(sx, sy);
    mCtx.lineTo(sx + (Math.random() - 0.5) * 70, sy + (Math.random() - 0.5) * 70);
    mCtx.stroke();
  }
  const metalTex = new THREE.CanvasTexture(mCanvas);
  metalTex.wrapS = metalTex.wrapT = THREE.RepeatWrapping;

  const armorMetal = new THREE.MeshStandardMaterial({
    color: 0x525b68, map: metalTex, bumpMap: metalTex, bumpScale: 0.015,
    roughnessMap: metalTex, roughness: 0.5, metalness: 0.82
  });
  const darkSteel = new THREE.MeshStandardMaterial({
    color: 0x1e232b, bumpMap: metalTex, bumpScale: 0.01, roughness: 0.38, metalness: 0.9
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x88b8d8, transparent: true, opacity: 0.16, roughness: 0.1, metalness: 0.1, clearcoat: 1.0
  });
  const glowOrange = new THREE.MeshStandardMaterial({ color: 0xff6a00, emissive: 0xff5500, emissiveIntensity: 2.5 });
  const glowCyan = new THREE.MeshStandardMaterial({ color: 0x00e5ff, emissive: 0x00c8ff, emissiveIntensity: 2.2 });

  const rCanvas = document.createElement('canvas');
  rCanvas.width = 512; rCanvas.height = 256;
  const rCtx = rCanvas.getContext('2d');
  const radarTex = new THREE.CanvasTexture(rCanvas);
  const radarMat = new THREE.MeshStandardMaterial({
    map: radarTex, emissiveMap: radarTex, emissive: new THREE.Color(0x00d8ff), emissiveIntensity: 1.2
  });

  function updateRadar(time, st, evSys, biome) {
    rCtx.fillStyle = '#03121a';
    rCtx.fillRect(0, 0, 512, 256);

    if (evSys && evSys.stormTimer > 0) {
      for (let i = 0; i < 45; i++) {
        rCtx.fillStyle = Math.random() > 0.5 ? 'rgba(0,220,255,0.25)' : 'rgba(255,90,30,0.25)';
        rCtx.fillRect(Math.random() * 240, Math.random() * 256, 40, 3);
      }
      rCtx.fillStyle = '#ff6622';
      rCtx.font = 'bold 16px Courier New';
      rCtx.fillText('! EMP STORM !', 55, 130);
    } else {
      rCtx.strokeStyle = 'rgba(0, 210, 255, 0.28)';
      rCtx.lineWidth = 1.5;
      const cx = 120, cy = 128;
      [35, 70, 102].forEach(r => { rCtx.beginPath(); rCtx.arc(cx, cy, r, 0, Math.PI * 2); rCtx.stroke(); });

      const sweep = (time * 2.4) % (Math.PI * 2);
      rCtx.strokeStyle = '#00f0ff';
      rCtx.lineWidth = 2.5;
      rCtx.beginPath(); rCtx.moveTo(cx, cy);
      rCtx.lineTo(cx + Math.cos(sweep) * 102, cy + Math.sin(sweep) * 102);
      rCtx.stroke();

      if (st.hazard) {
        const rDist = (st.hazard.dist / 100) * 100;
        const bx = cx + (st.hazard.type === 'ENTITY' ? Math.sin(time * 3) * 28 : 0);
        rCtx.fillStyle = st.hazard.type === 'ENTITY' ? '#ff2a2a' : '#ffaa00';
        rCtx.beginPath(); rCtx.arc(bx, cy - rDist, 7, 0, Math.PI * 2); rCtx.fill();
      }
    }

    rCtx.fillStyle = '#00e5ff';
    rCtx.font = 'bold 16px Courier New';
    rCtx.fillText(`${Math.floor(st.distance)} / 100000 KM`, 245, 28);

    rCtx.fillStyle = '#ffaa00';
    rCtx.font = 'bold 13px Courier New';
    rCtx.fillText(`ZONE: ${biome ? biome.name : 'ICE WASTELAND'}`, 245, 50);

    rCtx.font = '14px Courier New';
    rCtx.fillStyle = st.hull < 35 ? '#ff4444' : '#7ef9ff';
    rCtx.fillText(`HULL:${Math.ceil(st.hull)}/${st.maxHull} PARTS:${st.parts}`, 245, 74);

    rCtx.fillStyle = (st.coal < 20 || st.food < 20) ? '#ff5533' : '#7ef9ff';
    rCtx.fillText(`COAL:${Math.round(st.coal)}% FOOD:${Math.round(st.food)}%`, 245, 96);

    rCtx.fillStyle = st.morale < 30 ? '#ff5533' : '#7ef9ff';
    rCtx.fillText(`CREW:${st.crew} MORALE:${Math.round(st.morale)}%`, 245, 118);

    const maxSpd = Math.round(150 + (st.upgEngine - 1) * 55);
    rCtx.fillStyle = st.temp > 780 ? '#ff4422' : '#7ef9ff';
    rCtx.fillText(`SPD:${Math.round(st.throttle * maxSpd)} T:${Math.round(st.temp)}C`, 245, 140);

    const toSt = evSys ? Math.max(0, Math.round(evSys.nextStationKm - st.distance)) : 500;
    rCtx.fillStyle = toSt <= 30 ? '#44ff88' : '#ffaa00';
    rCtx.font = 'bold 14px Courier New';
    let msg = `STATION IN: ${toSt} KM`;
    if (st.gameOver) msg = 'EXPEDITION LOST [R]';
    else if (st.victory) msg = '100K ARK REACHED [R]';
    else if (toSt <= 25) msg = 'STATION: STOP [S]!';
    else if (st.hazard) msg = st.hazard.type === 'DEBRIS' ? '! DEBRIS: SLOW !' : '! ENTITY: HORN !';
    else if (evSys && evSys.sosActive) msg = 'SOS SIGNAL [PRESS Y]';
    rCtx.fillText(msg, 245, 166);

    rCtx.strokeStyle = '#00d8ff';
    rCtx.strokeRect(245, 182, 235, 18);
    rCtx.fillStyle = st.temp > 780 ? '#ff4422' : '#00d8ff';
    rCtx.fillRect(248, 185, 229 * st.throttle, 12);
    radarTex.needsUpdate = true;
  }

  return { armorMetal, darkSteel, glassMat, glowOrange, glowCyan, radarMat, updateRadar };
}
