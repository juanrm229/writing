{
const $ = s => document.querySelector(s);
const TENANG = matchMedia('(prefers-reduced-motion:reduce)').matches;
const WARNA = { biru: '#1746c9', oranye: '#f4602a', kuning: '#f8c51f' };
const PITCH = 52 * Math.PI / 180, SP = Math.sin(PITCH), CP = Math.cos(PITCH);
const L = 5.4, LB = 1.25, TB = .34, JARAK = 1.32, TIANG = 1.92;   // papan: panjang, lebar, tebal; jarak slot; letak galah
const SLOT = [-JARAK, 0, JARAK];
const root = document.documentElement, layar = $('#layar'), awal = $('#awal');

/* ---------- keadaan ---------- */
const PAPAN = [
  { id: 'karya',   cat: WARNA.biru,   huruf: '#fff',    bayang: '#0b2574', ujung: WARNA.kuning, garis: '#fff' },
  { id: 'waktu',   cat: WARNA.oranye, huruf: '#fff',    bayang: '#7c2307', ujung: '#fff',       garis: WARNA.biru },
  { id: 'buangan', cat: WARNA.kuning, huruf: '#1746c9', bayang: '#fff',    ujung: WARNA.oranye, garis: WARNA.biru },
].map((p, i) => ({ ...p, i, slot: null, mendarat: false, x: 0, z: 0, vx: 0, vz: 0, a: 0, va: 0, y: 0, vy: 0, ikat: 0, seret: null, el: $('#p-' + p.id) }));
let W = innerWidth, H = innerHeight, lihat = { cx: 0, cy: 0, s: 60 }, tuju = {}, kotak = {}, kotakBaru = {};
const sail = { o: 0, dari: 0, ke: 0, t: 1, lama: 1, kunci: '', nanti: null };
const rakit = { dip: 0, vdip: 0, roll: 0, vroll: 0 };
const kunci = () => ['karya', 'waktu', 'buangan'].filter(id => PAPAN.find(p => p.id === id).mendarat).join('-');
const terpasang = () => PAPAN.filter(p => p.slot !== null).length;

/* ---------- tata letak (px layar) ---------- */
const lebar = () => W >= 900;
function tata() {
  W = innerWidth; H = innerHeight; tenangKan = true;
  const buka = terpasang() > 0;
  // rakit di posisi layar terkembang
  const s = lebar() ? Math.min(440, (W - 60) / 3, H * .44) / L : Math.min(W * .62, 380, H * .33) / L;
  const tr = 3 * JARAK * SP * s, lepasan = 3 - Math.max(1, PAPAN.filter(p => p.mendarat).length), bawah = lebar() ? 52 : 54 + lepasan * 1.5 * SP * s + 14;
  const cy = H - bawah - tr / 2, atas = 34;
  const lw = Math.min(lebar() ? 940 : 760, W - (lebar() ? 80 : 28));
  kotakBaru = { x: (W - lw) / 2, y: atas, w: lw, h: cy - tr / 2 - TB * CP * s - 16 - atas };
  if (buka) tuju = { cx: W / 2, cy, s };
  else if (lebar()) tuju = { cx: W * .545, cy: H * .53, s: Math.min(W * .4, H * .72) / L };
  else tuju = { cx: W * .5, cy: H * .575, s: Math.min(W * .7, H * .4) / L };
  if (!kotak.w) pakaiKotak();
}
function pakaiKotak() {                              // ukuran layar hanya berganti ketika layarnya turun
  kotak = kotakBaru;
  Object.assign(layar.style, { left: kotak.x + 'px', top: kotak.y + 'px', width: kotak.w + 'px', height: kotak.h + 'px' });
}
function rumah(p) {                                  // tempat papan mengapung kalau tidak terpasang
  let sx, sy, a;
  if (!terpasang()) {
    [sx, sy, a] = lebar() ? [[.2, .8, .13], [.83, .2, -.16], [.8, .87, .07]][p.i] : [[.44, .79, .1], [.6, .325, -.1], [.55, .905, -.05]][p.i];
    sx *= W; sy *= H;
  } else {
    const l = PAPAN.filter(q => q.slot === null).sort((m, n) => m.x - n.x || m.i - n.i), k = l.indexOf(p);
    if (lebar()) { const kiri = l.length > 1 ? k === 0 : p.x < 0; sx = kiri ? W / 2 - W * .335 : W / 2 + W * .335; sy = tuju.cy + (kiri ? 26 : -20); a = kiri ? .1 : -.08; }
    else { sx = W * (k ? .6 : .4); sy = H - 50 - (l.length - k - .5) * 1.5 * SP * tuju.s; a = k ? -.05 : .05; }
  }
  return [(sx - tuju.cx) / tuju.s, (sy - tuju.cy) / (tuju.s * SP), a];
}
const keDunia = (sx, sy) => [(sx - lihat.cx) / lihat.s, (sy - lihat.cy + lihat.s * .2 * CP) / (lihat.s * SP)];

/* ---------- bunyi, dibuat di tempat ---------- */
let ac, nyala = true, derau;
function siapBunyi() {
  if (ac || !nyala) return;
  try {
    ac = new (window.AudioContext || window.webkitAudioContext)();
    derau = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = derau.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  } catch { nyala = false; }
}
function desis(f0, f1, q, vol, lama, tunda = 0, jenis = 'bandpass') {
  if (!ac || !nyala) return;
  const t = ac.currentTime + tunda, n = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  n.buffer = derau; n.loop = true; f.type = jenis; f.Q.value = q;
  f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + lama);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(.08, lama * .2)); g.gain.exponentialRampToValueAtTime(.0006, t + lama);
  n.connect(f).connect(g).connect(ac.destination); n.start(t, Math.random() * .5); n.stop(t + lama + .05);
}
function ketuk(keras = 1, dasar = 175) {
  if (!ac || !nyala) return;
  const t = ac.currentTime;
  [[1, .5, .13], [2.76, .2, .07], [5.4, .09, .035]].forEach(([k, v, d]) => {
    const o = ac.createOscillator(), g = ac.createGain();
    o.frequency.setValueAtTime(dasar * k * 1.12, t); o.frequency.exponentialRampToValueAtTime(dasar * k, t + .03);
    g.gain.setValueAtTime(v * keras * .7, t); g.gain.exponentialRampToValueAtTime(.0005, t + d);
    o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d + .02);
  });
  desis(1800, 500, 1, .16 * keras, .04);
}
const bunyiTali = () => [0, .1, .2].forEach((d, i) => desis(700 + i * 130, 1500 + i * 160, 7, .22, .1, .1 + d));
const bunyiLayar = naik => { desis(naik ? 240 : 700, naik ? 900 : 200, .8, .16, naik ? .75 : .3); if (naik) desis(500, 160, .7, .28, .16, .6, 'lowpass'); };

