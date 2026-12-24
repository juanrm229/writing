/* Isi layar. Angka dan waktu diambil dari riwayat repo (2 November sampai 24 Desember 2026, WITA)
   dan dari README. Bukan contoh karangan. Tiap rakitan punya susunan kain dan isinya sendiri. */
const SITUS = 'https://quietmargins.site/';

const KARYA = [
  { id: 'salasimpul', nama: 'Salasimpul', url: 'dunia/salasimpul/',
    teks: 'Catatan delapan belas orang di satu kota. Mereka saling menyimpul tanpa disengaja.',
    angka: [['187', 'catatan'], ['18', 'penulis'], ['43', 'tahun']] },
  { id: 'usia-pulang', nama: 'Usia Pulang', url: 'antologi/usia-pulang/',
    teks: 'Laras kembali dua puluh sembilan tahun sesudah kematiannya. Ia harus memutuskan apakah akan menetap.',
    angka: [['168', 'jam'], ['64', 'simpul'], ['8', 'akhir']] },
  { id: 'semua', nama: 'Semua yang Pernah', url: 'antologi/semua-yang-pernah/',
    teks: 'Orang terakhir yang memanggilku dengan nama asliku sudah mati sebelum manusia belajar membuat roda.',
    angka: [['32', 'bagian'], ['1', 'ponsel yang ikut membaca']] },
  { id: 'dasar', nama: 'Di Dasar Rumah', url: 'antologi/di-dasar-rumah/',
    teks: 'Dongeng sebelum tidur. Kamu anaknya. Ibu yang bercerita sudah mulai lupa.',
    angka: [['8', 'malam'], ['5', 'kali dibangun']] },
  { id: 'qm', nama: 'Quiet Margins', url: '',
    teks: 'Tempat semua tulisan ini tinggal. Setiap tulisan adalah piringan hitam, dan sebagian punya sisi lain.',
    angka: [['20', 'tulisan'], ['3', 'antologi'], ['2', 'bahasa']] },
];

const HARI = ['2 Nov', '3 Nov', '6 Nov', '7 Nov', '11 Nov', '13 Nov', '24 Des'];
const HARI_KE = [0, 1, 4, 5, 9, 11, 52];          // hari sejak 2 November
const PER_KARYA = [
  ['Semua yang Pernah',          [0, 0, 17, 0, 0, 0, 0]],
  ['Di Dasar Rumah',             [0, 2, 9, 0, 0, 0, 0]],
  ['Quiet Margins',              [1, 1, 0, 1, 1, 4, 3]],
  ['Salasimpul',                 [0, 8, 0, 0, 0, 0, 0]],
  ['Yang Tidak Pernah Dibacakan',[0, 3, 2, 0, 0, 1, 0]],
  ['Sebelum Makna Menemukan Kita',[0, 0, 2, 0, 0, 0, 0]],
  ['Usia Pulang',                [1, 0, 0, 0, 0, 0, 0]],
];
const JUMLAH = HARI.map((_, i) => PER_KARYA.reduce((a, k) => a + k[1][i], 0));

const UMUR = [                                     // menit antara tercatat dan digantikan
  ['Segelas air yang pelan-pelan tidak lagi dingin', 14, '14 menit'],
  ['Piringan yang alurnya terurai menjadi tulisan', 18, '18 menit'],
  ['Halaman yang kehilangan kata', 51, '51 menit'],
  ['Buku yang membaca pembacanya', 117, '1 jam 57 menit'],
  ['Sembilan foto pertama Elias', 273, '4 jam 33 menit'],
  ['Rumah bergambar yang dituruni lantai demi lantai', 3582, '2 hari 11 jam'],
];

const jahit = n => `<i class="jahit" style="--n:${n}"></i>`;
const buka = (url, teks) => `<a href="${SITUS + url}">${teks}</a>`;

