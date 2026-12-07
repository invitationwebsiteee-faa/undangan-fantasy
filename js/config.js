/* =====================================================================
   config.js — SATU-SATUNYA FILE YANG PERLU KAMU EDIT

   Ganti tulisan di dalam tanda kutip "…". Jangan hapus tanda kutip,
   koma, atau kurung. Simpan (Ctrl + S), lalu refresh browser.
   Bagian lain (index.html, css, script.js) tidak perlu disentuh.
   ===================================================================== */

const UNDANGAN = {

  /* ---------- JUDUL TAB BROWSER ---------- */
  judulHalaman: "The Wedding of Kirana & Arya",


  /* ---------- TANGGAL & JAM UTAMA ----------
     tanggal : format tahun-bulan-tanggal. Hari dihitung otomatis.
     jamMulai: dipakai untuk hitung mundur & tombol Simpan ke Kalender. */
  tanggal:  "2027-06-12",
  jamMulai: "09:00",


  /* ---------- MEMPELAI ----------
     Urutan tampil = urutan di bawah. "namaPanggilan" dipakai di cover.
     "foto" boleh dikosongkan ("") kalau tidak mau ada foto.
     "instagram" boleh dikosongkan. */
  mempelai: [
    {
      namaPanggilan: "Kirana",
      namaLengkap:   "Kirana Ayu Lestari",
      keterangan:    "Putri pertama dari",
      orangTua:      "Bapak Nama Ayah & Ibu Nama Ibu",
      foto:          "asset/foto/wanita.jpg",
      instagram:     "kiranaayu"
    },
    {
      namaPanggilan: "Arya",
      namaLengkap:   "Arya Dimas Prasetya",
      keterangan:    "Putra kedua dari",
      orangTua:      "Bapak Nama Ayah & Ibu Nama Ibu",
      foto:          "asset/foto/pria.jpg",
      instagram:     "aryadimas"
    }
  ],


  /* ---------- ACARA ----------
     Salin satu blok { … } untuk menambah acara, atau hapus yang tidak
     dipakai. "peta" diisi link Google Maps; kosongkan kalau tidak perlu.
     "tanggal" boleh dikosongkan, otomatis memakai tanggal di atas. */
  acara: [
    {
      judul:   "Akad Nikah",
      tanggal: "",
      jam:     "09.00 WIB – selesai",
      tempat:  "Gedung Contoh",
      alamat:  "Jl. Contoh No. 1, Kota Contoh",
      peta:    "https://maps.google.com"
    },
    {
      judul:   "Resepsi",
      tanggal: "",
      jam:     "11.00 – 14.00 WIB",
      tempat:  "Gedung Contoh",
      alamat:  "Jl. Contoh No. 1, Kota Contoh",
      peta:    "https://maps.google.com"
    }
  ],


  /* ---------- AYAT / KUTIPAN ---------- */
  ayat: {
    arab:     "وَمِنْ آيَاتِهِ أَنْ خَلَقَ لَكُمْ مِنْ أَنْفُسِكُمْ أَزْوَاجًا لِتَسْكُنُوا إِلَيْهَا وَجَعَلَ بَيْنَكُمْ مَوَدَّةً وَرَحْمَةً",
    terjemah: "Di antara tanda-tanda kebesaran-Nya ialah Dia menciptakan pasangan-pasangan untukmu dari jenismu sendiri, agar kamu merasa tenteram kepadanya, dan Dia menjadikan di antaramu rasa cinta dan kasih sayang.",
    sumber:   "QS. Ar-Rum : 21"
  },


  /* ---------- PENUTUP ---------- */
  penutup: "Merupakan suatu kehormatan dan kebahagiaan bagi kami apabila Bapak/Ibu/Saudara berkenan hadir dan memberikan doa restu.",


  /* ---------- FOTO ----------
     Cara paling gampang: timpa file di asset/foto/ dengan nama yang sama.
       cover   → foto pembuka & hero    (tegak, 1080 × 1920 px)
       penutup → foto bagian akhir      (tegak, boleh sama dengan cover)
       galeri  → foto galeri, boleh tambah/kurang (tegak atau kotak)      */
  foto: {
    cover:   "asset/foto/cover.jpg",
    penutup: "asset/foto/galeri-3.jpg",
    galeri: [
      "asset/foto/galeri-1.jpg",
      "asset/foto/galeri-2.jpg",
      "asset/foto/galeri-3.jpg",
      "asset/foto/galeri-4.jpg",
      "asset/foto/galeri-5.jpg"
    ]
  },


  /* ---------- KADO DIGITAL ----------
     Kosongkan daftarnya (rekening: []) untuk menyembunyikan bagian ini. */
  kado: {
    teks: "Doa restu Anda adalah karunia yang sangat berarti bagi kami. Bila ingin memberi tanda kasih, dapat melalui:",
    rekening: [
      { bank: "Bank BCA",     nomor: "1234567890",    atasNama: "Kirana Ayu Lestari" },
      { bank: "Bank Mandiri", nomor: "9876543210123", atasNama: "Arya Dimas Prasetya" }
    ]
  },


  /* ---------- MUSIK (opsional) ----------
     Taruh mp3 di asset/musik/, lalu tulis "asset/musik/lagu.mp3".
     Biarkan "" kalau tidak ada musik (tombol musik otomatis hilang). */
  musik: "asset/musik/beautiful-in-white.mp3",


  /* ---------- NAMA TAMU ----------
     Dipakai kalau link dibuka tanpa ?to=Nama.
     Contoh link per tamu:  …/index.html?to=Bapak%20Budi */
  tamuDefault: "Bapak / Ibu / Saudara",


  /* ---------- EFEK ----------
     efek3D   : true = foto & teks bergerak mengikuti mouse / kemiringan HP
     kekuatan : 0.5 (halus) sampai 1.5 (kuat)                              */
  efek3D:   true,
  kekuatan: 1,


  /* ---------- UCAPAN & KEHADIRAN ----------
     urlAPI diisi alamat Google Apps Script (lihat PETUNJUK.md).
     Kalau kosong, form berjalan dalam mode demo. */
  rsvp: {
    urlAPI: ""
  },

  ucapanContoh: [
    { nama: "Tamu Contoh 1", hadir: "Hadir",            pesan: "Selamat menempuh hidup baru, semoga sakinah mawaddah warahmah." },
    { nama: "Tamu Contoh 2", hadir: "Belum bisa hadir", pesan: "Mohon maaf belum bisa hadir. Semoga acaranya lancar dan penuh berkah." }
  ]
};