/* ---------- pasang dan lepas ---------- */
function pasang(p, slot) {
  if (p.slot !== null) return;
  const kosong = [0, 1, 2].filter(n => !PAPAN.some(q => q.slot === n));
  p.slot = kosong.includes(slot) ? slot : kosong[0];
  p.mendarat = false; p.el.setAttribute('aria-pressed', 'true'); sesudah();
}
function lepas(p, dorong = true) {
  if (p.slot === null) return;
  p.slot = null; p.mendarat = false; p.ikat = 0; p.el.setAttribute('aria-pressed', 'false');
  if (dorong) { p.vz += 2.5; p.vy += 1; }
  desis(1400, 500, 5, .25, .12); rakit.vdip += .5; sesudah(); perbaruiLayar();
}
function sesudah() {
  root.classList.toggle('naik', terpasang() > 0);
  $('#semua').textContent = terpasang() === 3 ? 'Lepas semua' : 'Pasang semua';
  tata();
}
function mendarat(p) {
  p.mendarat = true; ketuk(1, [175, 196, 156][p.slot]); bunyiTali();
  rakit.vdip -= 1.6; rakit.vroll += (p.slot - 1) * .35 + (p.x > 0 ? .1 : -.1);
  perbaruiLayar();
}
function perbaruiLayar() {
  const k = kunci();
  if (k === (sail.nanti ?? sail.kunci)) return;
  sail.nanti = k; tata();
  if (sail.o > .01) { gerakLayar(0, .3); bunyiLayar(false); } else gantiIsi();
  const hash = k ? '#' + k : ' ';
  try { history.replaceState(null, '', k ? hash : location.pathname + location.search); } catch {}
}
function gerakLayar(ke, lama) { sail.dari = sail.o; sail.ke = ke; sail.t = 0; sail.lama = TENANG ? .001 : lama; }
function gantiIsi() {
  sail.kunci = sail.nanti ?? ''; sail.nanti = null; tata(); pakaiKotak();
  if (!sail.kunci) { layar.hidden = true; layar.innerHTML = ''; return; }
  layar.innerHTML = LAYAR[sail.kunci](); layar.hidden = false;
  ukurKain(); gerakLayar(1, .95); bunyiLayar(true);
}
layar.addEventListener('click', e => {
  const b = e.target.closest('.nama'); if (!b) return;
  layar.querySelectorAll('.nama').forEach(n => { n.setAttribute('aria-expanded', n === b); $('#' + n.getAttribute('aria-controls')).hidden = n !== b; });
});

/* ---------- seret ---------- */
for (const p of PAPAN) {
  let gerak = false;
  p.el.addEventListener('pointerdown', e => {
    if (e.button) return;
    siapBunyi(); gerak = false;
    try { p.el.setPointerCapture(e.pointerId); } catch {}
    const [x, z] = keDunia(e.clientX, e.clientY);
    p.seret = { ox: x - p.x, oz: z - p.z, x, z, sx: e.clientX, sy: e.clientY, aktif: false };
  });
  p.el.addEventListener('pointermove', e => {
    const s = p.seret; if (!s) return;
    if (!s.aktif && Math.hypot(e.clientX - s.sx, e.clientY - s.sy) < 6) return;
    if (!s.aktif) { s.aktif = gerak = true; p.el.classList.add('pegang'); PAPAN.forEach(q => q.el.style.zIndex = q === p ? 3 : 2); }
    [s.x, s.z] = keDunia(e.clientX, e.clientY);
  });
  const selesai = () => {
    const s = p.seret; p.seret = null; p.el.classList.remove('pegang');
    if (!s?.aktif || p.slot !== null) return;
    const n = terdekat(p); if (n && n.d < 1.5) pasang(p, n.slot);
  };
  p.el.addEventListener('pointerup', selesai); p.el.addEventListener('pointercancel', selesai);
  p.el.addEventListener('click', () => { if (gerak) { gerak = false; return; } siapBunyi(); p.slot === null ? pasang(p) : lepas(p); });
}
function terdekat(p) {
  let b = null;
  for (const n of [0, 1, 2]) if (!PAPAN.some(q => q.slot === n)) { const d = Math.hypot(p.x * .55, p.z - SLOT[n]); if (!b || d < b.d) b = { slot: n, d }; }
  return b;
}
$('#semua').addEventListener('click', () => {
  siapBunyi();
  if (terpasang() === 3) PAPAN.forEach(p => lepas(p));
  else PAPAN.filter(p => p.slot === null).forEach((p, i) => setTimeout(() => pasang(p), TENANG ? 0 : i * 190));
});
$('#bunyi').addEventListener('click', e => { nyala = !nyala; e.target.setAttribute('aria-pressed', nyala); e.target.textContent = nyala ? 'Bunyi nyala' : 'Bunyi mati'; if (nyala) { siapBunyi(); ketuk(.7); } });

