// Biar Render gratis tidak error "No open ports"
const http = require('http');
const PORT = process.env.PORT || 3000;
http.createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/plain' });
  res.end('Bot UPT Puskesmas Anyar Online!');
}).listen(PORT, () => console.log('Server dummy jalan di port ' + PORT));
const { default: makeWASocket, useMultiFileAuthState, DisconnectReason } = require('@whiskeysockets/baileys');
const pino = require('pino');

async function startBot() {
    const { state, saveCreds } = await useMultiFileAuthState('auth');
    
    const sock = makeWASocket({
        logger: pino({ level: 'silent' }),
        auth: state,
        browser: ['UPT Puskesmas Anyar', 'Chrome', '1.0']
    });

       // PAIRING CODE - tunggu koneksi dulu baru minta kode
    let sudahMintaKode = false;
    sock.ev.on('connection.update', async (update) => {
        const { connection } = update;
        if (connection === 'connecting' && !sock.authState.creds.registered && !sudahMintaKode) {
            sudahMintaKode = true;
            const nomorHP = '6285172061331';
            // Tunggu 5 detik biar koneksi stabil
            await new Promise(r => setTimeout(r, 5000));
            try {
                const code = await sock.requestPairingCode(nomorHP);
                console.log('=================================');
                console.log('KODE PAIRING KAMU: ' + code);
                console.log('Masukkan kode ini di WA > Perangkat Tertaut > Tautkan dengan Nomor Telepon');
                console.log('=================================');
            } catch (e) {
                console.log('Gagal minta pairing code, coba redeploy lagi:', e.message);
                sudahMintaKode = false;
            }
        }
    });

    sock.ev.on('creds.update', saveCreds);

    sock.ev.on('connection.update', (update) => {
        const { connection, lastDisconnect } = update;
        if (connection === 'close') {
            const shouldReconnect = lastDisconnect?.error?.output?.statusCode !== DisconnectReason.loggedOut;
            console.log('Koneksi putus, reconnect...', shouldReconnect);
            if (shouldReconnect) startBot();
        } else if (connection === 'open') {
            console.log('Bot UPT Puskesmas Anyar Online! ✅');
        }
    });

    sock.ev.on('messages.upsert', async ({ messages }) => {
        const msg = messages[0];
        if (!msg.message || msg.key.fromMe) return;
        const from = msg.key.remoteJid;
        const teks = (msg.message.conversation || msg.message.extendedTextMessage?.text || '').toLowerCase().trim();
        const balas = async (text) => { await sock.sendMessage(from, { text }); };

        if (['halo','hai','p','assalamualaikum','selamat pagi','selamat siang','selamat sore'].includes(teks)) {
            await balas(`Halo kak 👋 Selamat datang di *UPT Puskesmas Anyar*\n\nKetik *MENU* untuk lihat layanan, tarif & jam pelayanan.\nKetik *JAM* untuk lihat jam buka pelayanan.`);
        }
        else if (teks === 'menu') {
            await balas(`*MENU UPT PUSKESMAS ANYAR*\n\nKetik:\n1. *JALAN* - Rawat Jalan\n2. *INAP* - Rawat Inap\n3. *DARURAT* - Rawat Darurat\n4. *GIGI* - Gigi & Mulut\n5. *BIDAN* - Kebidanan & KB\n6. *LAB* - Laboratorium\n7. *KHITAN* - Tindakan Medik\n8. *AMBULANCE* - Tarif Ambulance\n9. *LAIN* - Layanan Lain\n10. *JAM* - Jam Pelayanan\n11. *ADMIN* - Chat Admin\n\nTarif sesuai Perda Kab. Serang No.7 Tahun 2023`);
        }
        else if (teks === 'jalan') {
            await balas(`*RAWAT JALAN - UPT PUSKESMAS ANYAR*\n\n- Pemeriksaan Umum : Rp 15.000\n- Keuring Pelajar / Umum : Rp 15.000\n- Buta Warna : Rp 10.000\n- Ijin Mengemudi (SIM) : Rp 25.000\n- Calon Pengantin /orang : Rp 35.000\n- Persyaratan PNS : Rp 55.000\n- Haji Dasar : Rp 40.000\n- Haji Lanjutan : Rp 60.000\n- Psikologi : Rp 40.000\n- Tumbuh Kembang : Rp 20.000\n- Visum et Repertum : Rp 100.000\n- Telemedicine : Rp 40.000\n\nPendaftaran : Senin - Sabtu 07.30 - 11.30`);
        }
        else if (teks === 'inap') {
            await balas(`*RAWAT INAP*\n\n- Paket Rawat Inap /hari : Rp 200.000\n- Ruang Isolasi /hari : Rp 250.000\n- Inkubator /hari : Rp 50.000`);
        }
        else if (teks === 'darurat') {
            await balas(`*RAWAT DARURAT / UGD*\n\n- Pemeriksaan Darurat (2 jam pertama) : Rp 50.000\n- Observasi / Stabilisasi /jam : Rp 25.000\n- Resusitasi RJP/CPR : Rp 100.000\n\n*UGD BUKA 24 JAM*`);
        }
        else if (teks === 'gigi') {
            await balas(`*GIGI & MULUT*\n\n- Cabut Gigi Susu : Rp 40.000\n- Cabut Gigi Susu Penyulit : Rp 50.000\n- Cabut Gigi : Rp 60.000\n- Cabut Gigi Penyulit : Rp 80.000\n- Scaling Ringan : Rp 35.000\n- Scaling Sedang : Rp 45.000\n- Scaling Berat : Rp 50.000\n- Tambal Glassiomer : Rp 50.000 - 70.000\n- Tambal Composite : Rp 150.000 - 175.000\n- Tambal Sementara : Rp 15.000\n\nJam Pelayanan Gigi : Senin - Sabtu 08.00 - 12.00`);
        }
        else if (teks === 'bidan') {
            await balas(`*KEBIDANAN & KB*\n\n- Persalinan Dokter : Rp 1.000.000\n- Persalinan Bidan : Rp 800.000\n- Persalinan Penyulit 2 hari : Rp 1.250.000\n- Persalinan Penyulit 3 hari : Rp 1.500.000\n- Pasang / Lepas Implan : Rp 105.000\n- Pasang / Lepas IUD : Rp 105.000\n- Suntik KB : Rp 20.000\n- Kontrol IUD : Rp 30.000\n- IVA Test : Rp 25.000\n- Vasektomi / Tubektomi : Rp 370.000\n\n*Persalinan BUKA 24 JAM*`);
        }
        else if (teks === 'lab') {
            await balas(`*LABORATORIUM*\n\n- Darah Rutin : Rp 40.000\n- Darah Lengkap : Rp 60.000\n- Hemoglobin : Rp 20.000\n- Golongan Darah : Rp 15.000\n- Gula Darah : Rp 20.000\n- Cholesterol : Rp 35.000\n- Asam Urat / Ureum / Creatinin : Rp 25.000\n- Urine Rutin : Rp 30.000\n- Tes Kehamilan : Rp 21.000\n- Widal : Rp 60.000\n- USG Abdomen : Rp 100.000\n- USG Kandungan : Rp 60.000\n- EKG : Rp 60.000`);
        }
        else if (teks === 'khitan') {
            await balas(`*TINDAKAN MEDIK*\n\n- Jahit Luka : Rp 10.000\n- Tindik Telinga Manual : Rp 30.000\n- Tindik Alat : Rp 100.000\n- Khitan Non Cauter : Rp 400.000\n- Khitan Cauter : Rp 500.000\n- Khitan Smart Clamp : Rp 800.000\n- Nebulizer : Rp 50.000\n- Akupuntur : Rp 60.000\n- Bekam : Rp 50.000\n- Massage Bumil / Baby SPA : Rp 50.000`);
        }
        else if (teks === 'ambulance') {
            await balas(`*AMBULANCE*\n\n- Pemakaian s/d 5 km : Rp 50.000\n- Tambahan >5 km /km : Rp 15.000\n- Rujukan Dalam Provinsi s/d 10km : Rp 50.000\n- Rujukan 11-20km : Rp 75.000\n- Rujukan >20km : Rp 150.000\n- Luar Provinsi : Rp 350.000`);
        }
        else if (teks === 'lain') {
            await balas(`*LAYANAN LAIN*\n\n- Home Care /petugas : Rp 50.000\n- Vaksin Hepatitis B : Rp 600.000\n- Vaksin CA Servik : Rp 3.000.000\n- Vaksin Tifoid : Rp 300.000\n- Vaksin MMR : Rp 100.000\n- Fogging Mandiri 40 Rumah : Rp 1.600.000`);
        }
        else if (teks === 'jam') {
            await balas(`*JAM PELAYANAN UPT PUSKESMAS ANYAR*\n\n- Pendaftaran Rawat Jalan\n  Senin - Sabtu : 07.30 - 11.30\n\n- Ruang Pelayanan Umum\n  Senin - Sabtu : 08.00 - 12.00\n\n- Ruang Pelayanan KIA\n  Senin - Sabtu : 08.00 - 12.00\n\n- Ruang Pelayanan KB\n  Senin - Sabtu : 08.00 - 12.00\n\n- Ruang Pelayanan MTBS / Anak\n  Senin - Sabtu : 08.00 - 12.00\n\n- Ruang Pelayanan Imunisasi\n  Kamis : 08.00 - 12.00\n\n- Ruang Pelayanan Gigi\n  Senin - Sabtu : 08.00 - 12.00\n\n- UGD & Persalinan\n  *BUKA 24 JAM*\n\nDiluar jam diatas, silahkan ke UGD untuk keadaan darurat.`);
        }
        else if (teks === 'admin') {
            await balas(`Silahkan chat admin *UPT Puskesmas Anyar* ya kak 👇\nwa.me/6285172061331\n\nAtau langsung klik link diatas.`);
        }
    });
}
startBot();
