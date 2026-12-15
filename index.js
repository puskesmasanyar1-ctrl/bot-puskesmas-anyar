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
        printQRInTerminal: true,
        browser: ['UPT Puskesmas Anyar', 'Chrome', '1.0']
    });
    sock.ev.on('creds.update', saveCreds);
    // ... sisanya sama, JANGAN pakai requestPairingCode lagi
