// Lucid Dream VR - Local Server
// Node.js 標準モジュールのみで動作（npm install 不要）

const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');

const PORT = process.env.PORT || 8080;
const PUBLIC_DIR = __dirname;

const MIME_TYPES = {
    '.html': 'text/html; charset=UTF-8',
    '.js': 'application/javascript; charset=UTF-8',
    '.css': 'text/css; charset=UTF-8',
    '.json': 'application/json; charset=UTF-8',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.gif': 'image/gif',
    '.svg': 'image/svg+xml',
    '.ico': 'image/x-icon',
    '.wav': 'audio/wav',
    '.mp3': 'audio/mpeg',
    '.glsl': 'text/plain',
};

function getLocalIpAddresses() {
    const interfaces = os.networkInterfaces();
    const addresses = [];
    for (const name of Object.keys(interfaces)) {
        for (const iface of interfaces[name]) {
            if (iface.family === 'IPv4' && !iface.internal) {
                addresses.push(iface.address);
            }
        }
    }
    return addresses;
}

const server = http.createServer((req, res) => {
    let filePath = path.join(PUBLIC_DIR, req.url === '/' ? 'index.html' : req.url.split('?')[0]);
    const ext = path.extname(filePath).toLowerCase();

    // 安全対策
    if (!filePath.startsWith(PUBLIC_DIR)) {
        res.writeHead(403);
        res.end('Forbidden');
        return;
    }

    fs.stat(filePath, (err, stats) => {
        if (err || !stats.isFile()) {
            res.writeHead(404, { 'Content-Type': 'text/plain; charset=UTF-8' });
            res.end('404 Not Found');
            return;
        }

        const mime = MIME_TYPES[ext] || 'application/octet-stream';
        res.writeHead(200, {
            'Content-Type': mime,
            'Cache-Control': 'no-cache',
            'Access-Control-Allow-Origin': '*'
        });

        const stream = fs.createReadStream(filePath);
        stream.pipe(res);
    });
});

server.listen(PORT, '0.0.0.0', () => {
    const ips = getLocalIpAddresses();
    console.log('=====================================================');
    console.log('  🌌 LUCID DREAM VR (明晰夢VR) サーバーが起動しました');
    console.log('=====================================================');
    console.log(`\n[PCブラウザで体験する場合]`);
    console.log(`  -> http://localhost:${PORT}`);
    console.log(`  -> http://127.0.0.1:${PORT}`);
    
    if (ips.length > 0) {
        console.log(`\n[同一Wi-Fi内のスマホ・Meta Quest等からアクセスする場合]`);
        ips.forEach(ip => {
            console.log(`  -> http://${ip}:${PORT}`);
        });
        console.log(`\n※ Meta Quest等のヘッドセットでWebXR(VRモード)を使用する場合、`);
        console.log(`   Meta Quest Browser の chrome://flags 等で "Insecure origins treated as secure" に`);
        console.log(`   上記のアドレス (例: http://${ips[0]}:${PORT}) を登録するか、`);
        console.log(`   PCとQuestをUSB接続して adb reverse tcp:${PORT} tcp:${PORT} で`);
        console.log(`   Quest内ブラウザから http://localhost:${PORT} を開くと完全動作します。`);
    }
    console.log('=====================================================\n');
});