/* ---------- gerak ---------- */
const pegas = (v, x, tujuan, k, c, dt) => v + ((tujuan - x) * k - v * c) * dt;
function langkah(dt, t) {
  const f = TENANG ? 1 : 1 - Math.exp(-dt * 5.5);
  for (const k of ['cx', 'cy', 's']) lihat[k] += (tuju[k] - lihat[k]) * f;
  rakit.vdip = pegas(rakit.vdip, rakit.dip, 0, 70, 6, dt); rakit.dip += rakit.vdip * dt;
  rakit.vroll = pegas(rakit.vroll, rakit.roll, 0, 60, 5, dt); rakit.roll += rakit.vroll * dt;
  for (const p of PAPAN) {
    const s = p.seret?.aktif ? p.seret : null;
    let tx, tz, ta, k = 26, c = 7;
    if (s && p.slot !== null) {                     // masih terikat: tali menahan, lalu putus
      const dx = s.x - s.ox - 0, dz = s.z - s.oz - SLOT[p.slot], d = Math.hypot(dx, dz);
      tx = dx * .16; tz = SLOT[p.slot] + dz * .16; ta = dx * .02; k = 300; c = 22;
      rakit.roll += dx * .0006;
      if (d > 1.15) lepas(p, false);
    } else if (s) {                                 // di tangan: ikut jari, ditarik slot terdekat
      tx = s.x - s.ox; tz = s.z - s.oz; ta = Math.max(-.22, Math.min(.22, p.vx * .012 - p.vz * .008)); k = 340; c = 28;
      const n = terdekat(p);
      if (n && n.d < 1.6) { const m = Math.pow(1 - n.d / 1.6, .6) * .85; tx += (0 - tx) * m; tz += (SLOT[n.slot] - tz) * m; ta *= 1 - m; }
    } else if (p.slot !== null) { tx = 0; tz = SLOT[p.slot]; ta = 0; k = 210; c = 21; }
    else {
      [tx, tz, ta] = rumah(p); k = 9; c = 4.4;
      if (!TENANG) { tx += Math.sin(t * .31 + p.i * 2.1) * .14; tz += Math.sin(t * .43 + p.i * 1.3) * .1; ta += Math.sin(t * .37 + p.i) * .025; }
    }
    if (TENANG && !s) { p.x = tx; p.z = tz; p.a = ta; p.vx = p.vz = p.va = 0; }
    else {
      p.vx = pegas(p.vx, p.x, tx, k, c, dt); p.vz = pegas(p.vz, p.z, tz, k, c, dt); p.va = pegas(p.va, p.a, ta, k * .6, c * .8, dt);
      p.x += p.vx * dt; p.z += p.vz * dt; p.a += p.va * dt;
    }
    const angkat = s && p.slot === null ? .5 : 0;
    p.vy = pegas(p.vy, p.y, angkat, 120, 13, dt); p.y += p.vy * dt;
    if (p.slot !== null && !p.mendarat && Math.hypot(p.x, p.z - SLOT[p.slot]) < .09) mendarat(p);
    if (p.mendarat) p.ikat = TENANG ? 1 : Math.min(1, p.ikat + dt * 2.4);
  }
  // layar
  if (sail.t < 1) {
    sail.t = Math.min(1, sail.t + dt / sail.lama);
    const q = sail.t, e = sail.ke ? 1 - Math.pow(1 - q, 3.2) * Math.cos(q * 2.2) : q * q;
    sail.o = sail.dari + (sail.ke - sail.dari) * e;
    if (sail.t === 1) { sail.o = sail.ke; if (!sail.ke) gantiIsi(); }
  }
  if (!layar.hidden) {
    const o = Math.min(1, sail.o), y = (1 - o) * kotak.h;
    layar.style.transform = o < 1 ? `translateY(${y.toFixed(1)}px)` : '';
    layar.style.clipPath = o < 1 ? `inset(0 0 ${y.toFixed(1)}px)` : '';
    layar.style.opacity = Math.max(0, Math.min(1, (o - .3) * 4));
  }
  for (const p of PAPAN) {                          // tombol asli mengikuti gambar
    const dx = Math.cos(p.a) * L, dz = -Math.sin(p.a) * L * SP, r = Math.atan2(dz, dx), w = Math.hypot(dx, dz) * lihat.s, h = (LB * SP + TB * CP) * lihat.s;
    const cx = lihat.cx + p.x * lihat.s, cy = lihat.cy + lihat.s * (p.z * SP - (p.y + .06) * CP);
    p.el.style.cssText = `width:${w.toFixed(1)}px;height:${h.toFixed(1)}px;transform:translate(${(cx - w / 2).toFixed(1)}px,${(cy - h / 2).toFixed(1)}px) rotate(${r.toFixed(4)}rad);z-index:${p.el.style.zIndex || 2}`;
  }
}

/* ---------- gambar ---------- */
let gambar = () => {}, kainU = null, tenangKan = true;
const acak = b => () => (b = (b * 16807) % 2147483647) / 2147483647;
const HUM = c => { const n = parseInt(c.slice(1), 16); return new THREE.Vector3((n >> 16) / 255, (n >> 8 & 255) / 255, (n & 255) / 255); };

function ukurKain() {
  if (!kainU) return;
  const k = [...layar.querySelectorAll('.kain')];
  for (let i = 0; i < 4; i++) {
    const e = k[i];
    if (!e) { kainU.uP.value[i].set(2, 2, 3, 3); continue; }
    kainU.uP.value[i].set(e.offsetLeft, e.offsetTop, e.offsetLeft + e.offsetWidth, e.offsetTop + e.offsetHeight);
    kainU.uC.value[i].copy(HUM(WARNA[['biru', 'oranye', 'kuning'].find(w => e.classList.contains(w))]));
  }
}

