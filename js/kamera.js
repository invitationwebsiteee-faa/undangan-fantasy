/* =====================================================================
   kamera.js — dunia taman 3D + kamera film.
   TIDAK PERLU DIEDIT, kecuali mau mengubah susunan taman atau jalur kamera.

   Cara kerjanya:
   - Semua benda (bukit, lengkung marmer, pohon, bunga, air mancur, gerbang)
     ditaruh di DUNIA 3D dengan koordinat (x, z) dan tinggi.
       x = kiri(-) / kanan(+) dari jalan setapak
       z = maju ke dalam taman (makin minus makin jauh)
     Satuan "u" = 1% tinggi layar (diatur supaya pas di HP & laptop).
   - KAMERA punya posisi & arah: x, tinggi (h), z, menoleh (yaw), mendongak (pitch).
     Yang digerakkan adalah kameranya: crane (naik-turun), dolly (maju-mundur),
     truck (geser kiri-kanan) dan pan (menoleh), seperti syuting film.
   ===================================================================== */

(function () {
  "use strict";

  const F = "asset/taman/";
  const ASET = {
    lengkung:   F + "lengkung.webp",       // lengkung marmer bertanaman rambat
    airMancur:  F + "air-mancur.webp",
    pohon:      [F + "pohon-1.webp", F + "pohon-2.webp", F + "pohon-3.webp"],   // pohon-3 = pohon bunga pink
    bunga:      [F + "bunga-1.webp", F + "bunga-2.webp", F + "bunga-3.webp"],
    bukit:      F + "bukit-rumput.webp",
    bungaBesar: [F + "bunga-besar-1.webp", F + "bunga-besar-2.webp"],
    gerbang:    F + "gerbang.webp",         // daun gerbang kiri (kanan dibalik otomatis)
    tiang:      F + "tiang-gerbang.webp",
    rumput:     F + "rumput-petak.webp",
    pijakan:    F + "jalan-pijakan.webp",
    hutan:      F + "hutan-jauh.webp",
    gerbangBulan:    F + "gerbang-bulan.webp",      // gerbang sebelum Our Moments
    gerbangWisteria: F + "gerbang-wisteria.webp"    // gerbang sebelum Gift & RSVP
  };

  const P = 900;
  const HP = window.matchMedia("(max-width: 760px), (pointer: coarse)").matches;
  const JAUH = HP ? 250 : 430;              // benda lebih jauh dari ini tidak digambar                            // jarak mata ke layar (perspective, px)
  const panggung = document.getElementById("dunia");
  const dunia = document.getElementById("dunia-isi");
  // lantai digambar di "dunia" terpisah supaya tidak memotong-motong benda lain (jauh lebih ringan)
  const duniaLantai = document.getElementById("dunia-lantai");
  let U = 8;                                // 1u dalam px, dihitung ulang saat layar berubah

  /* ---------- POSISI KAMERA (diubah oleh script.js lewat GSAP) ---------- */
  const kamera = { x: 0, h: 7, z: 0, yaw: 0, pitch: 3 };
  const goyang = { x: 0, y: 0 };            // masukan mouse / kemiringan HP (diisi script.js)

  /* ---------- DAFTAR BENDA ---------- */
  const benda = [];

  function tambah(src, x, z, tinggi, opsi) {
    opsi = opsi || {};
    const el = document.createElement("div");
    el.className = "obj" + (opsi.kelas ? " " + opsi.kelas : "");
    const img = document.createElement("img");
    img.src = src;
    img.alt = "";
    img.decoding = "async";
    img.draggable = false;
    if (opsi.cermin) img.style.transform = "scaleX(-1)";
    el.appendChild(img);
    dunia.appendChild(el);
    const b = { el: el, x: x, z: z, t: tinggi, y: opsi.y || 0, rasio: opsi.rasio || 1, terlihat: true };
    benda.push(b);
    return b;
  }

  /* gerbang besi: dua daun yang bisa berputar pada engselnya */
  const gerbang = { buka: 1 };              // 1 = terbuka lebar, 0 = tertutup
  const daunGerbang = [];
  function tambahDaunGerbang(sisi, z) {
    const el = document.createElement("div");
    el.className = "obj daun-gerbang daun-gerbang--" + (sisi < 0 ? "kiri" : "kanan");
    el.innerHTML = '<div style="background-image:url(' + ASET.gerbang + ')"></div>';
    dunia.appendChild(el);
    const d = { el: el, sisi: sisi, z: z, t: 34, lebar: 34 * 680 / 1463 };
    daunGerbang.push(d);
    return d;
  }

  /* =================================================================
     SUSUN TAMAN
     ================================================================= */
  const Z_GERBANG = -95;
  const Z_LENGKUNG = -125;        // lengkung pertama
  const JARAK = 75;               // jarak antar lengkung (= jarak antar kartu)
  let JUMLAH = 9;
  let Z_AIR = Z_LENGKUNG - JARAK * JUMLAH - 20;

  let KHUSUS = {};
  let lantai2D = null;
  const batu2D = [];
  function susun(jumlahLengkung, khusus) {
    JUMLAH = jumlahLengkung || JUMLAH;
    KHUSUS = khusus || {};
    Z_AIR = Z_LENGKUNG - JARAK * JUMLAH - 20;
    // lantai rumput & jalan batu pijakan
    if (HP) {
      // HP: lantai digambar 2D (bidang 3D besar membuat iPhone kehabisan memori)
      duniaLantai.style.display = "none";
      lantai2D = document.createElement("div");
      lantai2D.className = "lantai-2d";
      panggung.insertBefore(lantai2D, dunia);
      // batu pijakan: elips kecil yang ikut bergerak saat kamera berjalan
      for (let i = 0; i < 11; i++) {
        const batu = document.createElement("div");
        batu.className = "batu-2d";
        panggung.insertBefore(batu, dunia);
        batu2D.push(batu);
      }
    } else {
      const lantai = document.createElement("div");
      lantai.className = "lantai";
      lantai.innerHTML = '<div class="lantai-jalan"></div>';
      duniaLantai.appendChild(lantai);
      benda.push({ el: lantai, lantai: true, x: 0, z: 100, t: 0, terlihat: true });
    }

    // hutan berkabut paling jauh
    tambah(ASET.hutan, 0, Z_AIR - 420, 150, { kelas: "obj-jauh", y: -6, rasio: 2400 / 900 }).selalu = true;

    // air mancur di ujung lorong + pohon di belakangnya
    tambah(ASET.pohon[2], -40, Z_AIR - 90, 70, { rasio: 719 / 1057 });
    tambah(ASET.pohon[0], 42, Z_AIR - 110, 74, { rasio: 762 / 1032, cermin: true });
    tambah(ASET.pohon[1], 0, Z_AIR - 160, 78, { rasio: 751 / 1033 });
    tambah(ASET.bunga[0], -26, Z_AIR + 4, 12, { rasio: 720 / 354 });
    tambah(ASET.bunga[1], 26, Z_AIR + 4, 12, { rasio: 720 / 344, cermin: true });
    tambah(ASET.airMancur, 0, Z_AIR, 30, { kelas: "goyang-air", rasio: 1264 / 1284 });

    // lorong lengkung marmer, bunga, & pohon di kiri-kanannya
    for (let k = 0; k < JUMLAH; k++) {
      const z = Z_LENGKUNG - k * JARAK;
      const pink = k % 3 === 1;
      tambah(ASET.pohon[pink ? 2 : k % 2], -38 - (k % 2) * 6, z - 30, 66 + (k % 3) * 6, { kelas: "goyang-pohon", rasio: 0.72, cermin: k % 2 === 0 });
      tambah(ASET.pohon[pink ? 2 : (k + 1) % 2], 38 + (k % 2) * 6, z - 50, 64 + ((k + 1) % 3) * 6, { kelas: "goyang-pohon", rasio: 0.72, cermin: k % 2 === 1 });
      tambah(ASET.bunga[k % 3], -22, z + 6, 11, { kelas: "goyang-bunga", rasio: 2.03 });
      tambah(ASET.bunga[(k + 1) % 3], 22, z + 6, 11, { kelas: "goyang-bunga", rasio: 2.03, cermin: true });
      if (!HP) {
        tambah(ASET.bunga[(k + 2) % 3], -24, z - 30, 10, { kelas: "goyang-bunga", rasio: 2.03, cermin: true });
        tambah(ASET.bunga[k % 3], 24, z - 30, 10, { kelas: "goyang-bunga", rasio: 2.03 });
      }
      if (KHUSUS[k] === "bulan") {
        tambah(ASET.gerbangBulan, 0, z, 50, { rasio: 1260 / 1204 });
      } else if (KHUSUS[k] === "wisteria") {
        tambah(ASET.gerbangWisteria, 0, z, 54, { rasio: 1136 / 1382, cermin: true });
      } else {
        tambah(ASET.lengkung, 0, z, 48, { rasio: 1200 / 1915, cermin: k % 2 === 1 });
      }
    }

    // gerbang besi di pintu masuk taman (terbuka saat datang, menutup saat penutup)
    // taman di sekitar gerbang
    tambah(ASET.pohon[2], -31, Z_GERBANG - 12, 60, { kelas: "goyang-pohon", rasio: 0.68 });
    tambah(ASET.pohon[0], 33, Z_GERBANG - 16, 64, { kelas: "goyang-pohon", rasio: 0.74, cermin: true });
    tambah(ASET.pohon[1], -52, Z_GERBANG - 24, 70, { kelas: "goyang-pohon", rasio: 0.73 });
    tambah(ASET.pohon[2], 54, Z_GERBANG - 28, 62, { kelas: "goyang-pohon", rasio: 0.68, cermin: true });
    tambah(ASET.pohon[0], -76, Z_GERBANG - 20, 72, { kelas: "goyang-pohon", rasio: 0.74, cermin: true });
    tambah(ASET.pohon[2], 78, Z_GERBANG - 18, 66, { kelas: "goyang-pohon", rasio: 0.68 });
    tambah(ASET.pohon[1], -100, Z_GERBANG - 34, 76, { kelas: "goyang-pohon", rasio: 0.73 });
    tambah(ASET.pohon[0], 102, Z_GERBANG - 30, 70, { kelas: "goyang-pohon", rasio: 0.74 });
    tambah(ASET.bunga[1], -45, Z_GERBANG + 2, 12, { kelas: "goyang-bunga", rasio: 2.03 });
    tambah(ASET.bunga[0], 47, Z_GERBANG + 2, 12, { kelas: "goyang-bunga", rasio: 2.03, cermin: true });
    tambah(ASET.bunga[0], -27, Z_GERBANG + 4, 11, { kelas: "goyang-bunga", rasio: 2.03 });
    tambah(ASET.bunga[2], 27, Z_GERBANG + 4, 11, { kelas: "goyang-bunga", rasio: 2.03, cermin: true });
    tambahDaunGerbang(-1, Z_GERBANG);
    tambahDaunGerbang(1, Z_GERBANG);
    tambah(ASET.tiang, -19, Z_GERBANG, 42, { rasio: 280 / 1729 });
    tambah(ASET.tiang, 19, Z_GERBANG, 42, { rasio: 280 / 1729, cermin: true });

    // bukit rumput berbunga di depan (menutupi taman saat kamera masih rendah)
    const bukit = [
      tambah(ASET.bukit, 0, -42, 34, { rasio: 2800 / 732 }),
      tambah(ASET.bukit, -120, -46, 34, { rasio: 2800 / 732, cermin: true }),
      tambah(ASET.bukit, 120, -46, 34, { rasio: 2800 / 732, cermin: true }),
      tambah(ASET.bunga[1], -30, -20, 12, { kelas: "goyang-bunga", rasio: 2.03 }),
      tambah(ASET.bunga[2], 30, -24, 12, { kelas: "goyang-bunga", rasio: 2.03, cermin: true })
    ];

    // rumput tinggi tepat di depan kamera (kamera seperti mengintip dari rerumputan)
    bukit.push(tambah(ASET.bukit, -46, 51, 17, { kelas: "obj-rumput-depan", y: -9, rasio: 2800 / 732, cermin: true }));
    bukit.push(tambah(ASET.bukit, 46, 51, 17, { kelas: "obj-rumput-depan", y: -9, rasio: 2800 / 732, cermin: true }));
    bukit.push(tambah(ASET.bukit, 0, 50, 17, { kelas: "obj-rumput-depan", y: -9, rasio: 2800 / 732 }));

    // bunga besar sangat dekat kamera (blur seperti lensa)
    const b1 = tambah(ASET.bungaBesar[0], -21, 42, 22, { kelas: "obj-dekat goyang-bunga", y: -7 });
    const b2 = tambah(ASET.bungaBesar[1], 23, 48, 20, { kelas: "obj-dekat goyang-bunga", y: -8 });
    b1.xLayar = -0.46; b2.xLayar = 0.47;      // selalu di pojok kiri & kanan bawah layar
    bukit.forEach(function (b) { b.dekat = true; });
    b1.dekat = b2.dekat = true;
    bukit.push(b1, b2);
    // bukit & bunga depan hanya terlihat di awal: memudar saat kamera melewatinya
    bukit.forEach(function (b) { b.hilangDi = -45; });
  }


  /* =================================================================
     UKURAN (dihitung ulang saat layar berubah)
     ================================================================= */
  let LEBAR = 0, TINGGI = 0;
  function ukur() {
    U = Math.min(window.innerHeight / 100, window.innerWidth * 0.019);
    LEBAR = window.innerWidth;
    TINGGI = window.innerHeight;
    benda.forEach(function (b) {
      if (b.lantai) {
        b.el.style.width = (HP ? 180 : 320) * U + "px";
        b.el.style.height = (HP ? 360 : 560) * U + "px";
        b.setengah = HP ? 90 : 160;
        b.el.style.setProperty("--u", U + "px");
        b.zTerakhir = null;
        return;
      }
      if (b.xLayar) b.x = b.xLayar * (LEBAR / U) * (1 - b.z / (P / U));
      b.wpx = b.t * b.rasio * U;
      b.hpx = b.t * U;
      // HP: hutan paling jauh selalu tampak kecil, jadi cukup digambar dengan ukuran kecil
      b.f = (HP && b.selalu) ? 0.3 : 1;
      b.el.style.width = b.wpx * b.f + "px";
      b.el.style.height = b.hpx * b.f + "px";
      b.el.style.zIndex = String(Math.round(6000 + b.z * 2));
    });
    ukurKartu();
    daunGerbang.forEach(function (d) {
      d.wpx = d.lebar * U;
      d.hpx = d.t * U;
      d.el.style.width = d.wpx + "px";
      d.el.style.height = d.hpx + "px";
      d.el.style.zIndex = String(Math.round(6000 + d.z * 2 + 1));
    });
  }


  /* =================================================================
     KARTU ISI UNDANGAN yang melayang di dalam taman
     ================================================================= */
  const kartu = [];
  const aturKartu = { aktif: 1 };          // 1 = tampil, 0 = semua kartu disembunyikan (penutup)
  function pasangKartu(daftar) {
    daftar.forEach(function (k) { kartu.push({ el: k.el, x: k.x, y: k.y, z: k.z, o: -1, kabur: null }); });
    ukurKartu();
  }
  function ukurKartu() {
    kartu.forEach(function (k) {
      k.el.classList.remove("sembunyi");
      k.el.style.transform = "translate(-9999px,0)";
      k.w = k.el.offsetWidth;
      k.h = k.el.offsetHeight;
      k.el.classList.add("sembunyi");
      k.o = 0;
      k.el.style.opacity = "0";
    });
  }

  /* =================================================================
     PROYEKSI: titik dunia (x, tinggi y, z) → posisi di layar + skala.
     Rumusnya sama persis dengan cara browser menggambar 3D, jadi lantai
     (yang memakai 3D asli) dan benda-benda selalu cocok.
     ================================================================= */
  const cam = { x: 0, h: 0, z: 0, cy: 1, sy: 0, cp: 1, sp: 0 };
  function proyeksi(x, y, z, hasil) {
    const rx = (x - cam.x) * U, rz = (z - cam.z) * U;
    const x1 = rx * cam.cy + rz * cam.sy;
    const z1 = -rx * cam.sy + rz * cam.cy;
    const y0 = (cam.h - y) * U;
    const y2 = y0 * cam.cp - z1 * cam.sp;
    const z2 = y0 * cam.sp + z1 * cam.cp;
    const s = P / (P - z2);
    hasil.s = s;
    hasil.d = P - z2;                       // jarak ke mata (px)
    hasil.x = LEBAR * 0.5 + x1 * s;
    hasil.y = TINGGI * 0.45 + y2 * s;
    return hasil;
  }


  /* =================================================================
     SETIAP FRAME: gerakkan kamera
     ================================================================= */
  let waktu = 0;
  let kunciTerakhir = "";
  const titik = {};
  function gambarFrame(dt) {
    waktu += dt;
    // goyangan tangan halus seperti kamera dipegang (handheld) — di HP dimatikan
    // supaya saat tidak di-scroll tidak ada yang perlu digambar ulang (lebih lancar)
    const gx = HP ? 0 : Math.sin(waktu * 0.6) * 0.35 + Math.sin(waktu * 1.3) * 0.12;
    const gy = HP ? 0 : Math.cos(waktu * 0.5) * 0.25;
    const yaw = kamera.yaw + goyang.x * 4 + (HP ? 0 : Math.sin(waktu * 0.4) * 0.4);
    const pitch = kamera.pitch - goyang.y * 2.5;

    // HP: kalau kamera, gerbang, dan kartu tidak berubah sejak frame lalu, lewati
    if (HP) {
      const kunci = kamera.x + "|" + kamera.h + "|" + kamera.z + "|" + yaw.toFixed(3) + "|" + pitch.toFixed(3) + "|" +
        gerbang.buka + "|" + aturKartu.aktif + "|" + LEBAR + "|" + TINGGI;
      if (kunci === kunciTerakhir) return;
      kunciTerakhir = kunci;
    }

    cam.x = kamera.x + gx;
    cam.h = kamera.h + gy;
    cam.z = kamera.z;
    cam.cy = Math.cos(yaw * Math.PI / 180);
    cam.sy = Math.sin(yaw * Math.PI / 180);
    cam.cp = Math.cos(pitch * Math.PI / 180);
    cam.sp = Math.sin(pitch * Math.PI / 180);

    const mata = P / U;
    if (lantai2D) {
      // cakrawala & jalan setapak diproyeksikan sendiri (2D, ringan)
      const jauh = proyeksi(cam.x, 0, cam.z - 3000, {});
      lantai2D.style.top = Math.min(TINGGI, Math.max(0, jauh.y)).toFixed(1) + "px";
      const JARAK_BATU = 9, awal = Math.floor((cam.z + mata) / JARAK_BATU) * JARAK_BATU;
      const p1 = {}, p2 = {}, p3 = {};
      batu2D.forEach(function (el, i) {
        const zb = awal - i * JARAK_BATU;
        const jarakB = mata - (zb - cam.z);
        if (jarakB < 6) { el.style.visibility = "hidden"; return; }
        proyeksi(-6, 0, zb, p1); proyeksi(6, 0, zb, p2); proyeksi(0, 0, zb - 4.5, p3);
        const lebar = p2.x - p1.x, tinggi = Math.max(1, (p1.y - p3.y) * 2);
        if (p3.y > TINGGI || lebar < 2) { el.style.visibility = "hidden"; return; }
        el.style.visibility = "";
        el.style.opacity = Math.min(1, (jarakB - 6) / 10).toFixed(2);
        el.style.transform = "translate(" + p1.x.toFixed(1) + "px," + (p1.y - tinggi / 2).toFixed(1) + "px) scale(" +
          (lebar / 100).toFixed(4) + "," + (tinggi / 40).toFixed(4) + ")";
      });
    } else
    // lantai: satu-satunya bidang 3D asli
    duniaLantai.style.transform = "rotateX(" + pitch.toFixed(3) + "deg) rotateY(" + yaw.toFixed(3) + "deg) translate3d(" +
      (-cam.x * U).toFixed(1) + "px," + (cam.h * U).toFixed(1) + "px," + (-cam.z * U).toFixed(1) + "px)";

    benda.forEach(function (b) {
      if (b.lantai) {
        const zl = 100 + Math.ceil(cam.z / 40) * 40;
        if (zl !== b.zTerakhir) {
          b.zTerakhir = zl;
          b.el.style.transform = "translate3d(" + (-b.setengah * U) + "px,0px," + (zl * U) + "px) rotateX(-90deg)";
        }
        return;
      }
      const jarak = mata - (b.z - cam.z);    // jarak benda di depan mata (u)
      // terlalu dekat → disembunyikan lebih awal supaya HP tidak menggambar gambar raksasa
      let o = b.dekat ? Math.min(1, Math.max(0, (jarak - 8) / 26)) : Math.min(1, Math.max(0, (jarak - 34) / 30));
      if (b.hilangDi !== undefined) o = Math.min(o, Math.max(0, (cam.z - b.hilangDi) / 30));
      if (!b.selalu) {
        if (jarak > JAUH) o = 0;
        else if (jarak > JAUH - 50) o = Math.min(o, (JAUH - jarak) / 50);
      }
      if (o !== b.o) {
        b.o = o;
        b.el.style.opacity = o.toFixed(3);
        b.el.style.visibility = o <= 0 ? "hidden" : "";
      }
      if (o <= 0) return;
      proyeksi(b.x, b.y, b.z, titik);
      if (titik.d < 20) { b.el.style.visibility = "hidden"; b.o = -1; return; }
      const s = titik.s;
      if (HP) {
        // HP: benda di luar layar atau sudah terlalu besar tidak digambar (hemat memori)
        const kiri = titik.x - b.wpx * s / 2, atas = titik.y - b.hpx * s;
        const luar = kiri > LEBAR || kiri + b.wpx * s < 0 || atas > TINGGI || titik.y < 0 || s > 3.2;
        if (luar) { b.el.style.visibility = "hidden"; b.o = -1; return; }
        if (b.o === -1) { b.el.style.visibility = ""; }
      }
      b.el.style.transform = "translate(" + (titik.x - b.wpx * s / 2).toFixed(1) + "px," + (titik.y - b.hpx * s).toFixed(1) + "px) scale(" + (s / (b.f || 1)).toFixed(4) + ")";
    });

    // kartu: muncul saat kamera mendekat, kamera berhenti di depannya, lalu memudar saat terlewati
    kartu.forEach(function (k) {
      const jarak = mata - (k.z - cam.z);
      let o = 0, s = 0;
      if (jarak < 330 && jarak > 20) {
        proyeksi(k.x, k.y, k.z, titik);
        s = titik.s;
        o = Math.min(1, Math.max(0, (s - 0.55) / 0.25));
        o = Math.min(o, Math.max(0, (1.6 - s) / 0.35)) * aturKartu.aktif;
      }
      if (o <= 0.001) {
        if (k.o !== 0) { k.o = 0; k.el.classList.add("sembunyi"); k.el.style.opacity = "0"; }
        return;
      }
      if (k.o === 0) k.el.classList.remove("sembunyi");
      if (Math.abs(o - k.o) > 0.004) { k.o = o; k.el.style.opacity = o.toFixed(3); }
      const kabur = s < 0.72 || s > 1.32;
      if (kabur !== k.kabur) { k.kabur = kabur; k.el.classList.toggle("kabur", kabur); }
      k.el.style.transform = "translate(" + (titik.x - k.w * s / 2).toFixed(1) + "px," + (titik.y - k.h * s / 2).toFixed(1) + "px) scale(" + s.toFixed(4) + ")";
    });

    // daun gerbang berputar pada engselnya
    const sudut = 98 * gerbang.buka;
    daunGerbang.forEach(function (d) {
      const jarak = mata - (d.z - cam.z);
      const o = Math.min(1, Math.max(0, (jarak - 8) / 26));
      d.el.style.opacity = o.toFixed(3);
      if (o <= 0) return;
      proyeksi(d.sisi < 0 ? -d.lebar : d.lebar, 0, d.z, titik);
      const s = titik.s;
      d.el.style.transform = "translate(" + (titik.x - (d.sisi < 0 ? 0 : d.wpx)).toFixed(1) + "px," + (titik.y - d.hpx).toFixed(1) + "px) scale(" + s.toFixed(4) +
        ") perspective(" + (P / s).toFixed(0) + "px) rotateY(" + (d.sisi < 0 ? sudut : -sudut).toFixed(2) + "deg)";
    });
  }

  window.addEventListener("resize", ukur);

  window.KAMERA = {
    kamera: kamera,
    goyang: goyang,
    gerbang: gerbang,
    gambarFrame: gambarFrame,
    pasangKartu: pasangKartu,
    aturKartu: aturKartu,
    lebarLayarU: function () { return LEBAR / U; },
    Z: { gerbang: Z_GERBANG, lengkung: Z_LENGKUNG, jarak: JARAK, air: Z_AIR },
    ukurUlang: function () { ukurKartu(); },
    mulai: function (jumlahLengkung, khusus) {
      susun(jumlahLengkung, khusus);
      ukur();
      window.KAMERA.Z.air = Z_AIR;
    }
  };
})();
