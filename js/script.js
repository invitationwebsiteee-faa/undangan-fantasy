/* =====================================================================
   script.js — logika & animasi undangan Fantasy Garden. TIDAK PERLU DIEDIT.
   Data (nama, tanggal, foto, musik) → js/config.js
   Taman 3D & kamera              → js/kamera.js

   Isi file ini:
     1. Isi halaman dari config
     2. Nama tamu dari link
     3. Masukan gerak (mouse / kemiringan HP) + efek 3D kecil di foto
     4. Suasana: kupu-kupu kaca, bokeh, kelopak
     5. JALUR KAMERA (crane, dolly, truck, pan) mengikuti scroll
     6. Buka undangan
     7. Animasi muncul (fade + blur) saat scroll
     8. Hitung mundur & simpan ke kalender
     9. Galeri lightbox, kado digital, musik
    10. Ucapan & kehadiran
   ===================================================================== */

(function () {
  "use strict";

  const C = UNDANGAN;
  const K = window.KAMERA;
  const HP = window.matchMedia("(max-width: 760px), (pointer: coarse)").matches;
  if (HP) document.documentElement.classList.add("hp");

  /* Selalu mulai dari cover saat di-refresh / dibuka ulang */
  if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  window.scrollTo(0, 0);
  window.addEventListener("pageshow", function (e) { if (e.persisted) window.location.reload(); });
  window.addEventListener("beforeunload", function () { window.scrollTo(0, 0); });

  const HARI  = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
  const BULAN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli",
                 "Agustus", "September", "Oktober", "November", "Desember"];

  const el = (id) => document.getElementById(id);
  const kurangiGerak = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function buat(tag, kelas, teks) {
    const e = document.createElement(tag);
    if (kelas) e.className = kelas;
    if (teks !== undefined) e.textContent = teks;
    return e;
  }
  function pecahTanggal(iso) { return new Date(iso + "T00:00:00Z"); }
  function tanggalPanjang(iso) {
    const d = pecahTanggal(iso);
    return HARI[d.getUTCDay()] + ", " + d.getUTCDate() + " " + BULAN[d.getUTCMonth()] + " " + d.getUTCFullYear();
  }
  function tanggalTitik(iso) {
    const d = pecahTanggal(iso);
    return String(d.getUTCDate()).padStart(2, "0") + " . " + String(d.getUTCMonth() + 1).padStart(2, "0") + " . " + d.getUTCFullYear();
  }


  /* =================================================================
     1. ISI HALAMAN DARI CONFIG
     ================================================================= */
  /* Setiap bagian isi undangan menjadi kartu kecil di dalam taman.
     sisi: "tengah", "kanan", atau "kiri" — kamera akan menghampirinya satu per satu. */
  const daftarKartu = [];
  const bagian = {};            // nomor kartu pertama tiap bagian (untuk gerbang khusus)
  function kartu(sisi, kelas) {
    const k = buat("article", "kartu" + (kelas ? " " + kelas : ""));
    k.dataset.sisi = sisi;
    el("kartu-dunia").appendChild(k);
    daftarKartu.push(k);
    return k;
  }
  function judul(k, kecil, besar) {
    if (kecil) k.appendChild(buat("p", "eyebrow", kecil));
    if (besar) {
      const h = buat("h2", "section-title");
      const p = besar.split("|");
      h.appendChild(document.createTextNode(p[0]));
      if (p[1]) h.appendChild(buat("em", "", p[1]));
      k.appendChild(h);
    }
  }

  function isiHalaman() {
    document.title = C.judulHalaman;
    const m1 = C.mempelai[0], m2 = C.mempelai[1];

    el("cover-nama-1").textContent = m1.namaPanggilan;
    el("cover-nama-2").textContent = m2.namaPanggilan;
    el("cover-tanggal").textContent = tanggalTitik(C.tanggal);

    // 1. foto berdua — TENGAH
    let k = kartu("tengah", "kartu--hero kartu--dua");
    k.insertAdjacentHTML("beforeend",
      '<div class="hero-bingkai" data-tilt="hero" data-rot="8"><div class="hero-foto" data-depth="-30"><img alt="" src="' + C.foto.cover + '"></div><div class="hero-garis" data-depth="40"></div></div>');
    let teks = buat("div", "kartu-teks");
    teks.appendChild(buat("p", "eyebrow", "We are getting married"));
    teks.appendChild(buat("p", "nama-kartu", m1.namaPanggilan + " & " + m2.namaPanggilan));
    teks.appendChild(buat("p", "hero-date", tanggalPanjang(C.tanggal)));
    k.appendChild(teks);

    // 2. ayat — KANAN
    k = kartu("kanan", "kartu--ayat");
    const arab = buat("p", "quote-arabic", C.ayat.arab);
    arab.lang = "ar"; arab.dir = "rtl";
    k.appendChild(arab);
    k.appendChild(buat("p", "quote-text", C.ayat.terjemah));
    k.appendChild(buat("p", "quote-source", C.ayat.sumber));

    // 3. mempelai — KIRI lalu KANAN
    C.mempelai.forEach(function (m, i) {
      const kk = kartu(i % 2 === 0 ? "kiri" : "kanan", "kartu--mempelai kartu--dua");
      if (m.foto) {
        kk.insertAdjacentHTML("beforeend",
          '<div class="person-frame"><div class="person-tilt" data-tilt="mempelai" data-rot="8"><div class="person-photo" data-depth="-30"><img alt="" src="' + m.foto + '"></div><div class="person-outline" data-depth="50"></div></div></div>');
        kk.querySelector("img").alt = m.namaLengkap;
      }
      const t = buat("div", "kartu-teks");
      t.appendChild(buat("p", "eyebrow", i === 0 ? "The Bride" : "The Groom"));
      t.appendChild(buat("h3", "person-name", m.namaLengkap));
      const info = buat("p", "person-info");
      info.appendChild(document.createTextNode(m.keterangan));
      info.appendChild(document.createElement("br"));
      info.appendChild(document.createTextNode(m.orangTua));
      t.appendChild(info);
      if (m.instagram) {
        const ig = buat("a", "person-ig", "@" + m.instagram);
        ig.href = "https://instagram.com/" + encodeURIComponent(m.instagram);
        ig.target = "_blank";
        ig.rel = "noopener";
        t.appendChild(ig);
      }
      kk.appendChild(t);
    });

    // 4. save the date — TENGAH
    k = kartu("tengah", "kartu--std");
    k.appendChild(buat("p", "eyebrow", "Save the Date"));
    k.appendChild(buat("p", "std-besar", tanggalTitik(C.tanggal)));
    k.appendChild(buat("p", "std-long", tanggalPanjang(C.tanggal)));
    k.insertAdjacentHTML("beforeend",
      '<div class="countdown"><div><span data-cd="hari">0</span><small>Hari</small></div><div><span data-cd="jam">0</span><small>Jam</small></div>' +
      '<div><span data-cd="menit">0</span><small>Menit</small></div><div><span data-cd="detik">0</span><small>Detik</small></div></div>' +
      '<a class="btn btn-ghost" id="btn-kalender" target="_blank" rel="noopener">Simpan ke Kalender</a>');

    // 5. acara — KANAN, KIRI, ...
    C.acara.forEach(function (a, i) {
      const kk = kartu(i % 2 === 0 ? "kanan" : "kiri", "kartu--acara");
      kk.appendChild(buat("p", "eyebrow", "Waktu & Tempat"));
      kk.appendChild(buat("h3", "event-title", a.judul));
      kk.appendChild(buat("p", "event-date", tanggalPanjang(a.tanggal || C.tanggal)));
      kk.appendChild(buat("p", "event-time", a.jam));
      kk.appendChild(buat("div", "event-divider"));
      kk.appendChild(buat("p", "event-place", a.tempat));
      if (a.alamat) kk.appendChild(buat("p", "event-address", a.alamat));
      if (a.peta) {
        const t = buat("a", "btn btn-ghost", "Lihat Lokasi");
        t.href = a.peta;
        t.target = "_blank";
        t.rel = "noopener";
        kk.appendChild(t);
      }
    });

    // 6. galeri — kotak mengikuti ukuran foto klien (tegak / melebar / persegi)
    const galeri = C.foto.galeri || [];
    bagian.galeri = daftarKartu.length;
    galeri.forEach(function (src, i) {
      const sisi = i === galeri.length - 1 && galeri.length > 2 ? "tengah" : (i % 2 === 0 ? "kanan" : "kiri");
      const kk = kartu(sisi, "kartu--foto");
      if (i === 0) kk.appendChild(buat("p", "eyebrow label-foto", "Our Moments"));
      const item = buat("button", "gallery-item");
      item.type = "button";
      item.dataset.src = src;
      item.setAttribute("aria-label", "Lihat foto " + (i + 1));
      const img = buat("img");
      img.alt = "";
      img.addEventListener("load", function () {
        const rasio = img.naturalWidth / img.naturalHeight;
        kk.style.setProperty("--rasio-foto", rasio.toFixed(4));
        kk.classList.toggle("foto-tegak", rasio < 0.95);
        kk.classList.toggle("foto-persegi", rasio >= 0.95 && rasio <= 1.05);
        K.ukurUlang();
      });
      img.src = src;
      item.appendChild(img);
      kk.appendChild(item);
    });

    // 7. GIFT & RSVP jadi satu kotak — TENGAH (rekening kiri, form ucapan kanan)
    bagian.hadiah = daftarKartu.length;
    const rekening = (C.kado && C.kado.rekening) || [];
    k = kartu("tengah", "kartu--hadiah");
    const kolomKado = buat("div", "kolom kolom--kado");
    if (rekening.length) {
      kolomKado.appendChild(buat("p", "eyebrow", "Wedding Gift"));
      rekening.forEach(function (r) {
        const g = buat("div", "gift-card");
        g.appendChild(buat("p", "gift-bank", r.bank));
        g.appendChild(buat("p", "gift-number", r.nomor));
        g.appendChild(buat("p", "gift-name", "a.n. " + r.atasNama));
        const salin = buat("button", "btn btn-ghost", "Salin");
        salin.type = "button";
        salin.addEventListener("click", function () { salinTeks(r.nomor, salin); });
        g.appendChild(salin);
        kolomKado.appendChild(g);
      });
    }
    const kolomRsvp = buat("div", "kolom kolom--rsvp");
    kolomRsvp.appendChild(buat("p", "eyebrow", "RSVP & Ucapan"));
    kolomRsvp.insertAdjacentHTML("beforeend",
      '<div class="rsvp-form"><input type="text" id="rsvp-nama" class="field" placeholder="Nama kamu" maxlength="80">' +
      '<select id="rsvp-hadir" class="field"><option value="" selected disabled>Kehadiran</option><option value="Hadir">Hadir</option><option value="Belum bisa hadir">Belum bisa hadir</option></select>' +
      '<textarea id="rsvp-pesan" class="field" rows="2" maxlength="500" placeholder="Tulis ucapan &amp; doa"></textarea>' +
      '<button class="btn btn-rsvp" type="button">Kirim</button><p class="rsvp-status" id="rsvp-status" role="status"></p></div>');
    if (rekening.length) k.appendChild(kolomKado);
    k.appendChild(kolomRsvp);

    // 8. daftar ucapan — KANAN
    k = kartu("kanan", "kartu--ucapan");
    k.appendChild(buat("p", "eyebrow", "Wishes"));
    k.insertAdjacentHTML("beforeend",
      '<div class="rsvp-list" id="rsvp-list"><p class="rsvp-info">Memuat ucapan...</p></div>' +
      '<p class="rsvp-catatan" id="rsvp-catatan" hidden>Versi demo: ucapan tidak disimpan.</p>');

    el("penutup-teks").textContent = C.penutup;
    el("penutup-nama").textContent = C.mempelai.map(function (m) { return m.namaPanggilan; }).join(" & ");
  }


  /* =================================================================
     2. NAMA TAMU DARI LINK (…/index.html?to=Nama)
     ================================================================= */
  function isiNamaTamu() {
    const dariLink = new URLSearchParams(window.location.search).get("to");
    el("guest-name").textContent = dariLink || C.tamuDefault;
  }

  isiHalaman();
  isiNamaTamu();
  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({ ignoreMobileResize: true });   // bar alamat Safari naik-turun tidak membuat kamera melompat

  /* susun taman sepanjang jumlah kartu, lalu taruh kartu di antara lengkung */
  const JARAK = K.Z.jarak;
  // gerbang khusus: gerbang bulan sebelum Our Moments, gerbang wisteria sebelum Gift & RSVP
  const gerbangKhusus = {};
  if (bagian.galeri !== undefined && (C.foto.galeri || []).length) gerbangKhusus[bagian.galeri] = "bulan";
  if (bagian.hadiah !== undefined) gerbangKhusus[bagian.hadiah] = "wisteria";
  K.mulai(daftarKartu.length + 2, gerbangKhusus);
  const Z_KARTU_1 = K.Z.lengkung - JARAK / 2 - 0;   // di tengah antara lengkung 1 & 2
  function letakKartu() {
    const lebarU = K.lebarLayarU();
    const lebarKartuU = window.innerWidth < 760 ? lebarU * 0.8 : 460 / (window.innerWidth / lebarU);
    const geserSisi = Math.max(4, Math.min(30, (lebarU - lebarKartuU * 0.9) / 2 - 1.5));
    return daftarKartu.map(function (kk, i) {
      const sisi = kk.dataset.sisi;
      return { el: kk, x: sisi === "kanan" ? geserSisi : sisi === "kiri" ? -geserSisi : 0, y: 13.5, z: Z_KARTU_1 - i * JARAK };
    });
  }
  const posisiKartu = letakKartu();
  K.pasangKartu(posisiKartu);
  el("jalur").style.height = (daftarKartu.length * 125 + 40) + "vh";


  /* =================================================================
     3. MASUKAN GERAK + EFEK 3D KECIL PADA FOTO
     ================================================================= */
  const efek = {
    x: 0, y: 0, tx: 0, ty: 0, terakhir: -9999,
    kuat: (C.efek3D && !kurangiGerak) ? (C.kekuatan || 1) : 0
  };
  const batas = (v) => Math.max(-1, Math.min(1, v));

  window.addEventListener("pointermove", function (e) {
    if (e.pointerType === "touch") return;
    efek.tx = (e.clientX / window.innerWidth - 0.5) * 2;
    efek.ty = (e.clientY / window.innerHeight - 0.5) * 2;
    efek.terakhir = performance.now();
  });
  function pasangGyro() {
    window.addEventListener("deviceorientation", function (e) {
      if (e.gamma === null) return;
      efek.tx = batas(e.gamma / 22);
      efek.ty = batas((e.beta - 45) / 22);
      efek.terakhir = performance.now();
    });
  }
  // iPhone tidak dimintai izin sensor gerak (supaya tidak muncul notifikasi izin).
  // Di iPhone, kamera tetap bergoyang halus sendiri.
  function mintaIzinGyro() {}
  if (typeof DeviceOrientationEvent !== "undefined" && typeof DeviceOrientationEvent.requestPermission !== "function") pasangGyro();

  const panggung = Array.from(document.querySelectorAll("[data-tilt]")).map(function (p) {
    return {
      el: p, rot: Number(p.dataset.rot) || 0, terlihat: true,
      lapisan: Array.from(p.querySelectorAll("[data-depth]")).map(function (l) { return { el: l, d: Number(l.dataset.depth) || 0 }; })
    };
  });
  if ("IntersectionObserver" in window) {
    const pengamat = new IntersectionObserver(function (entri) {
      entri.forEach(function (e) {
        const p = panggung.find(function (x) { return x.el === e.target; });
        if (p) p.terlihat = e.isIntersecting;
      });
    });
    panggung.forEach(function (p) { pengamat.observe(p.el); });
  }

  gsap.ticker.add(function (t, dt) {
    let gx = efek.tx, gy = efek.ty;
    if (performance.now() - efek.terakhir > 2500) { gx = 0; gy = 0; }
    efek.x += (gx - efek.x) * 0.05;
    efek.y += (gy - efek.y) * 0.05;

    // kamera taman ikut menoleh sedikit
    K.goyang.x = efek.x * efek.kuat;
    K.goyang.y = efek.y * efek.kuat;
    K.gambarFrame(dt / 1000);

    if (!efek.kuat) return;
    const k = efek.kuat;
    const ix = efek.x + Math.sin(t * 0.7) * 0.3, iy = efek.y + Math.cos(t * 0.55) * 0.2;
    panggung.forEach(function (p) {
      if (!p.terlihat) return;
      p.el.style.transform = "perspective(1200px) rotateX(" + (-iy * p.rot * k).toFixed(2) + "deg) rotateY(" + (ix * p.rot * k).toFixed(2) + "deg)";
      p.lapisan.forEach(function (l) {
        const g = l.d * 0.09 * k;
        l.el.style.transform = "translate3d(" + (ix * g).toFixed(2) + "px," + (iy * g).toFixed(2) + "px,0)";
      });
    });
  });


  /* =================================================================
     4. SUASANA: kupu-kupu kaca, bokeh cahaya, kelopak melayang
     ================================================================= */
  function kupuKaca(w, id) {
    const motif = '<circle cx="9" cy="9" r="1.6" fill="#fff" opacity=".7"/><circle cx="12" cy="13" r="1.1" fill="#fff" opacity=".6"/><circle cx="7" cy="25" r="1" fill="#fff" opacity=".6"/>';
    const sayap = function (kelas) {
      return '<g class="sayap ' + kelas + '">' +
        '<path d="M20 15 C12 -1 0 2 2 12 C3 17 12 18 20 15Z" fill="url(#ka' + id + ')" stroke="' + w.tepi + '" stroke-width=".9"/>' +
        '<path d="M20 17 C11 19 5 28 11 30 C16 31 19 24 20 17Z" fill="url(#kb' + id + ')" stroke="' + w.tepi + '" stroke-width=".8"/>' +
        '<path d="M20 15 L6 6 M20 15 L4 12 M20 18 L10 26" stroke="' + w.tepi + '" stroke-width=".4" fill="none" opacity=".8"/>' + motif + '</g>';
    };
    return '<svg class="kupu" viewBox="0 0 40 32"><defs>' +
      '<linearGradient id="ka' + id + '" x1="1" y1="1" x2="0" y2="0"><stop offset="0" stop-color="' + w.a + '" stop-opacity=".95"/><stop offset="1" stop-color="' + w.b + '" stop-opacity=".55"/></linearGradient>' +
      '<linearGradient id="kb' + id + '" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + w.b + '" stop-opacity=".9"/><stop offset="1" stop-color="' + w.a + '" stop-opacity=".6"/></linearGradient></defs>' +
      sayap("sayap-kiri") + '<g transform="translate(40 0) scale(-1 1)">' + sayap("sayap-kanan") + '</g>' +
      '<ellipse cx="20" cy="17" rx="1.1" ry="6.5" fill="#B5576F"/>' +
      '<path d="M20 10 q-3 -5 -5 -6 M20 10 q3 -5 5 -6" stroke="#B5576F" stroke-width=".6" fill="none"/></svg>';
  }

  function suasana() {
    const warna = [
      { a: "#F29BBF", b: "#D9EFA0", tepi: "#E7C7A0" },   // pink & hijau muda (kaca)
      { a: "#F6C2D8", b: "#FFFFFF", tepi: "#E2BFA0" },
      { a: "#C9B2F2", b: "#F3E8FF", tepi: "#D9C2A6" },
      { a: "#F29BBF", b: "#D9EFA0", tepi: "#E7C7A0" },
      { a: "#FFE08A", b: "#FFF8DA", tepi: "#D9B36A" }
    ];
    const wadahKupu = el("kupu-terbang");
    (HP ? warna.slice(0, 2) : warna).forEach(function (w, i) {
      const k = buat("div", "kupu-wadah" + (i < 2 ? " kupu-besar" : ""));
      k.innerHTML = kupuKaca(w, i);
      wadahKupu.appendChild(k);
    });
    const wadahBokeh = el("bokeh");
    for (let i = 0; i < (HP ? 5 : 26); i++) wadahBokeh.appendChild(buat("span", "debu" + (i % 4 === 0 ? " debu-besar" : "")));
    for (let i = 0; i < (HP ? 3 : 12); i++) wadahBokeh.appendChild(buat("span", "kelopak"));

    if (kurangiGerak) return;
    const rnd = gsap.utils.random;

    document.querySelectorAll(".kupu-wadah").forEach(function (k, i) {
      gsap.set(k, { x: rnd(0.1, 0.9) * innerWidth, y: innerHeight * rnd(0.3, 0.8) });
      (function terbang() {
        const tx = rnd(0.05, 0.95) * innerWidth, ty = innerHeight * rnd(0.15, 0.9);
        const dx = tx - gsap.getProperty(k, "x");
        gsap.to(k, { x: tx, y: ty, rotation: gsap.utils.clamp(-30, 30, dx * 0.12), duration: rnd(3, 6), ease: "sine.inOut", delay: rnd(0, 1.5), onComplete: terbang });
      })();
      gsap.to(k.firstElementChild, { y: -12, duration: 0.5 + i * 0.06, yoyo: true, repeat: -1, ease: "sine.inOut" });
    });

    document.querySelectorAll("#bokeh .debu").forEach(function (d) {
      gsap.set(d, { x: rnd(0, innerWidth), y: rnd(0, innerHeight), scale: rnd(0.4, 1.6), opacity: 0 });
      (function layang() {
        gsap.to(d, {
          x: "+=" + rnd(-90, 90), y: "-=" + rnd(30, 140), opacity: rnd(0.15, 0.75),
          duration: rnd(4, 9), ease: "sine.inOut",
          onComplete: function () {
            if (gsap.getProperty(d, "y") < -30) gsap.set(d, { y: innerHeight + 20, x: rnd(0, innerWidth) });
            layang();
          }
        });
      })();
    });

    document.querySelectorAll("#bokeh .kelopak").forEach(function (p, i) {
      (function jatuh() {
        const x0 = rnd(0, innerWidth);
        gsap.fromTo(p, { x: x0, y: -30, rotation: rnd(0, 360), opacity: 0.85 },
          { x: x0 + rnd(-140, 140), y: innerHeight + 30, rotation: "+=" + rnd(180, 540), duration: rnd(9, 15), ease: "none", delay: i * 1.2, onComplete: jatuh });
      })();
    });
  }
  suasana();


  /* =================================================================
     5. JALUR KAMERA
     a. Cover  : kamera rendah di balik bukit rumput, mendongak sedikit.
     b. Buka   : CRANE naik melewati bukit + DOLLY maju masuk gerbang.
     c. Isi    : DOLLY menyusuri lorong lengkung marmer, sambil TRUCK
                 berkelok kiri-kanan & PAN menoleh pelan.
     d. Penutup: kamera MUNDUR keluar lorong, CRANE naik, gerbang menutup.
     ================================================================= */
  const kam = K.kamera;
  const Z = K.Z;
  const Z_MULAI_ISI = Z.gerbang - 50;             // setelah melewati gerbang
  const Z_AKHIR_ISI = Z.air + 60;                 // berhenti di depan air mancur

  // kamera menunggu di cover: melayang pelan
  const melayang = gsap.timeline({ repeat: -1, yoyo: true })
    .to(kam, { h: 8.5, pitch: 1.5, duration: 5, ease: "sine.inOut" });
  gsap.from(kam, { z: 30, duration: 3.2, ease: "power3.out" });   // dolly-in pelan saat dibuka

  let jalurBuka = null;

  function siapkanKamera() {
    melayang.kill();

    // b. cover terkunci (pin) selama kamera naik & masuk gerbang: judul memudar
    jalurBuka = gsap.timeline({
      scrollTrigger: { trigger: "#cover", start: "top top", end: "+=220%", pin: true, scrub: 1 }
    }).to(".cover-isi", { opacity: 0, y: -40, duration: 0.18, ease: "power1.in" }, 0)
      .to(".cover-kartu", { opacity: 0, y: 30, duration: 0.15, ease: "power1.in" }, 0)
      .to({}, { duration: 0.82 });

    // d. penutup terkunci: gerbang menutup & tulisan terima kasih
    gsap.set(".penutup-teks > *", { opacity: 0, y: 24 });
    const pinPenutup = gsap.timeline({
      scrollTrigger: { trigger: "#penutup", start: "top top", end: "+=320%", pin: true, scrub: 1 }
    })
      .fromTo(K.aturKartu, { aktif: 1 }, { aktif: 0, duration: 0.05 }, 0)
      .fromTo(K.gerbang, { buka: 1 }, { buka: 0, duration: 0.3, ease: "power2.inOut" }, 0.62)
      .to(".penutup-teks > *", { opacity: 1, y: 0, stagger: 0.04, duration: 0.15 }, 0.82)
      .to({}, { duration: 0.01 }, 0.99);

    ScrollTrigger.refresh();

    /* SATU jalur kamera untuk seluruh halaman, panjang tiap babak = jarak scroll-nya */
    const A = jalurBuka.scrollTrigger.end;                 // selesai masuk gerbang
    const B = pinPenutup.scrollTrigger.start;              // mulai penutup
    const Cc = pinPenutup.scrollTrigger.end;               // akhir halaman
    const jalurIsi = { p: 0 };

    const tl = gsap.timeline({ paused: true, defaults: { ease: "none" } });
    // babak 1 — CRANE naik melewati bukit, DOLLY masuk gerbang, PAN kecil
    tl.fromTo(kam, { h: 8, pitch: 2, z: 0, x: 0, yaw: 0 }, { h: 16, pitch: -2, duration: A * 0.45, ease: "power2.inOut" }, 0)
      .to(kam, { z: Z_MULAI_ISI, duration: A * 0.85, ease: "power2.inOut" }, A * 0.15)
      .to(kam, { yaw: -4, x: 2, duration: A * 0.4, ease: "sine.inOut" }, A * 0.35)
      .to(kam, { h: 13, pitch: 0, yaw: 0, x: 0, duration: A * 0.3, ease: "sine.inOut" }, A * 0.7);
    // babak 2 — DOLLY menyusuri lorong lengkung, TRUCK berkelok, PAN menoleh
    // posisi baca: titik paling lambat kamera, sedikit di depan kartu
    const N = posisiKartu.length;
    const zBaca = posisiKartu.map(function (pk) { return pk.z + 8; });
    tl.fromTo(jalurIsi, { p: 0 }, {
      p: 1, duration: B - A,
      onUpdate: function () {
        const p = jalurIsi.p;
        const u = p * N, i = Math.min(N - 1, Math.floor(u)), t = Math.min(1, u - i);
        // kamera TIDAK pernah berhenti: melambat di depan kartu (supaya sempat dibaca),
        // lalu melaju lebih cepat di antara kartu. LAMBAT = 0.75 → di depan kartu
        // kecepatannya tinggal 1/4 dari rata-rata, tapi tetap jalan terus.
        const LAMBAT = 0.75;
        const g = t - LAMBAT * Math.sin(2 * Math.PI * t) / (2 * Math.PI);
        const zA = zBaca[i], zB = i < N - 1 ? zBaca[i + 1] : Z_AKHIR_ISI;
        kam.z = zA + (zB - zA) * g;
        const xA = posisiKartu[i].x, xB = i < N - 1 ? posisiKartu[i + 1].x : 0;
        const xKartu = xA + (xB - xA) * g;
        kam.x = xKartu * 0.3;                                 // truck: bergeser ke arah kartu
        kam.yaw = xKartu * 0.22 * Math.min(1, p * 12);        // pan: menoleh ke kartu
        kam.h = 13 + Math.sin(p * Math.PI * 6) * 0.5;
        kam.pitch = Math.sin(p * Math.PI * 4) * 0.8;
      }
    }, A);
    // babak 3 — mundur keluar lorong, CRANE naik, lalu turun pelan di depan gerbang
    const D = Cc - B;
    tl.fromTo(kam, { z: Z_AKHIR_ISI, x: 0, yaw: 0, h: 13, pitch: 0 }, { z: Z.gerbang + 22, duration: D * 0.7, ease: "power2.inOut", immediateRender: false }, B)
      .to(kam, { h: 26, pitch: -8, duration: D * 0.4, ease: "sine.inOut" }, B + D * 0.25)
      .to(kam, { yaw: 3, duration: D * 0.3, ease: "sine.inOut" }, B + D * 0.1)
      .to(kam, { yaw: 0, duration: D * 0.3, ease: "sine.inOut" }, B + D * 0.45)
      .to(kam, { h: 17, z: Z.gerbang + 46, pitch: 3, duration: D * 0.25, ease: "power2.out" }, B + D * 0.72);

    ScrollTrigger.create({ start: 0, end: Cc, scrub: HP ? 0.9 : 0.8, animation: tl });
  }


  /* =================================================================
     6. BUKA UNDANGAN
     ================================================================= */
  const tombolBuka = document.querySelector(".btn-open");
  let sudahDibuka = false;
  let sedangBerjalan = null;

  function jalanMasuk() {
    if (sedangBerjalan) sedangBerjalan.kill();
    const akhir = jalurBuka.scrollTrigger.end;
    const gulir = { y: window.scrollY };
    const geser = function () { window.scrollTo(0, gulir.y); ScrollTrigger.update(); };
    sedangBerjalan = gsap.timeline()
      .to(gulir, { y: akhir, duration: 5 * Math.max(0.3, 1 - window.scrollY / akhir), ease: "power1.inOut", onUpdate: geser })
      .to(gulir, { y: akhir + window.innerHeight * 0.15, duration: 0.8, ease: "power2.out", onUpdate: geser });
  }
  ["wheel", "touchstart"].forEach(function (ev) {
    window.addEventListener(ev, function () {
      if (sedangBerjalan && sedangBerjalan.progress() > 0.05) { sedangBerjalan.kill(); sedangBerjalan = null; }
    }, { passive: true });
  });

  tombolBuka.addEventListener("click", function () {
    if (sudahDibuka) { jalanMasuk(); return; }
    sudahDibuka = true;
    mintaIzinGyro();
    if (adaMusik) { putarMusik(); tombolMusik.classList.add("show"); }
    document.body.classList.remove("locked");
    window.scrollTo(0, 0);
    gsap.killTweensOf(kam);

    siapkanKamera();
    animasiScroll();
    ScrollTrigger.refresh();
    if (kurangiGerak) { el("hero").scrollIntoView(); return; }
    jalanMasuk();
  });

  // animasi pembuka judul
  gsap.timeline({ defaults: { ease: "expo.out" } })
    .from(".cover-label", { opacity: 0, y: 20, duration: 1.6 }, 0.4)
    .from(".sulur--atas", { opacity: 0, scale: 0.6, duration: 2 }, 0.6)
    .from(".nama-emas span", { opacity: 0, y: 30, duration: 2, stagger: 0.18 }, 0.7)
    .from(".sulur--bawah", { opacity: 0, scaleX: 0.3, duration: 1.8 }, 1.2)
    .from(".cover-date", { opacity: 0, y: 16, duration: 1.4 }, 1.4)
    .from(".cover-kartu", { opacity: 0, y: 30, filter: HP ? "none" : "blur(8px)", duration: 1.6 }, 1.7);


  /* =================================================================
     7. ANIMASI MUNCUL SAAT SCROLL (fade + blur)
     ================================================================= */
  function animasiScroll() { /* kartu muncul & memudar otomatis mengikuti jarak kamera (lihat kamera.js) */ }


  /* =================================================================
     8. HITUNG MUNDUR & SIMPAN KE KALENDER
     ================================================================= */
  const jamMulai = C.jamMulai || "09:00";
  const waktuAcara = new Date(C.tanggal + "T" + jamMulai + ":00");
  const angka = {};
  document.querySelectorAll("[data-cd]").forEach(function (s) { angka[s.dataset.cd] = s; });

  function hitungMundur() {
    let sisa = Math.max(0, waktuAcara - new Date()) / 1000;
    const hari  = Math.floor(sisa / 86400); sisa -= hari * 86400;
    const jam   = Math.floor(sisa / 3600);  sisa -= jam * 3600;
    const menit = Math.floor(sisa / 60);
    const detik = Math.floor(sisa - menit * 60);
    angka.hari.textContent  = hari;
    angka.jam.textContent   = String(jam).padStart(2, "0");
    angka.menit.textContent = String(menit).padStart(2, "0");
    angka.detik.textContent = String(detik).padStart(2, "0");
  }
  hitungMundur();
  setInterval(hitungMundur, 1000);

  (function linkKalender() {
    const pad = (n) => String(n).padStart(2, "0");
    const fmt = (d) => d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()) + "T" +
                       pad(d.getHours()) + pad(d.getMinutes()) + "00";
    const selesai = new Date(waktuAcara.getTime() + 4 * 3600 * 1000);
    const acara1 = C.acara[0] || {};
    const p = new URLSearchParams({
      action: "TEMPLATE",
      text: C.judulHalaman,
      dates: fmt(waktuAcara) + "/" + fmt(selesai),
      location: [acara1.tempat, acara1.alamat].filter(Boolean).join(", ")
    });
    el("btn-kalender").href = "https://calendar.google.com/calendar/render?" + p.toString();
  })();


  /* =================================================================
     9. GALERI LIGHTBOX, KADO, MUSIK
     ================================================================= */
  const lightbox = el("lightbox");
  const lightboxImg = el("lightbox-img");

  document.addEventListener("click", function (e) {
    const item = e.target.closest(".gallery-item");
    if (!item) return;
    lightboxImg.src = item.dataset.src;
    lightbox.hidden = false;
    gsap.fromTo(lightboxImg, { scale: 0.6, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.6, ease: "expo.out" });
  });
  function tutupLightbox() { lightbox.hidden = true; }
  lightbox.addEventListener("click", function (e) {
    if (e.target !== lightboxImg) tutupLightbox();
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") tutupLightbox();
  });

  function salinTeks(teks, tombol) {
    const beres = function () {
      const asli = tombol.textContent;
      tombol.textContent = "Tersalin ✓";
      setTimeout(function () { tombol.textContent = asli; }, 1800);
    };
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(teks).then(beres).catch(function () {});
    } else {
      const t = document.createElement("textarea");
      t.value = teks;
      document.body.appendChild(t);
      t.select();
      try { document.execCommand("copy"); beres(); } catch (err) {}
      t.remove();
    }
  }

  const musik = el("musik");
  const tombolMusik = document.querySelector(".btn-music");
  const adaMusik = Boolean(C.musik);
  if (adaMusik) { musik.src = C.musik; musik.volume = 0.5; }

  function putarMusik() {
    musik.play().then(function () {
      tombolMusik.classList.add("playing");
    }).catch(function () {});
  }
  function jedaMusik() {
    musik.pause();
    tombolMusik.classList.remove("playing");
  }
  tombolMusik.addEventListener("click", function () {
    if (musik.paused) { putarMusik(); } else { jedaMusik(); }
  });


  /* =================================================================
     10. UCAPAN & KEHADIRAN
     ================================================================= */
  const urlAPI   = (C.rsvp && C.rsvp.urlAPI) || "";
  const modeDemo = !urlAPI;

  const daftar      = el("rsvp-list");
  const tombolKirim = document.querySelector(".btn-rsvp");
  const status      = el("rsvp-status");
  const ucapanDemo  = (C.ucapanContoh || []).slice();

  function infoDaftar(teks) {
    daftar.textContent = "";
    daftar.appendChild(buat("p", "rsvp-info", teks));
  }

  function tampilkanUcapan(data) {
    if (!data || data.length === 0) { infoDaftar("Belum ada ucapan."); return; }
    daftar.textContent = "";
    data.forEach(function (d) {
      const item = buat("div", "rsvp-item");
      item.appendChild(buat("p", "rsvp-nama",  String(d.nama  || "")));
      item.appendChild(buat("p", "rsvp-hadir", String(d.hadir || "")));
      item.appendChild(buat("p", "rsvp-pesan", String(d.pesan || "")));
      daftar.appendChild(item);
    });
  }

  function muatUcapan() {
    if (modeDemo) { tampilkanUcapan(ucapanDemo); return; }
    fetch(urlAPI)
      .then(function (res) { return res.json(); })
      .then(function (data) { tampilkanUcapan(data.reverse()); })
      .catch(function () { infoDaftar("Gagal memuat ucapan."); });
  }

  if (modeDemo) el("rsvp-catatan").hidden = false;
  muatUcapan();

  tombolKirim.addEventListener("click", function () {
    const nama  = el("rsvp-nama").value.trim();
    const hadir = el("rsvp-hadir").value;
    const pesan = el("rsvp-pesan").value.trim();

    if (!nama || !hadir || !pesan) {
      status.textContent = "Nama, kehadiran, dan ucapan wajib diisi ya.";
      return;
    }
    status.textContent = "";

    function bersihkanForm() {
      el("rsvp-nama").value = "";
      el("rsvp-hadir").value = "";
      el("rsvp-pesan").value = "";
    }

    if (modeDemo) {
      ucapanDemo.unshift({ nama: nama, hadir: hadir, pesan: pesan });
      bersihkanForm();
      muatUcapan();
      status.textContent = "Terima kasih! (mode demo)";
      return;
    }

    tombolKirim.disabled = true;
    tombolKirim.textContent = "Mengirim...";

    fetch(urlAPI, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({ nama: nama, hadir: hadir, pesan: pesan })
    })
      .then(function () {
        bersihkanForm();
        status.textContent = "Terima kasih atas ucapan dan doanya.";
        muatUcapan();
      })
      .catch(function () { status.textContent = "Gagal mengirim, coba lagi ya."; })
      .finally(function () {
        tombolKirim.disabled = false;
        tombolKirim.textContent = "Kirim Ucapan";
      });
  });

})();