/* kain: [warna, kiri, atas, kanan, bawah] dalam persen layar; 'j' = garis pemisah --j dari CSS */
const LAYAR = {
  karya: () => `
    <div class="kain biru penuh"></div>
    <section class="isi biru karya">
      <h2 class="sr">Karya</h2>
      <div class="gulir daftar">${KARYA.map((k, i) => `
        <button type="button" class="nama" id="k-${k.id}" aria-expanded="${i === 0}" aria-controls="r-${k.id}">${k.nama}</button>
        <article id="r-${k.id}" ${i ? 'hidden' : ''}>
          <p>${k.teks}</p>
          <dl>${k.angka.map(([a, b]) => `<div><dt>${b}</dt><dd>${a}</dd></div>`).join('')}</dl>
          ${buka(k.url, 'Buka ' + k.nama)}
        </article>`).join('')}
      </div>
    </section>`,

  waktu: () => {
    const maks = Math.max(...JUMLAH);
    return `
    <div class="kain oranye penuh"></div>
    <section class="isi oranye waktu">
      <h2>56 perubahan dalam tujuh hari</h2>
      <p>Satu jahitan adalah satu perubahan yang tercatat sejak 2 November. Sesudah tanggal 13 tidak ada apa-apa selama empat puluh hari.</p>
      <div class="garis" style="--maks:${maks}" role="img" aria-label="${HARI.map((h, i) => h + ': ' + JUMLAH[i]).join(', ')}">
        ${HARI.map((h, i) => `<div class="hari" style="--x:${HARI_KE[i] / 52}">${'<i></i>'.repeat(JUMLAH[i])}</div>`).join('')}
        <span class="tgl" style="--x:0">2 Nov</span>
        <span class="tgl puncak" style="--x:${4 / 52}">6 Nov, 30 perubahan</span>
        <span class="tgl" style="--x:${11 / 52}">13 Nov</span>
        <span class="tgl ujung" style="--x:1">24 Des</span>
      </div>
    </section>`;
  },

  buangan: () => `
    <div class="kain kuning penuh"></div>
    <section class="isi kuning buangan">
      <h2>Semua ini pernah jadi</h2>
      <ul class="gulir">
        <li>Rumah bergambar yang dituruni lantai demi lantai <small>Di Dasar Rumah</small></li>
        <li>Segelas air yang pelan-pelan tidak lagi dingin <small>Sebelum Makna Menemukan Kita</small></li>
        <li>Buku yang membaca pembacanya <small>Di Dasar Rumah</small></li>
        <li>Kanvas dengan catatan tempel <small>Quiet Margins</small></li>
        <li>Halaman yang kehilangan kata <small>Di Dasar Rumah</small></li>
        <li>Piringan yang alurnya terurai menjadi tulisan <small>Quiet Margins</small></li>
        <li>Foto amplop lama, batu, koin, dan pelabuhan malam <small>Semua yang Pernah</small></li>
      </ul>
    </section>`,

  'karya-waktu': () => `
    <div class="kain oranye atas"></div><div class="kain biru bawah"></div>
    <section class="isi oranye kepala">
      <h2>Ponsel Elias Venn dibangun dalam satu hari</h2>
      <p>Jumat, 6 November, pukul 15.46 sampai 23.32. Tujuh belas perubahan.</p>
    </section>
    <section class="isi biru tabel">
      <div class="scroll gulir"><table>
        <thead><tr><th scope="col"><span class="sr">Karya</span></th>${HARI.map(h => `<th scope="col">${h}</th>`).join('')}</tr></thead>
        <tbody>${PER_KARYA.map(([n, v]) => `<tr><th scope="row">${n}</th>${v.map(x => `<td>${x ? jahit(x) + `<span class="sr">${x}</span>` : ''}</td>`).join('')}</tr>`).join('')}</tbody>
      </table></div>
    </section>`,

  'karya-buangan': () => `
    <div class="kain biru kiri"></div><div class="kain kuning kanan"></div>
    <section class="isi pasang">
      <div class="gulir">
        <div class="baris judul"><h2>Yang tinggal</h2><h2>Yang dibuang</h2></div>
        ${[
          ['Di Dasar Rumah', 'Dongeng sebelum tidur, delapan malam', 'Rumah bergambar. Buku yang membaca pembacanya. Halaman yang kehilangan kata.'],
          ['Sebelum Makna Menemukan Kita', 'Aplikasi tanpa nama di ponsel yang sama', 'Peta sembilan belas titik. Garis emas. Segelas air.'],
          ['Semua yang Pernah', 'Foto yang dibuat khusus untuk Elias', 'Sembilan foto pertama.'],
          ['Quiet Margins', 'Satu alat dengan papan titik', 'Kanvas, daftar berkas, catatan tempel. Piringan yang terurai.'],
          ['Salasimpul', 'Seratus delapan puluh tujuh catatan', 'Belum ada yang tercatat dibuang.'],
        ].map(([a, b, c]) => `<div class="baris"><div><h3>${a}</h3><p>${b}</p></div><p>${c}</p></div>`).join('')}
      </div>
    </section>`,

  'waktu-buangan': () => `
    <div class="kain oranye atas"></div><div class="kain kuning bawah"></div>
    <section class="isi oranye kepala">
      <h2>Segelas air itu bertahan empat belas menit</h2>
      <p>Panjang jahitan adalah umur, dari tercatat sampai digantikan yang lain.</p>
    </section>
    <section class="isi kuning umur">
      <ol class="gulir">${UMUR.map(([n, m, t]) => `<li><span>${n}</span><b>${t}</b><i style="--w:${(m / 3582 * 100).toFixed(2)}%"></i></li>`).join('')}</ol>
    </section>`,

  'karya-waktu-buangan': () => `
    <div class="kain oranye atas"></div><div class="kain biru u-kiri"></div><div class="kain kuning u-kanan"></div>
    <section class="isi oranye kepala">
      <h2>Di Dasar Rumah dibangun lima kali</h2>
      <p>Empat hari, satu cerita.</p>
    </section>
    <section class="isi utuh"><div class="gulir">
      <ol class="biru">${[
        ['3 Nov, 22.15', 'Rumah bergambar, dituruni lantai demi lantai', '2 hari 11 jam'],
        ['6 Nov, 09.57', 'Kamar gelap. Hanya huruf dan nyala', '1 jam 50 menit'],
        ['6 Nov, 11.47', 'Buku yang membaca pembacanya', '1 jam 57 menit'],
        ['6 Nov, 13.44', 'Halaman yang kehilangan kata', '51 menit'],
        ['6 Nov, 14.36', 'Dongeng sebelum tidur, delapan malam', 'masih berdiri'],
      ].map(([a, b, c]) => `<li><time>${a}</time><strong>${b}</strong><span>${c}</span></li>`).join('')}</ol>
      <div class="kuning orang">
        <h3>Juan</h3>
        <p>Aku membaca dengan pelan, sesekali bersepeda jauh, dan cenderung memikirkan sebuah percakapan lama setelah semua orang pulang.</p>
        ${buka('antologi/di-dasar-rumah/', 'Baca ceritanya')}
        ${buka('', 'Quiet Margins')}
        <a href="https://www.instagram.com/juanrm29/">Instagram</a>
      </div>
    </div></section>`,
};
