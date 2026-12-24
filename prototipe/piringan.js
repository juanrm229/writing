/* Prototipe beranda: satu piringan yang alurnya adalah teks ceritanya sendiri.

   Setiap cincin memuat satu baris naskah, persis seperti baris itu jatuh di halaman baca, lalu diteruskan
   melingkar oleh kalimat-kalimat sesudahnya. Menjatuhkan jarum = kamera mendekat (uS), lalu kelengkungan
   cincin dihapus (uR menuju tak hingga). Busur berjari-jari tak hingga adalah garis lurus, jadi alur menjadi
   paragraf tanpa trik lain. Di akhir, huruf di kanvas diganti teks HTML di posisi yang sama.
   Tidak memakai View Transitions. */
(async () => {
  const $ = s => document.querySelector(s), body = document.body, root = document.documentElement;
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t;
  const smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
  const io = t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2), out = t => 1 - Math.pow(1 - t, 3);
  const TAU = Math.PI * 2, tenang = matchMedia('(prefers-reduced-motion: reduce)');
  const simpan = { get(k) { try { return JSON.parse(localStorage.getItem('qm:proto:' + k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem('qm:proto:' + k, JSON.stringify(v)); } catch { /* tanpa simpanan */ } } };

  /* ---------- ruangan: satu warna untuk tiap cerita (L, C, H oklch) ---------- */
  const RUANG = {
    'semua-yang-pernah': [.67, .135, 38], 'kepala-yang-dingin-kota-yang-hangat': [.71, .09, 178], 'usia-pulang': [.47, .1, 268],
    'giliran': [.77, .095, 18], 'sebelum-makna-menemukan-kita': [.83, .055, 225], 'anda-di-sini': [.49, .16, 257],
    'interlude': [.79, .09, 140], 'yang-tidak-pernah-dibacakan': [.8, .07, 66], 'terlambat-satu-menit': [.79, .135, 84],
    'di-dasar-rumah': [.45, .065, 48], 'di-waktu-yang-tepat': [.7, .02, 240], 'pabrik-mimpi': [.46, .13, 302],
    'the-moon-behind-my-eyes': [.42, .07, 280], 'the-bird-and-its-shadow': [.85, .12, 97], 'paid-in-full': [.49, .17, 25],
    'trillions-of-seconds': [.44, .075, 214], 'the-room': [.71, .1, 350], 'thought-log-003-the-resonance-of-silence': [.8, .045, 195],
    'thought-log-002-the-dissonant-shell': [.76, .085, 312], 'thought-log-001-the-cartesian-void': [.72, .05, 118]
  };
  function rgb([L, C, H]) {
    const h = H * Math.PI / 180, a = C * Math.cos(h), b = C * Math.sin(h);
    const l = (L + .3963377774 * a + .2158037573 * b) ** 3, m = (L - .1055613458 * a - .0638541728 * b) ** 3, s = (L - .0894841775 * a - 1.291485548 * b) ** 3;
    return [4.0767416621 * l - 3.3077115913 * m + .2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - .3413193965 * s, -.0041960863 * l - .7034186147 * m + 1.707614701 * s]
      .map(x => clamp(x <= .0031308 ? 12.92 * x : 1.055 * Math.pow(x, 1 / 2.4) - .055));
  }
  const css = c => 'rgb(' + c.map(x => Math.round(x * 255)).join(' ') + ')';
  const gelapMQ = matchMedia('(prefers-color-scheme: dark)');
  const gelap = () => { const t = root.dataset.theme; return t ? t === 'dark' : gelapMQ.matches; };
  function warna(w) {
    const [L, C, H] = RUANG[w.slug] || [.75, .06, 60], d = gelap();
    const ruang = d ? [.2 + (L - .42) * .16, C * .5, H] : [L, C, H], terang = ruang[0] < .6;
    return {
      ruang: rgb(ruang), tinta: rgb(terang ? [.96, .018, H] : [.17, .025, H]), punggung: rgb(d ? [L * .82, C, H] : [L, C, H]),
      vinil: rgb([d ? .135 : .165, C * .28, H]), huruf: rgb([.93, .035, H]), label: rgb([d ? .82 : .92, .035, H]), benang: rgb([Math.min(L, .56), Math.max(C, .06), H]),
      kertas: rgb(d ? [.19, .018, H] : [.972, .011, H]), tulis: rgb(d ? [.9, .015, H] : [.21, .02, H])
    };
  }

  /* ---------- naskah ---------- */
  let KARYA;
  try { KARYA = await (await fetch('naskah.json')).json(); } catch { $('#kalimat').textContent = 'Naskah belum bisa dimuat. Muat ulang halaman ini.'; body.dataset.layar = 'beranda'; return; }
  const polos = p => p.replace(/^#{1,6}\s+/, '').replace(/^>\s?/gm, '').replace(/\*+/g, '').replace(/\s+/g, ' ').trim();
  KARYA.forEach(w => {
    w.teks = w.isi.filter(p => /\p{L}/u.test(p)).map(polos).join(' ');
    const semua = w.isi.filter(p => !/^#/.test(p)).flatMap(p => (w.puisi ? p.split('\n') : [p]).flatMap(b => (w.puisi && b.length < 118 ? b : polos(b).match(/[^.!?…]+[.!?…]+[”’]?/g) || []))).map(polos);
    const bagus = semua.filter(k => k.length > 24 && k.length < 118 && /^[“\p{Lu}]/u.test(k) && k.split('“').length === k.split('”').length);
    w.kalimat = [...new Set([w.baris, ...bagus].filter(Boolean))].slice(0, 60);
    if (!w.kalimat.length) w.kalimat = [w.judul];
    w.baca = 0; // posisi gulir terakhir
  });

  let kini = Math.max(0, KARYA.findIndex(w => w.slug === (location.hash.slice(1) || simpan.get('cerita') || 'usia-pulang'))), W = KARYA[kini], K = warna(W);

  /* ---------- halaman baca ---------- */
  const baca = $('#baca'), naskah = $('#naskah');
  function sisip(el, t) { // *miring* dan **tebal**, sisanya teks biasa
    t.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/).forEach(x => {
      const m = x.match(/^(\*\*?)(.+?)\1$/s);
      if (m) { const e = document.createElement(m[1] === '**' ? 'strong' : 'em'); e.textContent = m[2]; el.append(e); } else if (x) el.append(x);
    });
  }
  const buat = (tag, isi, kelas) => { const e = document.createElement(tag); if (kelas) e.className = kelas; if (isi) sisip(e, isi); return e; };
  const ketOf = w => [w.jenis, w.bab ? w.bab + ' bab' : '', w.menit + ' menit'].filter(Boolean).join(', ');
  function pasangNaskah(w) {
    naskah.lang = w.lang;
    const el = [buat('h2', w.judul), buat('p', w.judulBab || ketOf(w), 'ket')];
    w.isi.forEach(p => {
      if (!/\p{L}|\p{N}/u.test(p)) el.push(buat('hr'));
      else if (/^#/.test(p)) el.push(buat('h3', p.replace(/^#+\s+/, '')));
      else el.push(buat('p', w.puisi ? p : p.replace(/^>\s?/gm, ''), w.puisi || p.includes('\n') ? 'bait' : ''));
    });
    const usai = buat('p', '', 'usai'); usai.lang = 'id';
    const a = document.createElement('a'); a.href = 'https://quietmargins.site/#baca-' + w.slug; a.textContent = w.bab > 1 ? 'Lanjut ke bab berikutnya di Quiet Margins' : 'Buka cerita ini di Quiet Margins';
    usai.append(a); el.push(usai);
    naskah.replaceChildren(...el);
    baca.scrollTop = w.baca;
  }

  /* ---------- WebGL ---------- */
  const cv = $('#panggung');
  const gl = cv.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
  const UMUM = `#version 300 es
  precision highp float; precision highp int;
  uniform vec2 uRes, uC, uA, uCahaya; uniform float uS, uR, uPhi, uRho, uMiring, uJauh, uKertas, uLurus, uDenyut, uDalam, uHadir, uTampak;
  uniform vec3 uRuang, uVinil, uHuruf, uKer, uTulis;
  const float TAU = 6.2831853;
  // alur piringan memantulkan cahaya tegak lurus arah putarnya: itulah kilau dasi kupu-kupu di vinil
  float kilau(vec2 p, vec2 pusat, float n) {
    vec2 q = p - pusat; vec2 T = normalize(vec2(-q.y, q.x) + 1e-5);
    vec3 L = normalize(vec3(uCahaya - p, uRes.y * .42)), H = normalize(L + vec3(0., 0., 1.));
    float t = dot(T, H.xy); return pow(max(0., 1. - t * t), n) * (.35 + .65 * L.z);
  }
  vec2 pusat() { return uA + uS * uR * vec2(-sin(uPhi), cos(uPhi)); }
  // kertas merambat dari titik jarum: tiap baris berganti tinta sekejap, jadi teksnya selalu terbaca
  float kertas(vec2 p) { float w = uRes.y * .2, j = uRes.y * 1.1 + uRes.x * .4; return smoothstep(0., 1., (uKertas * (j + w) - length((p - uA) * vec2(.7, 1.))) / w); }
  float denyut(float y) { float d = (y - uDenyut * uDalam * 1.25) / (uDalam * .09); return uDenyut > 0. ? exp(-d * d) * (1. - smoothstep(.75, 1., uDenyut)) : 0.; }`;
  const V_LATAR = `#version 300 es
  void main() { gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4. - 1., 0., 1.); }`;
  const F_LATAR = UMUM + `
  uniform sampler2D uLabel, uTenaga; uniform float uDpr, uGelap; out vec4 o;
  float acak(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
  float acak1(float x) { float i = floor(x), f = fract(x); return mix(acak(vec2(i, 3.)), acak(vec2(i + 1., 3.)), f * f * (3. - 2. * f)); }
  void main() {
    vec2 p = vec2(gl_FragCoord.x, uRes.y * uDpr - gl_FragCoord.y) / uDpr, asli = p;
    // ruangan: satu cahaya, sisanya jatuh pelan
    float g = exp(-dot(p - uCahaya, p - uCahaya) / (uRes.y * uRes.y * .5));
    vec3 ruang = uRuang * (mix(.93, .8, uGelap) + g * mix(.14, .62, uGelap));
    vec2 c0 = pusat(); float rpx = uR * uS;
    // balikkan kemiringan piringan
    vec2 q = p - uC; float ca = cos(uMiring), sa = sin(uMiring);
    float x = q.x * uJauh / (uJauh * ca - q.x * sa), k = uJauh / (uJauh + x * sa);
    vec2 pl = uC + vec2(x, q.y / k);
    bool balik = k < 0.;
    // bayangan
    vec2 arah = normalize(c0 - uCahaya + 1e-4) * uRes.y * .035;
    vec2 qs = p - c0 - arah - vec2(0., uRes.y * .02); qs.x /= max(.04, abs(ca));
    float bay = 1. - smoothstep(-uRes.y * .02, uRes.y * .1, length(qs) - rpx);
    ruang *= 1. - bay * .42 * uHadir;
    // koordinat halaman: X sepanjang alur, y ke arah pusat
    vec2 d = (pl - uA) / uS; float cp = cos(uPhi), sp = sin(uPhi);
    d = vec2(d.x * cp + d.y * sp, -d.x * sp + d.y * cp);
    float r = length(vec2(d.x, uR - d.y)), y = (2. * uR * d.y - dot(d, d)) / (uR + r);
    float px = 1. / uS / uDpr, dalam = smoothstep(-px, px, y);
    vec3 col = uVinil;
    float ten = texture(uTenaga, vec2(clamp(y / uDalam, 0., 1.), .5)).r;
    float serat = acak1(y / 5.) * .5 + acak1(y / 13.) * .5;
    float kl = kilau(pl, c0, 9.) * .085 + kilau(pl, c0, 90.) * .2;
    float pel = smoothstep(uDalam * 1.02, uDalam * 1.0, y);
    col += (uHuruf * .55 + .25) * kl * mix(1.5, .45 + .8 * serat, ten * pel);
    col += uHuruf * denyut(y) * .16;
    col += uHuruf * .3 * smoothstep(9., 3., y) * smoothstep(0., 2., y) * (.25 + kl * 4.); // bibir piringan
    // label
    float rl = uR - uDalam * 1.06; vec2 v = vec2(d.x, d.y - uR); float cr = cos(uRho), sr = sin(uRho);
    v = vec2(v.x * cr + v.y * sr, -v.x * sr + v.y * cr);
    if (rl < uR * .8) {
      float m = 1. - smoothstep(rl - px, rl + px, r);
      vec3 lb = texture(uLabel, v / rl * .5 + .5).rgb * (.86 + .2 * exp(-dot(pl - uCahaya, pl - uCahaya) / (uRes.y * uRes.y * .7)));
      lb *= mix(1., .84, uGelap); lb *= .9 + .1 * smoothstep(0., rl * .05, rl - r);
      col = mix(col, lb, m);
      float lub = rl * .045; col = mix(col, ruang * .55, 1. - smoothstep(lub - px, lub + px, r));
    }
    col = mix(ruang, col, dalam * uHadir);
    col = mix(col, uKer, kertas(p));
    col += (acak(asli + fract(uRho)) - .5) * .014;
    o = vec4(col, 1.);
  }`;
  const V_HURUF = UMUM + `
  layout(location=0) in vec3 aPos; layout(location=1) in vec4 aUV; layout(location=2) in vec4 aKotak; layout(location=3) in float aJenis;
  out vec2 vUV; out vec4 vW;
  void main() {
    vec2 s = vec2(gl_VertexID & 1, gl_VertexID >> 1);
    vec2 g = (aKotak.xy + s * aKotak.zw) * aPos.z; float yy = aPos.y + g.y;
    float th = (aPos.x + g.x) / (uR - aPos.y) + uRho, h = sin(th * .5);
    vec2 d = vec2((uR - yy) * sin(th), 2. * uR * h * h + yy * cos(th));
    float cp = cos(uPhi), sp = sin(uPhi);
    vec2 p = uA + uS * vec2(d.x * cp - d.y * sp, d.x * sp + d.y * cp), q = p - uC;
    float k = uJauh / (uJauh + q.x * sin(uMiring)); vec2 l = uC + vec2(q.x * cos(uMiring), q.y) * k;
    gl_Position = vec4(l / uRes * vec2(2., -2.) + vec2(-1., 1.), 0., 1.);
    vUV = aUV.xy + s * aUV.zw;
    vec2 c0 = pusat(); float kl = kilau(p, c0, 14.) * .5 + kilau(p, c0, 120.) * .8;
    float a = .3 + kl * .75 + denyut(aPos.y) * .9;
    // yang bukan baris halaman (lanjutan melingkar) memudar saat alur diluruskan
    a = mix(a, 1. - aJenis, smoothstep(.0, .75, uLurus)); a *= mix(1., 1. - aJenis, smoothstep(.1, .6, uLurus));
    vW = vec4(mix(uHuruf, uTulis, smoothstep(.3, .6, kertas(p))), min(1., a) * uHadir * uTampak);
  }`;
  const F_HURUF = `#version 300 es
  precision highp float; in vec2 vUV; in vec4 vW; uniform sampler2D uAtlas; out vec4 o;
  void main() { float a = texture(uAtlas, vUV).r * vW.a; o = vec4(vW.rgb * a, a); }`;

  let G = null;
  function program(v, f) {
    const p = gl.createProgram();
    [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]].forEach(([t, src]) => { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); });
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); }
    return { p, u };
  }
  function tekstur(unit, src, mip) {
    const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t);
    if (src) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
    if (mip) gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
    [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach(x => gl.texParameteri(gl.TEXTURE_2D, x, gl.CLAMP_TO_EDGE));
    return t;
  }

  /* ---------- atlas huruf ---------- */
  const GAYA = [['400 54px Newsreader', 54], ['italic 400 54px Newsreader', 54], ['500 100px Newsreader', 100]];
  const atlas = [new Map(), new Map(), new Map()];
  function buatAtlas() {
    const c = document.createElement('canvas'); c.width = c.height = 2048;
    const x = c.getContext('2d', { willReadFrequently: true }); x.fillStyle = '#000'; x.fillRect(0, 0, 2048, 2048); x.fillStyle = '#fff';
    const isi = [...new Set(KARYA.map(w => w.teks + w.isi.join('')).join(''))].filter(c => c.trim());
    const judul = [...new Set(KARYA.map(w => w.judul + w.isi.filter(p => /^#/.test(p)).join('')).join(''))].filter(c => c.trim());
    let X = 0, Y = 0;
    GAYA.forEach(([font, F], g) => {
      x.font = font; const P = Math.round(F * .16), hh = Math.ceil(F * 1.12) + P * 2, naik = Math.round(F * .84) + P; X = 0;
      (g === 2 ? judul : isi).forEach(ch => {
        const adv = x.measureText(ch).width, ww = Math.ceil(adv) + P * 2;
        if (X + ww > 2048) { X = 0; Y += hh; }
        if (Y + hh > 2048) return;
        x.fillText(ch, X + P, Y + naik);
        atlas[g].set(ch, { adv: adv / F, uv: [X / 2048, Y / 2048, ww / 2048, hh / 2048], k: [-P / F, -naik / F, ww / F, hh / F] });
        X += ww;
      });
      atlas[g].spasi = x.measureText(' ').width / F; const m = x.measureText('H'); atlas[g].naik = m.fontBoundingBoxAscent / F;
      Y += hh;
    });
    G.atlas = tekstur(0, c, true);
  }

  /* ---------- label: benang kata pertama ceritanya, seperti sampul di situs sekarang ---------- */
  const kLabel = document.createElement('canvas'); kLabel.width = kLabel.height = 1024;
  function lukisLabel(w, K) {
    const x = kLabel.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0);
    x.fillStyle = css(K.label); x.fillRect(0, 0, 1024, 1024);
    x.translate(512, 512); x.strokeStyle = css(K.benang); x.globalAlpha = .5; x.lineWidth = 1.7;
    const huruf = w.teks.toLowerCase().replace(/[^a-z ]/g, '').slice(0, 900), T = [...Array(26)].map((_, i) => [Math.cos(i / 26 * TAU) * 474, Math.sin(i / 26 * TAU) * 474]);
    for (let i = 1; i < huruf.length; i++) {
      const a = huruf.charCodeAt(i - 1) - 97, b = huruf.charCodeAt(i) - 97; if (a < 0 || b < 0 || a === b) continue;
      const j = (i * 37 % 13 - 6) * 1.3; x.beginPath(); x.moveTo(T[a][0] + j, T[a][1] - j); x.lineTo(T[b][0] - j, T[b][1] + j); x.stroke();
    }
    x.globalAlpha = 1; x.fillStyle = css(K.label); x.beginPath(); x.arc(0, 0, 262, 0, TAU); x.fill();
    // judul di tengah label, dipecah supaya muat
    x.fillStyle = css(K.vinil); x.textAlign = 'center';
    const baris = []; w.judul.split(' ').forEach(k => { const l = baris.length - 1; if (l >= 0 && (baris[l] + ' ' + k).length < 15) baris[l] += ' ' + k; else baris.push(k); });
    const u = Math.min(60, 150 / baris.length * 1.1); x.font = `500 ${u}px Newsreader`;
    const lebar = Math.max(...baris.map(b => x.measureText(b).width)); if (lebar > 400) x.font = `500 ${u * 400 / lebar}px Newsreader`;
    baris.forEach((b, i) => x.fillText(b, 0, -62 - (baris.length - 1 - i) * u * 1.02));
    x.font = '500 27px Geist'; x.fillText(w.jenis + ', ' + w.menit + ' menit', 0, 96); x.fillText('Juan', 0, 136);
  }

  /* ---------- tata letak ---------- */
  let U = {}, armP = {};
  function tata() {
    const w = innerWidth, h = innerHeight, tegak = matchMedia('(max-width: 760px), (max-aspect-ratio: 1/1)').matches, dpr = Math.min(devicePixelRatio || 1, 2);
    let cx, cy, r, phi, pv;
    if (tegak) {
      const atas = Math.max(188, h * (w > 500 ? .285 : .245)), bawah = $('.kendali').getBoundingClientRect().top || h * .72;
      r = clamp((bawah - atas) / 2 - 5, 84, w * .6); cx = w * .5 + Math.max(0, r - w * .5) * .4; cy = atas + r; phi = -.12; pv = [w + 30, atas - 34];
    } else { r = Math.min(h * .62, w * .4); cx = Math.min(w - r * .54, w * .43 + r); cy = h * .63; phi = -.7; pv = [cx - Math.sin(.7) * r + 76, -46]; }
    U = { w, h, dpr, tegak, cx, cy, r, phi };
    root.style.setProperty('--cx', cx + 'px'); root.style.setProperty('--cy', cy + 'px'); root.style.setProperty('--r', r + 'px');
    if (gl) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); gl.viewport(0, 0, cv.width, cv.height); }
    // skala teks di piringan: selebar halaman baca menjadi cincin selebar jari
    const isi = tegak ? .69 : .635; U.s0 = Math.min(.235, r * isi / (h + 30)); U.Rf = r / U.s0; U.dalam = r * isi / U.s0;
    lengan(pv);
  }

  /* ---------- mengukur halaman baca, lalu menyusunnya menjadi cincin ---------- */
  const F = 12; // angka per huruf
  function susun(w) {
    baca.classList.add('ukur');
    const teratas = baca.scrollTop > 40, kotak = naskah.getBoundingClientRect(), xc = kotak.left + kotak.width / 2;
    const y0 = teratas ? 58 : naskah.firstElementChild.getBoundingClientRect().top - 34;
    const baris = [], jalan = document.createTreeWalker(naskah, NodeFilter.SHOW_TEXT), rg = document.createRange();
    let selesai = false;
    for (let n; !selesai && (n = jalan.nextNode());) {
      const el = n.parentElement; if (el.closest('.ket, .usai')) continue;
      const bb = el.closest('article > *').getBoundingClientRect(); if (bb.bottom < y0) continue;
      const st = getComputedStyle(el), fs = parseFloat(st.fontSize), judul = !!el.closest('h2, h3'), g = judul ? 2 : st.fontStyle === 'italic' ? 1 : 0, t = n.data;
      for (let i = 0; i < t.length; i++) {
        const a = atlas[g].get(t[i]); if (!a) continue;
        rg.setStart(n, i); rg.setEnd(n, i + 1); const b = rg.getBoundingClientRect(); if (!b.width || b.top < y0) continue;
        const y = b.top + atlas[g].naik * fs - y0; if (y > U.dalam) { selesai = true; break; }
        let l = baris[baris.length - 1]; if (!l || Math.abs(l.y - y) > 4) baris.push(l = { y, fs, g, h: [], judul, kiri: b.left - xc });
        l.h.push(b.left - xc, a); l.kanan = b.right - xc;
      }
    }
    baca.classList.remove('ukur');
    const data = [], isi = w.teks; let kur = teratas ? Math.floor(isi.length * .4) : Math.min(600, isi.length >> 1);
    const taruh = (x, y, fs, a, jenis) => data.push(x, y, fs, a.uv[0], a.uv[1], a.uv[2], a.uv[3], a.k[0], a.k[1], a.k[2], a.k[3], jenis);
    const tenaga = new Uint8Array(512 * 4);
    const isiCincin = (y, fs, g, dari, sampai, sumber) => {
      const s = sumber || isi; let x = dari, i = 0; if (!sumber) { i = isi.indexOf(' ', kur) + 1; }
      const utuh = sumber ? [...sumber].reduce((n, c) => n + (atlas[g].get(c)?.adv ?? atlas[g].spasi) * fs, 0) : 0;
      while (x < sampai) { if (sumber && i % s.length === 0 && x + utuh > sampai) break; const ch = s[i++ % s.length], a = atlas[g].get(ch); if (!a) { x += atlas[g].spasi * fs; continue; } if (x + a.adv * fs > sampai) break; taruh(x, y, fs, a, 1); x += a.adv * fs; }
      if (!sumber) kur = i % s.length;
    };
    baris.forEach(l => {
      for (let i = 0; i < l.h.length; i += 2) taruh(l.h[i], l.y, l.fs, l.h[i + 1], 0);
      const kel = TAU * (U.Rf - l.y); isiCincin(l.y, l.fs, l.g, l.kanan + l.fs * (l.judul ? .9 : .3), kel + l.kiri - l.fs * .5, l.judul ? w.judul + '   ' : null);
      for (let i = Math.floor((l.y - l.fs) / U.dalam * 512); i < (l.y + l.fs * .5) / U.dalam * 512; i++) if (i >= 0 && i < 512) tenaga[i * 4] = 255;
    });
    // naskah pendek: sisa piringan diisi ulang puisinya, supaya alurnya tetap penuh
    const lh = 32, akhir = baris.length ? baris[baris.length - 1].y : 0;
    for (let y = akhir + lh * 2.4; y < U.dalam - 8; y += lh) { isiCincin(y, 19, 0, 0, TAU * (U.Rf - y) - 10); for (let i = Math.floor((y - 19) / U.dalam * 512); i < (y + 9) / U.dalam * 512 && i < 512; i++) tenaga[i * 4] = 255; }
    lukisLabel(w, warna(w));
    return { data: new Float32Array(data), tenaga, xc, y0 };
  }
  let D = { n: 0, xc: 0, y0: 0 };
  function unggah(d) {
    D = { n: d.data.length / F, xc: d.xc, y0: d.y0 };
    if (!G) return;
    gl.bindBuffer(gl.ARRAY_BUFFER, G.buf); gl.bufferData(gl.ARRAY_BUFFER, d.data, gl.STATIC_DRAW);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, G.label); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, kLabel); gl.generateMipmap(gl.TEXTURE_2D);
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, G.tenaga); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 512, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, d.tenaga);
  }

  /* ---------- lengan jarum ---------- */
  const L = $('#lengan');
  function lengan([px, py]) {
    const qx = U.cx + Math.sin(U.phi) * U.r * .985, qy = U.cy - Math.cos(U.phi) * U.r * .985, p = Math.hypot(qx - px, qy - py), sudut = Math.atan2(qy - py, qx - px) * 180 / Math.PI, k = U.tegak ? .72 : 1;
    armP = { px, py, qx, qy, sudut, lepas: U.tegak ? Math.atan(26 / p) * 180 / Math.PI : 13 };
    const bentuk = `<path d="M0 0H${p - 46 * k}" stroke-width="${8 * k}" stroke-linecap="round"/><path d="M${p - 50 * k} ${-9 * k}h${34 * k}l${16 * k} ${5 * k}v${9 * k}l${-14 * k} ${4 * k}h${-36 * k}z" stroke="none" class="k"/>`;
    L.innerHTML = `<svg width="1" height="1"><defs><linearGradient id="lg" x1="0" y1="0" x2="0" y2="1" gradientUnits="objectBoundingBox"><stop offset="0" stop-color="#fff"/><stop offset=".5" stop-color="#c9c8c6"/><stop offset="1" stop-color="#77767a"/></linearGradient></defs>
      <g class="bay" stroke="#000" fill="#000" opacity=".3">${bentuk}</g>
      <g class="tubuh"><rect x="0" y="${-4 * k}" width="${p - 46 * k}" height="${8 * k}" rx="${4 * k}" fill="url(#lg)"/><path d="M${p - 50 * k} ${-9 * k}h${34 * k}l${16 * k} ${5 * k}v${9 * k}l${-14 * k} ${4 * k}h${-36 * k}z" fill="#1a191c"/><rect x="${p - 46 * k}" y="${-6 * k}" width="${24 * k}" height="${2.5 * k}" fill="#fff" opacity=".5"/><circle cx="${p - 3 * k}" cy="${2 * k}" r="${2.4 * k}" fill="#fff"/></g></svg>`;
  }
  function gerakLengan() {
    const { px, py, qx, qy, sudut, lepas } = armP, th = sudut + lepas * (1 - S.ayun) * (U.tegak ? 1 : 1), z = Math.pow(1 / U.s0, S.z), ax = mix(qx, D.xc, S.z), ay = mix(qy, D.y0, S.z), o = 1 - smooth(.08, .42, S.z);
    L.style.opacity = body.dataset.layar === 'muat' ? 0 : o; if (!o) return;
    L.style.transform = `translate(${ax}px, ${ay}px) scale(${z}) translate(${px - qx}px, ${py - qy}px)`;
    const [bay, tubuh] = L.querySelectorAll('g'), t = mix(13, 2.5, S.turun);
    tubuh.setAttribute('transform', `translate(0 ${-3 * (1 - S.turun)}) rotate(${th})`); bay.setAttribute('transform', `translate(${t * .7} ${t}) rotate(${th})`);
  }

  /* ---------- keadaan dan gambar ---------- */
  // z: kamera mendekat, f: alur diluruskan, balik: putaran ganti piringan, hadir: piringan masuk ruangan
  const S = { rho: 0, vel: 0, z: 0, f: 0, balik: 0, miring: 0, ayun: 0, turun: 0, denyut: 0, hadir: 0, tampak: 1 };
  const cahaya = { x: innerWidth * .62, y: innerHeight * .1, tx: innerWidth * .62, ty: innerHeight * .1 };
  let Kt = K, sibuk = false, seret = null, diam = false;
  function warnai(c) {
    [['ruang', c.ruang], ['tinta', c.tinta], ['kertas', c.kertas], ['tulis', c.tulis]].forEach(([n, v]) => root.style.setProperty('--' + n, css(v)));
    root.style.colorScheme = gelap() ? 'dark' : 'light';
  }
  function gambar() {
    gerakLengan();
    if (!G) return;
    const zE = S.z, s = Math.pow(U.s0, 1 - zE), R = Math.min(4e5, U.Rf / Math.max(1e-9, 1 - S.f)), phi = U.phi * (1 - zE);
    const hx = U.cx + Math.sin(U.phi) * U.r, hy = U.cy - Math.cos(U.phi) * U.r;
    const kertas = smooth(.05, .9, S.f), ds = 1 + (1 - S.hadir) * .06;
    [G.latar, G.huruf].forEach(({ p, u }) => {
      gl.useProgram(p); const f = (n, v) => u[n] && gl.uniform1f(u[n], v), v2 = (n, a, b) => u[n] && gl.uniform2f(u[n], a, b), v3 = (n, c) => u[n] && gl.uniform3fv(u[n], c);
      v2('uRes', U.w, U.h); v2('uC', U.cx, U.cy); v2('uA', mix(hx, D.xc, zE) + (hx - U.cx) * (ds - 1), mix(hy, D.y0, zE) + (hy - U.cy) * (ds - 1)); v2('uCahaya', cahaya.x, cahaya.y);
      f('uS', s * ds); f('uR', R); f('uPhi', phi); f('uRho', S.rho); f('uMiring', S.balik + S.miring * (1 - zE)); f('uJauh', U.r * 4.2); f('uKertas', kertas); f('uLurus', S.f); f('uDenyut', S.denyut); f('uDalam', U.dalam); f('uHadir', S.hadir); f('uTampak', S.tampak); f('uDpr', U.dpr); f('uGelap', gelap() ? 1 : 0);
      v3('uRuang', K.ruang); v3('uVinil', K.vinil); v3('uHuruf', K.huruf); v3('uKer', K.kertas); v3('uTulis', K.tulis);
      if (u.uAtlas) gl.uniform1i(u.uAtlas, 0); if (u.uLabel) gl.uniform1i(u.uLabel, 1); if (u.uTenaga) gl.uniform1i(u.uTenaga, 2);
      if (p === G.latar.p) { gl.disable(gl.BLEND); gl.bindVertexArray(G.kosong); gl.drawArrays(gl.TRIANGLES, 0, 3); }
      else { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.bindVertexArray(G.vao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, D.n); }
    });
  }

  // satu pengatur gerak: anim(ms, fungsi(0..1))
  const jalan = new Set();
  const anim = (ms, fn, tunda = 0) => new Promise(ok => { jalan.add({ t0: performance.now() + tunda, ms, fn, ok }); bangun(); });
  let lalu = 0, hidup = 0, penghitung = 0;
  function bangun() { if (!hidup) { lalu = performance.now(); hidup = requestAnimationFrame(bingkai); } }
  function bingkai(now) {
    const dt = Math.min(.05, (now - lalu) / 1000); lalu = now; hidup = 0;
    jalan.forEach(a => { const t = clamp((now - a.t0) / a.ms); if (now >= a.t0) a.fn(t); if (t >= 1) { jalan.delete(a); a.ok(); } });
    const rumah = body.dataset.layar === 'beranda';
    if (rumah && !sibuk) {
      const target = tenang.matches ? 0 : .09;
      if (!seret) { S.vel += (target - S.vel) * Math.min(1, dt * 1.6); putar(S.vel * dt); }
      penghitung += dt; if (penghitung > 9 && !tenang.matches && !seret) { penghitung = 0; ganti(1); }
    }
    cahaya.x += (cahaya.tx - cahaya.x) * Math.min(1, dt * 4); cahaya.y += (cahaya.ty - cahaya.y) * Math.min(1, dt * 4);
    const tm = rumah && !sibuk && !tenang.matches ? clamp((cahaya.x - U.cx) / U.w, -.6, .6) * .22 : 0; S.miring += (tm - S.miring) * Math.min(1, dt * 4);
    gambar();
    diam = body.dataset.layar === 'baca' && !jalan.size;
    if (!diam && !document.hidden && !(tenang.matches && !jalan.size && !seret && Math.abs(cahaya.tx - cahaya.x) < .5)) hidup = requestAnimationFrame(bingkai);
  }
  document.addEventListener('visibilitychange', bangun);

  /* ---------- kalimat ---------- */
  let ik = 0, sudutKal = 0;
  function tulisKalimat() {
    const t = W.kalimat[ik], el = $('#kalimat'), n = t.length; el.lang = W.lang;
    el.style.setProperty('--besar', (n < 16 ? 7.4 : n < 40 ? 4.9 : n < 75 ? 3.9 : 3.3) + 'vw'); el.style.setProperty('--besarhp', (n < 16 ? 16 : n < 40 ? 9.4 : n < 75 ? 7.2 : 6) + 'vw');
    el.replaceChildren(...t.split(' ').flatMap((k, i) => { const s = document.createElement('span'); s.style.setProperty('--i', i); s.textContent = k; return [s, ' ']; }));
  }
  function ganti(arah) { ik = (ik + arah + W.kalimat.length) % W.kalimat.length; tulisKalimat(); }
  function putar(d) { S.rho += d; if (seret) { sudutKal += d; if (Math.abs(sudutKal) > .55) { ganti(sudutKal > 0 ? 1 : -1); Bunyi.klik(); sudutKal = 0; penghitung = 0; } } }

  /* ---------- memilih cerita: piringannya dibalik di udara ---------- */
  const rak = $('#punggung');
  KARYA.forEach((w, i) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.i = i; b.title = w.judul; b.setAttribute('aria-label', w.judul + ', ' + ketOf(w)); b.append(document.createElement('i')); b.firstChild.style.setProperty('--t', (34 + 50 * clamp(Math.log(w.menit + 1) / Math.log(240))) + '%'); rak.append(b); });
  function tandai() {
    $('#tema').setAttribute('aria-pressed', gelap());
    [...rak.children].forEach((b, i) => { b.firstChild.style.setProperty('--w', css(warna(KARYA[i]).punggung)); if (i === kini) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
    $('#judul').textContent = W.judul; $('#judul').lang = W.lang; $('#ket').textContent = ketOf(W);
    $('#jatuh').textContent = W.baca > 40 ? 'Lanjutkan membaca' : 'Jatuhkan jarum';
    const d = $('#dunia'); d.hidden = !W.interaktif; if (W.interaktif) d.href = 'https://quietmargins.site/' + W.interaktif;
  }
  let antre = null;
  async function pilih(i, arah = 1) {
    i = (i + KARYA.length) % KARYA.length;
    if (sibuk) { if (sibuk === 'balik') antre = [i, arah]; return; }
    if (i === kini) return;
    sibuk = 'balik'; kini = i; W = KARYA[i]; const lama = K, baru = warna(W); simpan.set('cerita', W.slug);
    ik = 0; penghitung = 0; tandai(); tulisKalimat(); warnai(baru); $('#siar').textContent = W.judul + ', ' + ketOf(W);
    pasangNaskah(W); const d = susun(W);
    const campur = t => { const o = {}; Object.keys(baru).forEach(k => { o[k] = baru[k].map((v, j) => mix(lama[k][j], v, t)); }); return o; };
    const ms = tenang.matches ? 1 : 380, m0 = S.rho;
    Bunyi.sampul();
    await anim(ms, t => { S.balik = arah * t * t * Math.PI / 2; const c = campur(t * .5); K = { ...lama, ruang: c.ruang }; });
    unggah(d); S.rho = 0;
    await anim(ms * 1.35, t => { S.balik = -arah * (1 - out(t)) * Math.PI / 2; K = { ...baru, ruang: campur(.5 + t * .5).ruang }; });
    S.balik = 0; K = baru; sibuk = false;
    if (antre) { const [a, b] = antre; antre = null; pilih(a, b); }
  }

  /* ---------- jarum jatuh, jarum diangkat ---------- */
  async function jatuhkan() {
    if (sibuk || body.dataset.layar !== 'beranda') return;
    sibuk = 'jatuh'; seret = null; body.dataset.layar = 'jatuh';
    cahaya.tx = U.cx + Math.sin(U.phi) * U.r * .5; cahaya.ty = U.cy - Math.cos(U.phi) * U.r * 1.1;
    if (tenang.matches || !G) { S.z = S.f = 1; S.ayun = S.turun = 1; bukaBaca(); return; }
    const r0 = S.rho, r1 = Math.ceil((r0 + .5) / TAU) * TAU, jauh = r1 - r0, lama = 1150 + Math.min(700, jauh * 130);
    anim(lama, t => { S.rho = r0 + jauh * (1 - Math.pow(1 - t, 2.2)); });
    await anim(1000, t => { S.ayun = io(t); }, lama - 1050);
    await anim(190, t => { S.turun = t * t; });
    Bunyi.jarum(); S.rho = 0;
    anim(1900, t => { S.denyut = t < 1 ? t + .001 : 0; });
    anim(2100, t => { S.z = io(t); }, 260);
    await anim(1750, t => { S.f = io(t); }, 1290);
    bukaBaca();
  }
  function bukaBaca() {
    body.dataset.layar = 'baca'; baca.inert = false; baca.classList.add('tampil'); baca.focus({ preventScroll: true });
    baca.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220 }); Bunyi.redup(true);
    anim(220, t => { S.tampak = 1 - t; }).then(() => { sibuk = false; });
  }
  async function angkat() {
    if (sibuk || body.dataset.layar !== 'baca') return;
    sibuk = 'angkat'; W.baca = baca.scrollTop; unggah(susun(W)); K = warna(W);
    body.dataset.layar = 'angkat'; baca.inert = true; S.tampak = 1; bangun(); gambar();
    baca.classList.remove('tampil'); Bunyi.redup(false);
    if (tenang.matches || !G) { S.z = S.f = S.ayun = S.turun = 0; } else {
      anim(1250, t => { S.f = 1 - io(t); });
      await anim(1700, t => { S.z = 1 - io(t); }, 260);
      await anim(140, t => { S.turun = 1 - t; });
      anim(900, t => { S.ayun = 1 - io(t); });
    }
    S.vel = 0; tandai(); body.dataset.layar = 'beranda'; sibuk = false; penghitung = 0; cahaya.tx = U.w * .62; cahaya.ty = U.h * .1; bangun(); $('#jatuh').focus({ preventScroll: true });
  }

  /* ---------- suara: dibuat langsung di peramban, mati sejak awal ---------- */
  const Bunyi = (() => {
    let ac, induk, kresek, nyala = false;
    const derau = d => { const b = ac.createBuffer(1, ac.sampleRate * d, ac.sampleRate), x = b.getChannelData(0); return [b, x]; };
    function siap() {
      ac = new (window.AudioContext || window.webkitAudioContext)(); induk = ac.createGain(); induk.connect(ac.destination);
      const [b, x] = derau(5); let p = 0; for (let i = 0; i < x.length; i++) { p = p * .985 + (Math.random() - .5) * .012; x[i] = p + (Math.random() < .00022 ? (Math.random() - .5) * .9 : 0) + (Math.random() < .0018 ? (Math.random() - .5) * .14 : 0); }
      const s = ac.createBufferSource(), f = ac.createBiquadFilter(); s.buffer = b; s.loop = true; f.type = 'lowpass'; f.frequency.value = 5200; kresek = ac.createGain(); kresek.gain.value = .05; s.connect(f).connect(kresek).connect(induk); s.start();
    }
    function hentak(f0, f1, d, v, tipe = 'sine') { if (!nyala) return; const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime; o.type = tipe; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(induk); o.start(); o.stop(t + d); }
    function desir(d, v, fr) { if (!nyala) return; const [b, x] = derau(d); for (let i = 0; i < x.length; i++) x[i] = (Math.random() * 2 - 1) * Math.sin(i / x.length * Math.PI) ** 2; const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; f.type = 'bandpass'; f.frequency.value = fr; f.Q.value = .6; g.gain.value = v; s.connect(f).connect(g).connect(induk); s.start(); }
    return {
      set(on) { nyala = on; if (on && !ac) siap(); if (!ac) return; if (on) ac.resume(); induk.gain.setTargetAtTime(on ? 1 : 0, ac.currentTime, .15); },
      jarum() { hentak(92, 38, .22, .5); desir(.12, .5, 2600); if (nyala) kresek.gain.setTargetAtTime(.32, ac.currentTime, .1); }, klik() { hentak(1500, 700, .025, .05, 'triangle'); }, sampul() { desir(.55, .16, 1500); },
      redup(pelan) { if (ac) kresek.gain.setTargetAtTime(pelan ? .09 : .05, ac.currentTime, .8); }
    };
  })();
  $('#suara').onclick = e => { const on = e.currentTarget.getAttribute('aria-pressed') !== 'true'; e.currentTarget.setAttribute('aria-pressed', on); Bunyi.set(on); };

  /* ---------- masukan ---------- */
  const diPiringan = e => Math.hypot(e.clientX - U.cx, e.clientY - U.cy) < U.r, sudutKe = e => Math.atan2(e.clientY - U.cy, e.clientX - U.cx);
  addEventListener('pointermove', e => {
    if (body.dataset.layar !== 'beranda') return;
    if (e.pointerType === 'mouse' || seret) { cahaya.tx = e.clientX; cahaya.ty = e.clientY; }
    cv.classList.toggle('atas', diPiringan(e));
    if (seret) { const a = sudutKe(e); let d = a - seret.a; d -= Math.round(d / TAU) * TAU; seret.a = a; seret.jauh += Math.abs(d); const now = performance.now(); seret.v = mix(seret.v, d / Math.max(.004, (now - seret.t) / 1000), .35); seret.t = now; putar(d); }
    bangun();
  });
  cv.addEventListener('pointerdown', e => { if (body.dataset.layar !== 'beranda' || sibuk || !diPiringan(e)) return; seret = { a: sudutKe(e), jauh: 0, v: 0, t: performance.now() }; try { cv.setPointerCapture(e.pointerId); } catch { /* lewati */ } cv.classList.add('pegang'); bangun(); });
  const lepas = e => { if (!seret) return; const s = seret; seret = null; cv.classList.remove('pegang'); if (e.type === 'pointerup' && s.jauh < .02) { jatuhkan(); return; } S.vel = clamp(s.v, -7, 7); };
  cv.addEventListener('pointerup', lepas); cv.addEventListener('pointercancel', lepas);
  let kunciRoda = 0;
  $('#beranda').parentElement.addEventListener('wheel', e => { if (body.dataset.layar !== 'beranda') return; const d = Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX; if (Math.abs(d) < 14 || performance.now() < kunciRoda) return; kunciRoda = performance.now() + 750; pilih(kini + Math.sign(d), Math.sign(d)); }, { passive: true });
  // deretan punggung bisa diusap; cerita baru dipasang saat jari diangkat
  let usap = null; const kena = e => { const r = rak.getBoundingClientRect(); return clamp(Math.floor((e.clientX - r.left) / r.width * KARYA.length), 0, KARYA.length - 1); };
  const intip = i => { $('#judul').textContent = KARYA[i].judul; $('#ket').textContent = ketOf(KARYA[i]); };
  rak.addEventListener('pointerdown', e => { usap = kena(e); intip(usap); });
  rak.addEventListener('pointermove', e => { if (usap != null || e.pointerType === 'mouse') { const i = kena(e); if (usap != null) usap = i; intip(i); } });
  addEventListener('pointerup', () => { if (usap == null) return; const i = usap; usap = null; if (i !== kini) pilih(i, i > kini ? 1 : -1); else tandai(); });
  addEventListener('pointercancel', () => { usap = null; tandai(); });
  rak.addEventListener('pointerleave', () => { if (usap == null) tandai(); });
  rak.addEventListener('click', e => { const b = e.target.closest('button'); if (b && e.detail === 0) pilih(+b.dataset.i, +b.dataset.i > kini ? 1 : -1); });
  $('#jatuh').onclick = jatuhkan; $('#angkat').onclick = angkat; $('#sebelum').onclick = () => pilih(kini - 1, -1); $('#sesudah').onclick = () => pilih(kini + 1, 1);
  document.querySelector('nav [aria-current]').onclick = e => e.preventDefault();
  $('#waktu').onchange = e => { const m = +e.target.value; if (!m) return; const i = KARYA.map((w, i) => [Math.abs(Math.log(w.menit / m)), i]).sort((a, b) => a[0] - b[0])[0][1]; pilih(i, i > kini ? 1 : -1); };
  // tombol menyingkir saat pembaca menggulir turun
  let gulir = 0; baca.addEventListener('scroll', () => { const y = baca.scrollTop; if (Math.abs(y - gulir) < 8) return; $('#angkat').classList.toggle('sembunyi', y > gulir && y > 60); gulir = y; }, { passive: true });
  addEventListener('keydown', e => {
    if (e.key === 'Escape') angkat();
    if (body.dataset.layar !== 'beranda' || e.target.closest?.('select')) return;
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { const d = e.key === 'ArrowRight' ? 1 : -1; pilih(kini + d, d); }
  });
  function segarkan() { K = warna(W); warnai(K); tandai(); unggah(susun(W)); bangun(); }
  $('#tema').onclick = () => { root.dataset.theme = gelap() ? 'light' : 'dark'; };
  new MutationObserver(segarkan).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
  gelapMQ.addEventListener('change', segarkan);
  let tr; addEventListener('resize', () => { clearTimeout(tr); tr = setTimeout(() => { if (sibuk) { tr = setTimeout(() => dispatchEvent(new Event('resize')), 400); return; } tata(); segarkan(); }, 120); });

  /* ---------- mulai ---------- */
  warnai(K); tandai(); pasangNaskah(W);
  await Promise.race([Promise.all(GAYA.map(([f]) => document.fonts.load(f, 'Aa“é')).concat(document.fonts.load('500 27px Geist'))), new Promise(r => setTimeout(r, 3500))]).catch(() => {});
  if (gl) {
    try {
      G = { latar: program(V_LATAR, F_LATAR), huruf: program(V_HURUF, F_HURUF), buf: gl.createBuffer(), vao: gl.createVertexArray(), kosong: gl.createVertexArray() };
      buatAtlas(); lukisLabel(W, K); G.label = tekstur(1, kLabel, true); G.tenaga = tekstur(2);
      gl.bindVertexArray(G.vao); gl.bindBuffer(gl.ARRAY_BUFFER, G.buf);
      [[0, 3, 0], [1, 4, 3], [2, 4, 7], [3, 1, 11]].forEach(([l, n, o]) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, F * 4, o * 4); gl.vertexAttribDivisor(l, 1); });
      cv.addEventListener('webglcontextlost', () => location.reload());
    } catch (e) { console.error(e); G = null; }
  }
  if (!G) body.classList.add('tanpa-gl');
  tata(); if (G) unggah(susun(W));
  body.dataset.layar = 'beranda'; tulisKalimat();
  if (tenang.matches) { S.hadir = 1; bangun(); } else { S.rho = -1.4; S.vel = 1.6; anim(1100, t => { S.hadir = out(t); }); }
  window.__piringan = { S, get U() { return U; }, get D() { return D; }, gambar };
})();
