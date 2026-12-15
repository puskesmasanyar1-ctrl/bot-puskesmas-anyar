const http = require('http');
const PORT = process.env.PORT || 3000;
http.createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/plain' });
  res.end('Bot UPT Puskesmas Anyar Online!');
}).listen(PORT, () => console.log('Server dummy jalan di port ' + PORT));

const { default: makeWASocket, useMultiFileAuthState, DisconnectReason, fetchLatestBaileysVersion } = require('@whiskeysockets/baileys');
const pino = require('pino');

// NOMOR WA YANG DIJADIKAN BOT, FORMAT 62 + NOMOR TANPA 0
const NOMOR_HP = '6285172061331';

// LOKASI FOLDER SESI WA. Di komputer sendiri cukup 'auth'.
// Di Render (dengan Disk), isi environment variable AUTH_DIR, misalnya /var/data/auth
const AUTH_DIR = process.env.AUTH_DIR || 'auth';

// NOMOR ADMIN/PETUGAS (sebaiknya BERBEDA dari nomor bot)
const NOMOR_ADMIN = '6285172061331';

// ====== TEKS MENU ======
const MENU = `*MENU UPT PUSKESMAS ANYAR*

Ketik kata atau angkanya:
1. *JALAN* - Rawat Jalan
2. *INAP* - Rawat Inap
3. *DARURAT* - Rawat Darurat
4. *GIGI* - Gigi & Mulut
5. *BIDAN* - Kebidanan & KB
6. *LAB* - Laboratorium & Penunjang
7. *KHITAN* - Tindakan Medik & Terapi
8. *AMBULANCE* - Tarif Ambulance
9. *LAIN* - Layanan Lain
10. *JAM* - Jam Pelayanan
11. *ADMIN* - Chat Admin
12. *GRATIS* - Program Layanan Gratis

Tarif sesuai Perda Kab. Serang No.7 Tahun 2023

*Keterangan:*
- Pendaftaran buka pukul:
  Senin - Kamis & Sabtu : 07.30 s/d 11.30
  Jumat : 07.30 s/d 10.30
  Libur nasional pendaftaran tutup
- UGD & Persalinan buka 24 jam
- Pendaftaran juga bisa dilakukan secara online melalui aplikasi *Mobile JKN (MJKN)* bagi peserta BPJS`;

const KEMBALI = `\n\nKetik *MENU* untuk kembali ke menu.`;

// Sapaan + menu: dikirim untuk SEMUA chat yang bukan perintah
// Jika pasien mengucap salam, dijawab "Waalaikumussalam"; selain itu diawali salam
function buatSambutan(teks) {
    const salam = teks.includes('assalam')
        ? 'Waalaikumussalam warahmatullahi wabarakatuh 🙏'
        : 'Assalamualaikum warahmatullahi wabarakatuh 🙏';
    return `${salam}\n\nSelamat datang di *UPT Puskesmas Anyar*. Semoga Bapak/Ibu senantiasa dalam keadaan sehat.\n\nSilakan pilih layanan yang ingin diketahui melalui menu berikut:\n\n${MENU}\n\nTerima kasih atas kunjungannya 🙏`;
}

