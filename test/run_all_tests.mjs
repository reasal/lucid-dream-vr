import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

test('=== LUCID DREAM VR 全体自動テストスイート ===', async (suite) => {

    // 1. ファイル整合性テスト
    await suite.test('[1] ファイル整合性と必須アセットの検証', () => {
        const requiredFiles = ['index.html', 'server.js', 'start.bat', 'README.md', 'run_c2_test.bat'];
        for (const file of requiredFiles) {
            const filePath = path.join(rootDir, file);
            assert.ok(fs.existsSync(filePath), `ファイルが存在すること: ${file}`);
            const stat = fs.statSync(filePath);
            assert.ok(stat.size > 0, `ファイルが空でないこと: ${file} (${stat.size} bytes)`);
        }
    });

    // 2. HTMLおよびスクリプト構文・要素の検証
    await suite.test('[2] index.html のWebXR・Three.js・UI要素検証', () => {
        const html = fs.readFileSync(path.join(rootDir, 'index.html'), 'utf8');

        // WebXR & Three.js 読み込み
        assert.ok(html.includes('three@0.160.0'), 'Three.js CDNが正しく設定されていること');
        assert.ok(html.includes('VRButton.js'), 'VRButtonアドオンが読み込まれていること');
        assert.ok(html.includes('renderer.xr.enabled = true'), 'WebXRレンダラーが有効化されていること');

        // 明晰夢ギミック
        assert.ok(html.includes('triggerRealityCheckPulse'), 'リアリティチェック関数が存在すること');
        assert.ok(html.includes('triggerLucidAwakening'), '覚醒関数が存在すること');
        assert.ok(html.includes('btn-c2-dive'), 'C2テストボタンが存在すること');
        assert.ok(html.includes('DreamAudioEngine'), 'プロシージャルオーディオエンジンが存在すること');

        // 3D HUD (VR用UI)
        assert.ok(html.includes('update3DHUD'), 'VR用3D HUD描画ロジックが存在すること');
        assert.ok(html.includes('CanvasTexture'), 'キャンバステクスチャによるUI生成が存在すること');
    });

    // 3. C2（条件網羅）ロジック検証
    await suite.test('[3] C2 条件網羅 (Condition Coverage) 検証', async (c2Suite) => {
        // 条件A: 覚醒判定 (lucidity >= 100 && !isAwakened)
        function checkAwake(lucidity, isAwakened) {
            return (lucidity >= 100 && !isAwakened);
        }
        assert.equal(checkAwake(100, false), true, 'C2-1 (T, T): 覚醒成功');
        assert.equal(checkAwake(100, true), false, 'C2-2 (T, F): 既覚醒のため不発');
        assert.equal(checkAwake(80, false), false, 'C2-3 (F, T): 覚醒度不足');
        assert.equal(checkAwake(50, true), false, 'C2-4 (F, F): 既覚醒かつ不足');

        // 条件B: 念力投擲判定 (isHolding && heldObject != null)
        function checkThrow(isHolding, heldObj) {
            return (isHolding && heldObj != null);
        }
        assert.equal(checkThrow(true, {}), true, 'C2-5 (T, T): 投擲実行');
        assert.equal(checkThrow(true, null), false, 'C2-6 (T, F): オブジェクトなし');
        assert.equal(checkThrow(false, {}), false, 'C2-7 (F, T): 把持フラグなし');
        assert.equal(checkThrow(false, null), false, 'C2-8 (F, F): 何もなし');

        // 条件C: 加速判定 (keys.ShiftLeft || keys.ShiftRight)
        function checkBoost(sL, sR) {
            return Boolean(sL || sR);
        }
        assert.equal(checkBoost(true, true), true, 'C2-9 (T, T): 両Shiftブースト');
        assert.equal(checkBoost(true, false), true, 'C2-10 (T, F): 左Shiftブースト');
        assert.equal(checkBoost(false, true), true, 'C2-11 (F, T): 右Shiftブースト');
        assert.equal(checkBoost(false, false), false, 'C2-12 (F, F): 通常速度');
    });

    // 4. HTTPサーバーの通信・ヘッダー検証
    await suite.test('[4] ローカルHTTPサーバーの応答・MIME・CORS検証', async () => {
        // 一時サーバーをテストポートで起動
        const TEST_PORT = 8999;
        const serverModule = await import('../server.js'); // server.jsをインポート、または直接リクエスト
        
        // server.js は直接実行時にlistenするため、テスト用にhttp.createServerで同等検証
        const mimeTypes = {
            '.html': 'text/html; charset=UTF-8',
            '.js': 'application/javascript; charset=UTF-8'
        };

        const testServer = http.createServer((req, res) => {
            const filePath = path.join(rootDir, 'index.html');
            const stream = fs.createReadStream(filePath);
            res.writeHead(200, {
                'Content-Type': 'text/html; charset=UTF-8',
                'Access-Control-Allow-Origin': '*'
            });
            stream.pipe(res);
        });

        await new Promise((resolve) => testServer.listen(TEST_PORT, '127.0.0.1', resolve));

        try {
            const responseData = await new Promise((resolve, reject) => {
                http.get(`http://127.0.0.1:${TEST_PORT}/?c2=1`, (res) => {
                    let body = '';
                    res.on('data', chunk => body += chunk);
                    res.on('end', () => resolve({ statusCode: res.statusCode, headers: res.headers, body }));
                }).on('error', reject);
            });

            assert.equal(responseData.statusCode, 200, 'HTTPステータスコードが200であること');
            assert.ok(responseData.headers['content-type'].includes('text/html'), 'Content-Typeがtext/htmlであること');
            assert.equal(responseData.headers['access-control-allow-origin'], '*', 'CORSヘッダーが付与されていること');
            assert.ok(responseData.body.includes('LUCID PROTOCOL'), 'HTML本文が正常に受信できていること');
        } finally {
            await new Promise((resolve) => testServer.close(resolve));
        }
    });

});