function catPapan(p) {                               // cat klotok: ujung beda warna, huruf bertulis tangan, lecet
  const c = document.createElement('canvas'); c.width = 1296; c.height = 300;
  const g = c.getContext('2d'), r = acak(71 + p.i * 977), w = c.width, h = c.height;
  g.fillStyle = p.cat; g.fillRect(0, 0, w, h);
  const u = w * .075;
  g.fillStyle = p.ujung; g.fillRect(0, 0, u, h); g.fillRect(w - u, 0, u, h);
  g.fillStyle = p.garis; g.fillRect(u + 12, 0, 9, h); g.fillRect(w - u - 21, 0, 9, h);
  // sapuan kuas
  for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(${r() > .5 ? '255,255,255' : '0,0,0'},${r() * .05})`; g.fillRect(r() * w - 200, r() * h, 200 + r() * 700, 1 + r() * 7); }
  const kata = p.id.toUpperCase();
  g.save(); g.translate(w / 2, h / 2 + 6); g.scale(1, 1.26); g.textAlign = 'center'; g.textBaseline = 'middle';
  let fs = 176; g.font = `${fs}px "Bowlby One","Arial Black",sans-serif`;
  const lb = g.measureText(kata).width; fs *= Math.min(1, w * .595 / lb); g.font = `${fs}px "Bowlby One","Arial Black",sans-serif`;
  g.fillStyle = p.bayang; for (let i = 9; i > 0; i--) g.fillText(kata, i, i * .8);
  g.fillStyle = p.huruf; g.fillText(kata, 0, 0); g.restore();
  // celah antara dua bilah, serat, lecet
  g.fillStyle = 'rgba(20,8,0,.55)'; let y = h * .5; for (let x = 0; x < w; x += 6) { y += (r() - .5) * .7; g.fillRect(x, y, 7, 2.4); }
  g.lineCap = 'round';
  for (let i = 0; i < 260; i++) {
    const tepi = r(), x = tepi < .45 ? (r() < .5 ? r() * u * 1.6 : w - r() * u * 1.6) : r() * w, yy = tepi > .8 ? (r() < .5 ? r() * 18 : h - r() * 18) : r() * h;
    g.strokeStyle = ['#b98c58', '#8d633a', '#d2ab78'][r() * 3 | 0]; g.globalAlpha = .35 + r() * .6; g.lineWidth = .6 + r() * r() * 5;
    g.beginPath(); g.moveTo(x, yy); g.lineTo(x + 6 + r() * r() * 90, yy + (r() - .5) * 3); g.stroke();
  }
  g.globalAlpha = 1;
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / L, 1 / LB); t.offset.set(.5, .5); return t;
}

function bangun() {
  const ren = new THREE.WebGLRenderer({ canvas: $('#sungai'), antialias: true, powerPreference: 'high-performance' });
  ren.shadowMap.enabled = true; ren.shadowMap.type = THREE.PCFShadowMap;
  const sc = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 300);
  cam.position.set(0, SP * 80, CP * 80); cam.lookAt(0, 0, 0);
  const sun = new THREE.DirectionalLight('#fff3dc', 3.1); sun.position.set(9, 17, 8); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0006; sun.shadow.normalBias = .02;
  Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 1, far: 60 });
  sc.add(sun, new THREE.HemisphereLight('#dfeaff', '#a8834f', 1.5));

  /* sungai */
  const U = { t: { value: 0 }, uT: { value: [new THREE.Vector4(-9e3, 0, 1, 1), new THREE.Vector4(-9e3, 0, 1, 1)] }, uB: { value: PAPAN.map(() => new THREE.Vector4()).concat([new THREE.Vector4(), new THREE.Vector4()]) }, uE: { value: Array.from({ length: 5 }, () => new THREE.Vector2(L / 2, LB / 2)) }, uG: { value: Array.from({ length: 7 }, () => new THREE.Vector3()) } };
  const DERAU = `
    float h2(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.13);}
    float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}`;
  const air = new THREE.Mesh(new THREE.PlaneGeometry(120, 120).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
    uniforms: U, vertexShader: 'varying vec2 q;void main(){q=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `precision highp float;varying vec2 q;uniform float t;uniform vec4 uB[5];uniform vec2 uE[5];uniform vec3 uG[7];uniform vec4 uT[2];${DERAU}
    float kotak(vec2 p,vec4 b,vec2 e){vec2 r=p-b.xy;r=vec2(b.z*r.x-b.w*r.y,b.w*r.x+b.z*r.y);vec2 k=abs(r)-e;return length(max(k,0.))+min(max(k.x,k.y),0.);}
    float gores(float n,float w){float v=abs(n-.5),f=fwidth(n)*1.1+.0001;return 1.-smoothstep(w,w+f,v);}
    void main(){
      vec2 p=q;float d=99.,g=99.;
      for(int i=0;i<3;i++)d=min(d,kotak(p,uB[i],uE[i]));
      for(int i=3;i<5;i++)g=min(g,kotak(p,uB[i],uE[i]));
      for(int i=0;i<7;i++)g=min(g,length((p-uG[i].xy))-uG[i].z);
      vec2 a=mat2(.985,-.17,.17,.985)*p; a.x-=t*.38;
      vec2 w=vec2(ns(a*.7+3.),ns(a*.7+vec2(9.,t*.08)))-.5;
      float luas=ns(a*vec2(.10,.34)+w*.6), alun=ns(a*vec2(.34,1.5)+w*.9+vec2(0.,t*.05));
      vec3 c=mix(vec3(.425,.325,.185),vec3(.535,.42,.25),luas);
      c*=.965+.08*smoothstep(.35,.65,alun);
      vec2 b=a*vec2(.62,2.7)+w*vec2(1.1,1.7);
      float r1=ns(b+vec2(-t*.10,t*.07)), r2=ns(b*1.23+vec2(t*.06,7.-t*.05));
      float ada=smoothstep(.50,.72,ns(a*vec2(.33,.8)+21.));
      for(int i=0;i<2;i++){vec2 k=abs(gl_FragCoord.xy-uT[i].xy)-uT[i].zw;ada*=mix(.0,1.,smoothstep(0.,uT[i].z*.3,length(max(k,0.))));}
      float gr=gores(r1*.62+r2*.38,.012+.016*ada);
      c=mix(c,vec3(.34,.25,.135),gores(ns(b+vec2(-t*.10,t*.07-.16))*.62+r2*.38,.03)*.35*ada);
      c=mix(c,vec3(.80,.68,.47),gr*ada*.8);
      float kl=ns(a*vec2(1.5,9.)+w*3.);c=mix(c,vec3(.93,.84,.64),smoothstep(.865,.875,kl)*ada);
      float z=d+(ns(p*vec2(1.3,2.)+t*.3)-.5)*.30, f=z*2.1-t*.35, ff=fract(f);
      float tb=.10*(1.-clamp(z/1.3,0.,1.))+.025;
      float cc=smoothstep(.5-tb-.03,.5-tb,ff)*(1.-smoothstep(.5+tb,.5+tb+.03,ff));
      cc*=smoothstep(.30,.42,ns(p*1.1+floor(f)*5.+t*.12));
      c=mix(c,vec3(.80,.68,.47),cc*step(.1,z)*(1.-smoothstep(.35,1.35,z))*.8);
      c*=mix(.80,1.,smoothstep(0.,.5,min(d,g)));
      c=mix(c,vec3(.93,.85,.67),(1.-smoothstep(.03,.05,min(d,g+.02)+(ns(p*4.+t*.7)-.5)*.09))*smoothstep(-.10,-.05,min(d,g)));
      gl_FragColor=vec4(c,1.);}` }));
  sc.add(air);
  const bayang = new THREE.Mesh(new THREE.PlaneGeometry(60, 60).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ color: '#241002', opacity: .46 }));
  bayang.position.y = .012; bayang.receiveShadow = true; sc.add(bayang);

  /* papan, galah, tali */
  const kayu = c => new THREE.MeshStandardMaterial({ color: c, roughness: .85 });
  const talTex = (() => { const c = document.createElement('canvas'); c.width = 32; c.height = 32; const g = c.getContext('2d'); g.fillStyle = '#f6efdc'; g.fillRect(0, 0, 32, 32); g.strokeStyle = '#b89a6a'; g.lineWidth = 5; for (const o of [-32, 0, 32]) { g.beginPath(); g.moveTo(o, 32); g.lineTo(o + 32, 0); g.stroke(); } const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const tali = (x, serong, r = .05) => {
    const a = LB / 2 + .05, b = TB / 2 + .05, q = [[-b * 1.3, a], [b * .4, a + .01], [b, a - .06], [b + .015, a * .4], [b + .015, -a * .4], [b, -a + .06], [b * .4, -a - .01], [-b * 1.3, -a]];
    const k = new THREE.CatmullRomCurve3(q.map(([y, z]) => new THREE.Vector3(x + serong * z / a, y, z)), false, 'catmullrom', .3);
    const g = new THREE.TubeGeometry(k, 48, r, 7); const t = talTex.clone(); t.repeat.set(26, 2); t.needsUpdate = true;
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: t, roughness: .9 })); m.castShadow = true; m.userData.n = g.index.count; return m;
  };
  const grupRakit = new THREE.Group(); sc.add(grupRakit);
  const bambu = kayu('#d9c06a'), ruas = kayu('#a88a3c');
  for (const x of [-TIANG, TIANG]) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(.13, .15, 5.3, 14).rotateX(Math.PI / 2), bambu); m.position.set(x, -.02, .02); m.castShadow = m.receiveShadow = true; grupRakit.add(m);
    for (const z of [-2.35, -1.3, -.1, 1.15, 2.4]) { const n = new THREE.Mesh(new THREE.CylinderGeometry(.158, .158, .05, 14).rotateX(Math.PI / 2), ruas); n.position.set(x, -.02, z); grupRakit.add(n); }
  }
  for (const z of [-JARAK * 1.5, JARAK * 1.5]) { const m = new THREE.Mesh(new THREE.CylinderGeometry(.075, .085, 4.5, 10).rotateZ(Math.PI / 2), bambu); m.position.set(0, .06, z + (z > 0 ? .13 : -.13)); m.castShadow = m.receiveShadow = true; grupRakit.add(m); }
  const slotTex = (() => { const c = document.createElement('canvas'); c.width = 1080; c.height = 250; const g = c.getContext('2d'); g.strokeStyle = '#fff'; g.lineWidth = 7; g.lineCap = 'round'; g.setLineDash([26, 21]); g.strokeRect(12, 14, 1056, 222); return new THREE.CanvasTexture(c); })();
  const bekas = SLOT.map(z => { const m = new THREE.Mesh(new THREE.PlaneGeometry(L, LB).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: slotTex, transparent: true, opacity: 0, depthWrite: false })); m.position.set(0, .2, z); sc.add(m); return m; });
  for (const p of PAPAN) {
    const r = acak(19 + p.i * 331), s = new THREE.Shape(), hx = L / 2, hz = LB / 2, tt = [];
    for (let i = 0; i <= 14; i++) tt.push([-hx + .05 + (L - .1) * i / 14, -hz + r() * .035]);
    tt.push([hx - r() * .04, -hz * .5], [hx - r() * .09, 0], [hx - r() * .04, hz * .5]);
    for (let i = 14; i >= 0; i--) tt.push([-hx + .05 + (L - .1) * i / 14, hz - r() * .035]);
    tt.push([-hx + r() * .04, hz * .5], [-hx + r() * .09, 0], [-hx + r() * .04, -hz * .5]);
    tt.forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y));
    const g = new THREE.ExtrudeGeometry(s, { depth: TB - .05, bevelEnabled: true, bevelThickness: .025, bevelSize: .025, bevelOffset: -.025, bevelSegments: 2 }).translate(0, 0, -(TB - .05) / 2).rotateX(-Math.PI / 2);
    const m = new THREE.Mesh(g, [new THREE.MeshStandardMaterial({ map: catPapan(p), roughness: .62 }), kayu(new THREE.Color(p.cat).multiplyScalar(.72))]);
    m.castShadow = m.receiveShadow = true; p.mesh = new THREE.Group(); p.mesh.add(m);
    p.tali = [-TIANG, TIANG].flatMap(x => [tali(x - .13, 0), tali(x, .02), tali(x + .13, 0), tali(x, .2, .042)]);
    p.tali.forEach(k => p.mesh.add(k)); sc.add(p.mesh);
  }

  /* eceng gondok yang lewat */
  const daun = new THREE.CircleGeometry(.2, 20); { const a = daun.attributes.position; for (let i = 0; i < a.count; i++) { const x = a.getX(i), y = a.getY(i); a.setXYZ(i, x * 1.08, .03 + x * x * 2.2 - y * .12 + y * y * .6, -(y + .2)); } daun.computeVertexNormals(); }
  const bunga = new THREE.IcosahedronGeometry(.06, 1), matD = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: .6 }), matB = new THREE.MeshStandardMaterial({ color: '#c3a8f2', roughness: .7 });
  const gulma = Array.from({ length: 7 }, (_, i) => {
    const r = acak(400 + i * 53), n = 20 + (r() * 14 | 0), g = new THREE.Group(), im = new THREE.InstancedMesh(daun, matD, n), o = new THREE.Object3D(), c = new THREE.Color();
    for (let k = 0; k < n; k++) {
      const a = k * 2.4 + r() * .4, d = .02 + .105 * Math.sqrt(k) * (.85 + r() * .4); o.position.set(Math.cos(a) * d, (n - k) * .012, Math.sin(a) * d); o.rotation.set(0, -a - Math.PI / 2, 0, 'YXZ'); o.rotateX(.16 + r() * .22 - k * .006); o.scale.setScalar(.62 + r() * .5); o.updateMatrix(); im.setMatrixAt(k, o.matrix);
      im.setColorAt(k, c.setHSL(.245 + r() * .06, .52 + r() * .16, .12 + r() * .13));
    }
    im.castShadow = im.receiveShadow = true; g.add(im);
    if (i % 3 === 0) for (let k = 0; k < 9; k++) { const b = new THREE.Mesh(bunga, matB); b.position.set((r() - .5) * .18, .16 + k * .035, (r() - .5) * .18); b.castShadow = true; g.add(b); }
    sc.add(g); return { g, x: -13 + i * 4.1, z: [-3.6, 4.4, .9, -5.4, 2.9, -1.6, 5.6][i], vx: 0, vz: 0, a: r() * 6, r: .42 + n * .009 };
  });

  /* layar terpal, tiang, andang-andang: digambar menghadap mata */
  const gl = new THREE.Group(); gl.quaternion.copy(cam.quaternion); sc.add(gl);
  kainU = { t: U.t, uO: { value: 0 }, uS: { value: new THREE.Vector2(1, 1) }, uP: { value: Array.from({ length: 4 }, () => new THREE.Vector4(2, 2, 3, 3)) }, uC: { value: Array.from({ length: 4 }, () => new THREE.Vector3()) }, uK: { value: 60 } };
  const GEL = `uniform float t;uniform vec2 uS;
    float gel(vec2 p){float k=smoothstep(0.,.5,p.y/uS.y+.08);return k*(sin(p.x*.0085+p.y*.006-t*1.25)*1.+sin(p.x*.017-p.y*.011-t*1.7+1.)*.42+sin(p.x*.031+p.y*.021-t*2.3)*.14);}`;
  const kain = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 90, 60), new THREE.ShaderMaterial({
    uniforms: kainU, side: THREE.DoubleSide,
    vertexShader: `varying vec2 p;uniform float uO,uK;${GEL}
      void main(){vec2 v=vec2(position.x+.5,.5-position.y);p=vec2(v.x*uS.x,v.y*uS.y*uO);
      float g=gel(p);vec2 e=vec2(v.x*2.-1.,v.y);
      float kc=clamp(uS.x/900.,.4,1.);vec2 o=vec2(e.x*e.x*e.x*(g*5.-3.-7.*sin(v.y*3.1416))*kc, 0.);
      o.y=smoothstep(.55,1.,v.y)*(9.*(1.-e.x*e.x)+g*4.);
      vec4 w=modelMatrix*vec4(position,1.);vec4 m=viewMatrix*w;m.xy+=o/uK;gl_Position=projectionMatrix*m;}`,
    fragmentShader: `precision highp float;varying vec2 p;uniform float uO;uniform vec4 uP[4];uniform vec3 uC[4];${GEL}
      ${DERAU}
      float grs(float d,float w){return 1.-smoothstep(w-.7,w+.7,abs(d));}
      void main(){vec3 c=uC[0];float tepi=9.;float js=0.,lipat=0.;
      for(int i=0;i<4;i++){vec4 r=uP[i];if(r.z>4.&&p.x>=r.x-.5&&p.x<=r.z+.5&&p.y>=r.y-.5&&p.y<=r.w+.5){c=uC[i];
        vec2 a=min(p-r.xy,r.zw-p);float d=min(a.x,a.y);float s=a.x<a.y?p.y:p.x;
        lipat=1.-smoothstep(12.5,13.5,d);js=grs(d-9.,.9)*step(.38,fract(s/9.));}}
      vec2 e=vec2(2.,0.);vec2 dg=vec2(gel(p+e.xy)-gel(p-e.xy),gel(p+e.yx)-gel(p-e.yx))/4.;
      float s=dot(dg,vec2(-9.,-5.));
      float lp=ns(vec2(p.x*.05,p.y*.006))-.5; s+=lp*.10*(1.-smoothstep(0.,uS.y*.55,p.y));
      s+=(ns(p*.013+4.)-.5)*.06;
      float an=.5+.5*sin(p.x*2.1)*sin(p.y*2.1);
      c*=1.+clamp(s,-.2,.14)+an*.035-.02;
      c*=mix(1.,.86,lipat);c=mix(c,mix(vec3(1.),c,.25),js*.85);
      float n=max(floor(uS.x/104.),1.),j=uS.x/n;vec2 m=vec2(mod(p.x,j)-j*.5,p.y-13.);float r=length(m);
      c=mix(c,vec3(.80,.78,.72)*(1.+.25*(m.y<0.?1.:-.6)),1.-smoothstep(6.,7.,r));c=mix(c,vec3(.13,.09,.05),1.-smoothstep(2.6,3.4,r));
      float sisa=uS.y*uO-p.y;if(uO<.985)c*=mix(.55,1.,smoothstep(0.,26.,sisa));
      gl_FragColor=vec4(c,1.);}` }));
  kain.castShadow = true; gl.add(kain);
  const silinder = (r1, r2, m, seg = 14) => { const x = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, 1, seg), m); x.castShadow = true; gl.add(x); return x; };
  const tiang = silinder(.075, .13, kayu('#8a5a30')), andang = silinder(.085, .085, bambu), gulung = silinder(.27, .27, kayu(WARNA.biru), 18), pucuk = silinder(.0, .11, kayu(WARNA.oranye), 10);
  andang.rotation.z = gulung.rotation.z = Math.PI / 2;
  const matI = new THREE.MeshStandardMaterial({ map: talTex, roughness: .9 }), ikat = Array.from({ length: 12 }, () => { const m = new THREE.Mesh(new THREE.TorusGeometry(1, .16, 7, 20), matI); m.castShadow = true; gl.add(m); return m; });
  const lilit = Array.from({ length: 4 }, () => { const m = new THREE.Mesh(new THREE.TorusGeometry(.285, .035, 8, 26).rotateY(Math.PI / 2), matI); gl.add(m); return m; });

  const temali = [-1, 1].map(() => silinder(.03, .03, new THREE.MeshStandardMaterial({ color: '#efe3c6', roughness: .9 }), 6)), sumbu = new THREE.Vector3(0, 1, 0), arah = new THREE.Vector3();
  let uk = '', pr = Math.min(devicePixelRatio || 1, 1.75), hitung = 0, lama = 0;
  let panas = false, teks = null;
  const hanyut = (dt, t) => {
    const { cx, cy, s } = lihat, kiri = -cx / s - 1.5, kanan = (W - cx) / s + 1.5;
    gulma.forEach((e, i) => {
        let fx = .42 - e.vx, fz = Math.sin(t * .2 + i) * .06 - e.vz;
        const tolak = (bx, bz, hx, hz, kuat) => { const dx = e.x - Math.max(bx - hx, Math.min(bx + hx, e.x)), dz = e.z - Math.max(bz - hz, Math.min(bz + hz, e.z)), d = Math.hypot(dx, dz) || .01, r = e.r + .5; if (d < r) { const f = (r - d) * kuat; fx += dx / d * f; fz += (Math.abs(dz) < .02 ? (e.z > bz ? 1 : -1) : dz / d) * f + (e.z >= bz ? .6 : -.6) * (r - d); } };
        PAPAN.forEach(p => tolak(p.x, p.z, L / 2, LB / 2, 9)); if (!terpasang() && teks) tolak((teks.left + teks.width / 2 - cx) / s, (teks.top + teks.height / 2 - cy) / s / SP, teks.width / 2 / s, teks.height / 2 / s / SP, 9); tolak(0, 0, 2.3, 2.6, 9);
        e.vx += fx * dt * 1.4; e.vz += fz * dt * 1.4; e.x += e.vx * dt; e.z += e.vz * dt; e.a += (e.vz * .5 + .05) * dt;
        if (e.x > kanan) { e.x = kiri; e.z = (i / 7 - .5) * (H / s / SP) * .95 + (H / 2 - cy) / s / SP; e.vz = 0; }
    });
  };
  gambar = (t, dt) => {
    hitung++; lama += dt;                             // perangkat lambat: turunkan ketajaman, bukan kelancaran
    if (hitung === 45) { if (lama / 45 > .027 && pr > .7) { pr = Math.max(.7, pr * .72); uk = ''; tenangKan = true; } hitung = lama = 0; }
    const u = W + 'x' + H; if (u !== uk) { uk = u; ren.setPixelRatio(pr); ren.setSize(W, H, false); }
    const { cx, cy, s } = lihat, X = x => (x - cx) / s, Y = y => (cy - y) / s;
    cam.left = -cx / s; cam.right = (W - cx) / s; cam.top = cy / s; cam.bottom = -(H - cy) / s; cam.updateProjectionMatrix();
    U.t.value = t;
    if (tenangKan) { tenangKan = false; const pr = ren.getPixelRatio();             // air tenang di bawah teks
      [awal, $('#tepi')].forEach((e, i) => { const k = e.getBoundingClientRect(); if (!i) teks = k; i || !terpasang() ? U.uT.value[i].set((k.left + k.width / 2) * pr, (H - k.top - k.height / 2) * pr, k.width / 2 * pr, k.height / 2 * pr) : U.uT.value[i].x = -9e4; }); }
    const goyang = TENANG ? 0 : 1, muat = 1.6 - terpasang() * .4;
    grupRakit.position.y = rakit.dip * .5 + Math.sin(t * 1.1) * .02 * goyang; grupRakit.rotation.set(rakit.roll * .25 + Math.sin(t * .9) * .006 * muat * goyang, 0, Math.sin(t * .7) * .007 * muat * goyang);
    grupRakit.updateMatrixWorld();
    const v = new THREE.Vector3();
    PAPAN.forEach((p, i) => {
      const g = p.mesh; g.rotation.set(0, p.a, 0); g.position.set(p.x, .1 + p.y, p.z);
      if (p.mendarat) { v.set(p.x, .1 + p.y, p.z).applyMatrix4(grupRakit.matrixWorld); g.position.copy(v); g.rotation.x = grupRakit.rotation.x; g.rotation.z = grupRakit.rotation.z; }
      else if (goyang) { g.position.y += Math.sin(t * 1.3 + i * 2) * .025; g.rotation.x = Math.sin(t * .9 + i) * .02; g.rotation.z = Math.sin(t * .7 + i * 1.7) * .012 + p.va * .02; }
      p.tali.forEach((k, j) => { const q = Math.max(0, Math.min(1, p.ikat * 2.2 - (j % 4) * .38)); k.visible = q > 0; k.geometry.setDrawRange(0, Math.floor(q * k.userData.n / 42) * 42); });
      const naik = p.y > .3 ? 60 : 0; U.uB.value[i].set(p.x + naik, p.z, Math.cos(p.a), Math.sin(p.a));
    });
    bekas.forEach((m, i) => { const isi = PAPAN.some(p => p.slot === i), dekat = PAPAN.some(p => { if (!p.seret?.aktif || p.slot !== null) return false; const n = terdekat(p); return n && n.slot === i && n.d < 2.4; }); const mau = isi ? 0 : dekat ? 1 : terpasang() ? .4 : .62; m.material.opacity += (mau - m.material.opacity) * Math.min(1, dt * 9 + (TENANG ? 1 : 0)); m.visible = m.material.opacity > .02; });
    U.uB.value[3].set(-TIANG, .02, 1, 0); U.uB.value[4].set(TIANG, .02, 1, 0); U.uE.value[3].set(.14, 2.65); U.uE.value[4].set(.14, 2.65);
    if (!panas) { panas = true; for (let i = 0; i < 70; i++) hanyut(.05, t); } else if (!TENANG) hanyut(dt, t);
    gulma.forEach((e, i) => {
      e.g.position.set(e.x, Math.sin(t * 1.2 + i) * .02, e.z); e.g.rotation.y = e.a; U.uG.value[i].set(e.x, e.z, e.r * .82);
    });
    // layar
    const o = Math.max(0, sail.o), b = Math.min(1, o * 3.2), lp = 6 * s, dasar = cy - (JARAK * 1.5 * SP + .55) * s;
    const ya = dasar + (kotak.y + 6 - dasar) * o, lw = lp + (kotak.w - lp) * b, d = 0;
    kain.visible = o > .015;
    if (kain.visible) { const h = Math.max(1, kotak.h * Math.min(1.02, o)); kain.scale.set(lw / s, h / s, 1); kain.position.set(0 + X(W / 2) * b, Y(kotak.y + (1 - Math.min(1, o)) * kotak.h + h / 2) , d); kainU.uO.value = Math.min(1, o); kainU.uS.value.set(kotak.w, kotak.h); kainU.uK.value = s; }
    const mx = X(W / 2) * b;
    andang.position.set(mx, Y(ya), d + .12); andang.scale.y = (lw + 44) / s;
    const tipis = Math.max(.001, 1 - o * 1.15); gulung.visible = o < .8; if (sail.kunci) { const k = layar.querySelector('.kain'); gulung.material.color.set(WARNA[['biru', 'oranye', 'kuning'].find(w => k.classList.contains(w))]); } gulung.position.set(mx, Y(ya) - .22 * tipis, d + .2); gulung.scale.set(tipis, lw / s * .96, tipis);
    lilit.forEach((m, i) => { m.visible = o < .03; m.position.set(mx + (i - 1.5) * lp / s * .25, Y(ya) - .22, d + .2); });
    const kaki = Y(dasar) - .5, ujung = Math.max(Y(dasar) + 1.15, Y(ya) + 20 / s * o); tiang.position.set(mx * 1, (kaki + ujung) / 2, d - .35); tiang.scale.y = ujung - kaki; pucuk.position.set(mx, ujung + .12, d - .35); pucuk.scale.y = .3;
    const n = Math.max(1, Math.floor(kotak.w / 104));
    ikat.forEach((m, i) => { m.visible = i < n && o > .2; m.position.set(mx + ((i + .5) / n - .5) * lw / s, Y(ya + 4), d + .12); m.scale.set(3.4 / s, 11.5 / s, 9 / s); m.rotation.z = -.22; });
    temali.forEach((m, i) => { const q = i ? 1 : -1; m.visible = o > .9; const x1 = X(kotak.x + (i ? kotak.w - 9 : 9)), y1 = Y(kotak.y + kotak.h - 6), x2 = q * TIANG, y2 = (JARAK * 1.5 + .5) * SP; arah.set(x2 - x1, y2 - y1, 0); m.position.set((x1 + x2) / 2, (y1 + y2) / 2, -.3); m.scale.y = arah.length(); m.quaternion.setFromUnitVectors(sumbu, arah.normalize()); });
    ren.render(sc, cam);
  };
  return ren;
}

/* ---------- mulai ---------- */
function mulai() {
  tata(); Object.assign(lihat, tuju);
  const mau = location.hash.slice(1).split('-').filter(id => PAPAN.some(p => p.id === id));
  try { bangun(); } catch (e) { root.classList.add('datar'); console.warn('Tanpa WebGL:', e.message); }
  mau.forEach((id, n) => { const p = PAPAN.find(q => q.id === id); pasang(p, n); });
  Object.assign(lihat, tuju);
  PAPAN.forEach(p => { if (p.slot !== null) { p.x = 0; p.z = SLOT[p.slot]; p.mendarat = true; p.ikat = 1; } else [p.x, p.z, p.a] = rumah(p); });
  if (mau.length) { sail.nanti = kunci(); gantiIsi(); }
  let lalu = performance.now(), t = 4;
  const putar = kini => {
    let dt = Math.min(.1, (kini - lalu) / 1000); lalu = kini; if (!TENANG) t += dt;
    const n = Math.max(1, Math.ceil(dt / .012)); for (let i = 0; i < n; i++) langkah(dt / n, t);
    gambar(t, dt); requestAnimationFrame(putar);
  };
  requestAnimationFrame(putar);
}
addEventListener('resize', () => { tata(); pakaiKotak(); if (sail.kunci) ukurKain(); });
addEventListener('hashchange', () => { const m = location.hash.slice(1).split('-'); PAPAN.forEach(p => { const ada = m.includes(p.id); if (ada && p.slot === null) pasang(p); else if (!ada && p.slot !== null) lepas(p); }); });
Promise.race([Promise.all([document.fonts.load('40px "Bowlby One"'), document.fonts.load('17px "Familjen Grotesk"')]), new Promise(r => setTimeout(r, 2500))]).catch(() => {}).then(mulai);
}