// ====== ISI BALASAN ======
// Nilai boleh berupa teks, atau daftar teks (dikirim sebagai beberapa pesan berurutan)
const BALASAN = {
    menu: MENU,

    jalan: `*RAWAT JALAN*

- Pemeriksaan Umum : *Rp. 15.000*
- Keuring Pelajar / Umum : *Rp. 15.000*
- Buta Warna : *Rp. 10.000*
- Ijin Mengemudi (SIM) : *Rp. 25.000*
- Calon Pengantin /orang : *Rp. 35.000*
- Persyaratan PNS : *Rp. 55.000*
- Haji Dasar : *Rp. 40.000*
- Haji Lanjutan : *Rp. 60.000*
- Psikologi : *Rp. 40.000*
- Tumbuh Kembang : *Rp. 20.000*
- Tonometri : *Rp. 20.000*
- Refraktometri : *Rp. 30.000*
- Tes Kebugaran Non Program /orang : *Rp. 20.000*
- Visum et Repertum (Pemeriksaan Luar) : *Rp. 100.000*
- Telemedicine : *Rp. 40.000*

Pendaftaran :
Senin - Kamis & Sabtu 07.30 s/d 11.30
Jumat 07.30 s/d 10.30
Libur nasional pendaftaran tutup

Peserta BPJS bisa mendaftar online melalui aplikasi *Mobile JKN (MJKN)*.` + KEMBALI,

    inap: `*RAWAT INAP*

- Paket Rawat Inap /hari : *Rp. 200.000*
- Ruang Isolasi /hari : *Rp. 250.000*
- Inkubator /hari : *Rp. 50.000*` + KEMBALI,

    darurat: `*RAWAT DARURAT / UGD*

- Pemeriksaan Darurat (2 jam pertama) : *Rp. 50.000*
- Observasi / Stabilisasi /jam : *Rp. 25.000*
- Resusitasi RJP/CPR : *Rp. 100.000*

*UGD BUKA 24 JAM*` + KEMBALI,

    gigi: `*GIGI & MULUT*

- Cabut Gigi Susu (topikal) : *Rp. 40.000*
- Cabut Gigi Susu Penyulit : *Rp. 50.000*
- Cabut Gigi : *Rp. 60.000*
- Cabut Gigi Tetap Penyulit : *Rp. 80.000*
- Scaling Ringan (kelas 1) : *Rp. 35.000*
- Scaling Sedang (kelas 2) : *Rp. 45.000*
- Scaling Berat (kelas 3) : *Rp. 50.000*
- Perawatan Pulp Capping : *Rp. 35.000*
- Tambal Glassiomer Kecil : *Rp. 50.000*
- Tambal Glassiomer Sedang : *Rp. 60.000*
- Tambal Glassiomer Besar : *Rp. 70.000*
- Tambal Sementara : *Rp. 15.000*
- Tambal Composite Kecil : *Rp. 150.000*
- Tambal Composite Sedang : *Rp. 160.000*
- Tambal Composite Besar : *Rp. 175.000*
- Insisi Abses Intra Oral : *Rp. 50.000*
- Koreksi Oklusi : *Rp. 40.000*
- Penatalaksanaan Perdarahan : *Rp. 25.000*
- Devitalisasi : *Rp. 30.000*

Jam Pelayanan Gigi : Senin - Sabtu 07.30 - 12.00` + KEMBALI,

    bidan: `*KEBIDANAN & KB*

*Persalinan*
- Persalinan Dokter : *Rp. 1.000.000*
- Persalinan Bidan : *Rp. 800.000*
- Persalinan Penyulit (rawat inap 2 hari) : *Rp. 1.250.000*
- Persalinan Penyulit (rawat inap 3 hari) : *Rp. 1.500.000*
- Resusitasi Bayi Baru Lahir : *Rp. 150.000*
- Tindakan Pasca Persalinan : *Rp. 180.000*

*Penyakit Kandungan*
- Pengambilan Sampel Bakteriologi Sekret Vagina : *Rp. 50.000*
- IVA Test : *Rp. 25.000*
- Krioterapi Porsio & Kanalis Servikalis : *Rp. 550.000*

*Pelayanan KB*
- Pasang Implan : *Rp. 105.000*
- Lepas Implan : *Rp. 105.000*
- Lepas & Pasang Implan : *Rp. 105.000*
- Pasang IUD : *Rp. 105.000*
- Lepas IUD : *Rp. 105.000*
- Lepas & Pasang IUD : *Rp. 105.000*
- Kontrol IUD : *Rp. 30.000*
- Suntik KB : *Rp. 20.000*
- Vasektomi / Tubektomi : *Rp. 370.000*
- Penanganan Komplikasi KB : *Rp. 125.000*

*Tindakan Kebidanan Lainnya*
- Perawatan Pra Rujukan : *Rp. 180.000*
- Perawatan Erosi Portio : *Rp. 30.000*
- Bladder Training : *Rp. 60.000*

*Persalinan BUKA 24 JAM*` + KEMBALI,

    lab: [
`*LABORATORIUM (1/2)*

*Hematologi*
- Darah Rutin : *Rp. 40.000*
- Darah Lengkap : *Rp. 60.000*
- Hemoglobin : *Rp. 20.000*
- Hitung Leukosit : *Rp. 10.000*
- Hitung Eritrosit : *Rp. 10.000*
- Hitung Trombosit : *Rp. 10.000*
- LED : *Rp. 10.000*
- Hitung Jenis Leukosit : *Rp. 10.000*
- Hematokrit : *Rp. 10.000*
- Golongan Darah : *Rp. 15.000*
- Bleeding Time : *Rp. 8.000*
- Clotting Time : *Rp. 8.000*

*Kimia Klinik*
- Bilirubin Total : *Rp. 20.000*
- Bilirubin Direk : *Rp. 20.000*
- SGOT : *Rp. 25.000*
- SGPT : *Rp. 25.000*
- HBsAg Rapid Test : *Rp. 25.000*
- Creatinin : *Rp. 25.000*
- Ureum : *Rp. 25.000*
- Asam Urat : *Rp. 25.000*
- Cholesterol : *Rp. 35.000*
- HDL Cholesterol : *Rp. 50.000*
- LDL Cholesterol : *Rp. 60.000*
- Trigliserida : *Rp. 30.000*
- Gula Darah : *Rp. 20.000*`,
`*LABORATORIUM (2/2)*

*Urin & Cairan Tubuh*
- Urine Rutin : *Rp. 30.000*
- Protein Urine : *Rp. 12.000*
- Tes Kehamilan : *Rp. 21.000*
- Reduksi : *Rp. 7.000*
- Urobilin : *Rp. 7.000*
- Bilirubin : *Rp. 7.000*
- Sedimen : *Rp. 7.000*
- Malaria : *Rp. 28.000*
- Faeces Lengkap : *Rp. 28.000*

*Imunologi / Serologi*
- Widal : *Rp. 60.000*
- NS1 Dengue : *Rp. 110.000*
- IgG/IgM Dengue : *Rp. 110.000*

*Biologi*
- Sputum BTA : *Rp. 20.000*
- Pewarnaan Gram : *Rp. 15.000*
- Pewarnaan Kusta : *Rp. 20.000*
- Pemeriksaan Basah (duh tubuh servik/vagina/uretra) : *Rp. 15.000*
- Pemeriksaan Kering Duh Tubuh Anus : *Rp. 10.000*
- Pemeriksaan Jamur : *Rp. 10.000*

*Narkoba*
- 3 Parameter : *Rp. 130.000*
- 6 Parameter : *Rp. 200.000*

*USG & EKG*
- USG Abdomen : *Rp. 100.000*
- USG Kandungan : *Rp. 60.000*
- EKG : *Rp. 60.000*

*Sampling*
- Sampling Darah Vena : *Rp. 8.000*
- Sampling Darah Kapiler : *Rp. 5.000*
- Swab Tenggorok : *Rp. 25.000*
- Sampel Kusta : *Rp. 15.000*` + KEMBALI
    ],

    khitan: [
`*TINDAKAN MEDIK (1/2)*

- Jahit Luka /simpul : *Rp. 10.000*
- Tindik Telinga Manual : *Rp. 30.000*
- Tindik Telinga dengan Alat : *Rp. 100.000*
- Khitan Non Cauter : *Rp. 400.000*
- Khitan Cauter : *Rp. 500.000*
- Khitan Smart Clamp : *Rp. 800.000*
- Angkat Atheroma/Lipoma/Clavus (operasi kecil) : *Rp. 80.000* - *Rp. 120.000*
- Perawatan Darurat Luka Bakar >10% : *Rp. 140.000*
- Insisi Abses : *Rp. 30.000*
- Ekstraksi Kuku /kuku : *Rp. 100.000*
- Ekstraksi Corpus Alienum (mata, hidung, telinga) : *Rp. 50.000*
- Irigasi Mata : *Rp. 30.000*
- Insisi Hordeolum : *Rp. 50.000*
- Nebulizer (tidak termasuk obat) : *Rp. 50.000*
- Eksplorasi Serumen Telinga : *Rp. 30.000*
- Rectal Toucher : *Rp. 15.000*
- Chlorethyl Spray : *Rp. 20.000*`,
`*TERAPI TRADISIONAL KOMPLEMENTER (2/2)*

- Akupuntur s/d 10 jarum : *Rp. 60.000*
- Tambahan tiap jarum : *Rp. 5.000*
- Akupresur (1 jam) : *Rp. 50.000*
- Yoga Ibu Hamil (1 jam) : *Rp. 50.000*
- Yoga Ibu Nifas (1 jam) : *Rp. 50.000*
- Massage Bumil (1 jam) : *Rp. 50.000*
- Baby Kid Massage (1 jam) : *Rp. 50.000*
- Baby Kid SPA (1 jam) : *Rp. 50.000*
- Bekam : *Rp. 50.000*` + KEMBALI
    ],

    ambulance: `*AMBULANCE*

- Pemakaian s/d 5 km : *Rp. 50.000*
- Tambahan >5 km /km : *Rp. 15.000*

*Pendampingan Rujukan*
- Dalam Provinsi s/d 10 km : *Rp. 50.000*
- Dalam Provinsi 11-20 km : *Rp. 75.000*
- Dalam Provinsi >20 km : *Rp. 150.000*
- Luar Provinsi : *Rp. 350.000*

*Siaga / Event (maks 12 jam)*
- Dalam Wilayah Kerja, paramedis & nakes lain tanpa dokter : *Rp. 1.200.000*
- Dalam Wilayah Kerja, paramedis & dokter : *Rp. 1.500.000*
- Luar Kab. Serang, paramedis tanpa dokter : *Rp. 1.900.000*
- Luar Kab. Serang, paramedis & dokter : *Rp. 2.400.000*
- Tambahan 1 Dokter Umum /jam : *Rp. 50.000*
- Tambahan 1 Paramedis /jam : *Rp. 35.000*
- Luar Wilayah Kerja, tambahan /km : *Rp. 15.000*

*Ambulance Jenazah*
- Luar Daerah Kab. Serang /km : *Rp. 15.000*` + KEMBALI,

    lain: `*LAYANAN LAIN*

- Home Care /petugas : *Rp. 50.000*
- Vaksin Hepatitis B (paket) : *Rp. 600.000*
- Vaksin CA Servik (paket) : *Rp. 3.000.000*
- Vaksin Tifoid : *Rp. 300.000*
- Vaksin MMR : *Rp. 100.000*
- Fogging Mandiri 40 Rumah : *Rp. 1.600.000*
- Pengukuran Pencahayaan & Kebisingan : *Rp. 100.000*
- Konsultasi Perizinan Fasilitas Kesehatan : *Rp. 100.000*
- Kunjungan Pembinaan & Pengawasan Fasilitas Kesehatan : *Rp. 200.000*
- Pelayanan Bakti Sosial untuk Pihak Ketiga : *Rp. 30.000*` + KEMBALI,

    gratis: `*PROGRAM LAYANAN GRATIS*

Pasien yang masuk dalam program kesehatan yang ditentukan Kepala Dinas Kesehatan Kab. Serang dibebaskan dari tarif:

1. Imunisasi Dasar & Penanggulangan KIPI
2. Surveilans: Penanggulangan KLB
3. HIV/IMS: Pemeriksaan Laboratorium & Penanganan
4. Kusta: Pemeriksaan & Penanganan
5. TB Paru: Pemeriksaan & Penanganan
6. Hepatitis: Pemeriksaan & Penanganan pada Ibu Hamil
7. Jiwa: Pemeriksaan & Penanganan Orang dengan Gangguan Jiwa (ODGJ)

Untuk info lebih lanjut, silakan ketik *ADMIN*.` + KEMBALI,

    jam: `*JAM PELAYANAN UPT PUSKESMAS ANYAR*

- Pendaftaran Rawat Jalan
  Senin - Kamis & Sabtu : 07.30 s/d 11.30
  Jumat : 07.30 s/d 10.30
  Libur nasional pendaftaran tutup
  (Peserta BPJS bisa daftar online via aplikasi *Mobile JKN / MJKN*)

- Ruang Pelayanan Umum
  Senin - Sabtu : 07.30 - 12.00

- Ruang Pelayanan KIA
  Senin - Sabtu : 07.30 - 12.00

- Ruang Pelayanan KB
  Senin - Sabtu : 07.30 - 12.00

- Ruang Pelayanan MTBS / Anak
  Senin - Sabtu : 07.30 - 12.00

- Ruang Pelayanan Imunisasi
  Kamis : 07.30 - 12.00

- Ruang Pelayanan Gigi
  Senin - Sabtu : 07.30 - 12.00

- UGD & Persalinan
  *BUKA 24 JAM*` + KEMBALI,

    admin: `Silahkan chat admin *UPT Puskesmas Anyar* ya Bapak/Ibu 👇\nwa.me/${NOMOR_ADMIN}` + KEMBALI
};

// Angka -> perintah (sesuai urutan menu)
const ANGKA = {
    '1': 'jalan', '2': 'inap', '3': 'darurat', '4': 'gigi', '5': 'bidan',
    '6': 'lab', '7': 'khitan', '8': 'ambulance', '9': 'lain', '10': 'jam',
    '11': 'admin', '12': 'gratis'
};

async function startBot() {
    const { state, saveCreds } = await useMultiFileAuthState(AUTH_DIR);
    const { version } = await fetchLatestBaileysVersion();
    console.log('Pakai WA versi:', version);

    const sock = makeWASocket({
        logger: pino({ level: 'silent' }),
        auth: state,
        version: version,
        browser: ['UPT Puskesmas Anyar', 'Chrome', '1.0']
    });

    sock.ev.on('creds.update', saveCreds);

    if (!sock.authState.creds.registered) {
        const mintaKode = async () => {
            try {
                const code = await sock.requestPairingCode(NOMOR_HP);
                console.log('========================================');
                console.log('KODE PAIRING KAMU:', code);
                console.log('Buka WA > Perangkat Tertaut > Tautkan dengan Nomor Telepon');
                console.log('========================================');
            } catch (e) {
                console.log('Gagal, coba lagi 10 detik...', e.message);
                setTimeout(mintaKode, 10000);
            }
        };
        setTimeout(mintaKode, 10000);
    }

    sock.ev.on('connection.update', (update) => {
        const { connection, lastDisconnect } = update;
        console.log('UPDATE:', connection, lastDisconnect?.error?.message || '');
        if (connection === 'close') {
            const code = lastDisconnect?.error?.output?.statusCode;
            console.log('Kode putus:', code);
            const shouldReconnect = code !== DisconnectReason.loggedOut;
            if (shouldReconnect) {
                console.log('Reconnect dalam 3 detik...');
                setTimeout(() => startBot(), 3000);
            }
        } else if (connection === 'open') {
            console.log('Bot UPT Puskesmas Anyar Online! ✅');
        }
    });

    sock.ev.on('messages.upsert', async ({ messages, type }) => {
        if (type !== 'notify') return;

        const msg = messages[0];
        if (!msg || !msg.message || msg.key.fromMe) return;

        const from = msg.key.remoteJid;
        // Abaikan grup, status, dan broadcast
        if (!from || from.endsWith('@g.us') || from.endsWith('@broadcast')) return;

        const teks = (msg.message.conversation || msg.message.extendedTextMessage?.text || '')
            .toLowerCase()
            .trim();

        const balas = async (text) => { await sock.sendMessage(from, { text }); };

        try {
            // Perintah menu (kata atau angka)
            const perintah = ANGKA[teks] || teks;

            if (BALASAN[perintah]) {
                // Boleh satu teks atau beberapa teks berurutan
                for (const isi of [].concat(BALASAN[perintah])) {
                    await balas(isi);
                }
            } else {
                // Semua chat lain (sapaan, pertanyaan, gambar, stiker, dll) -> sambutan + menu
                await balas(buatSambutan(teks));
            }
        } catch (e) {
            console.log('Gagal membalas:', e.message);
        }
    });
}
startBot();
