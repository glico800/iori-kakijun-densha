{
// ===== ここを かえると あそびかたが かわる =====
const NEAR = 15;          // かきはじめの 点に どのくらい ちかければ OKか（マスは 109。大きいほど やさしい）
const WIDE = 13;          // 線から どのくらい はなれても OKか（大きいほど やさしい）
const LOOSE = 22;         // 速く書いて 線から ずれた とき、どこまで ゆるすか
const RUN_SPEED = 170;     // でんしゃの はやさ（1びょうに すすむ 長さ）
const HINT_WAIT = 6;      // なにも しないで 何秒たったら ヒントを出すか
const SHAKE = 7;          // まちがえた ときの ゆれの 大きさ（0で ゆれない）
const KIRA = 26;          // 1かく かけた ときの キラキラの 数
const FAST = 3;           // なんもん つづけて まちがえなければ「とっきゅう」に なるか
const WON_SEC = 2.6;      // 苦手クリアの おいわいは 何秒か（さわると とばせる）
const AGAIN = 2;          // 間違えた字を、なんもん あとに また出すか
const MIX = 2;            // 出発の れんしゅうに、復習の字を なん文字 まぜるか（字が 多い 駅では 1文字）
const MAX_Q = 7;          // 1ゲームは いちばん 長くて なんもんか
const HARD_N = 3;         // 苦手特訓 1回で なん文字 やるか
const PAPER_DAYS = 14;    // 苦手特訓の 画面に、入力した 日を なん日ぶん 出すか
const HARD_Q = 9;         // 苦手特訓は いちばん 長くて なんもんか
const COMEBACK = [1, 3, 7];   // クリアした字を、なん日あとに もういちど 出すか
const TOO_FAST = 260;     // 復習で、これより 速く書いたら「もう少しゆっくり」と 言う（1びょうに すすむ 長さ）
const CLEAN_WAIT = .75;   // まちがえずに かけた とき、つぎの もんだいまで 何秒か
const FAST_WAIT = .3;     // とっきゅうの とき、つぎの もんだいまで 何秒か
const SLOW_WAIT = 1;      // まちがえた とき、でんしゃが 走りおわってから つぎまで 何秒か
const REST_SEC = 30;      // さわらないで 何秒たったら「あそんだ時間」を 止めるか
const REST_DAYS = 1;      // 何日 おやすみしても「れんぞく」が つづくか
const RUSH_SEC = 60;      // 記録チャレンジは 何秒か
const RUSH_WAIT = .15;    // 記録チャレンジで、つぎの 字まで 何秒か
// 1周するごとに 線路の けしきが かわる。[名前, 地図の 色, れんしゅうの 色, かけた ときの 色, かざり]。ふやしても いい
const WORLDS = [['野原の線路', '#ccd6ad', '#e2eaea', '#e3e9cf', ''], ['夜の線路', '#5b678a', '#5b678a', '#727da0', 'star'], ['海の線路', '#a5ccd3', '#b7d7dc', '#cfe5e3', 'bubble'], ['宇宙の線路', '#5f5677', '#5f5677', '#796f94', 'planet'], ['雪の線路', '#cfdde6', '#cfdde6', '#e0eaf0', 'snow']];
const MARKS = [['少し苦手', 1], ['苦手', 2], ['かなり苦手', 3]];   // 「苦手を入力」で えらべる 強さ（ことば, 段階）。段階が 高いほど ヒントが 多い
const COLORS = ['#dd7a66', '#6f9db8', '#8fae74', '#a68bb3'];   // 1かくめ、2かくめ… の 色
const ROWS = ['あいうえお', 'かきくけこ', 'さしすせそ', 'たちつてと', 'なにぬねの', 'はひふへほ', 'まみむめも', 'やゆよ', 'らりるれろ', 'わをん'];

const $ = id => document.getElementById(id), cv = $('cv'), g = cv.getContext('2d'), stage = $('stage');
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, INK = '#4a423c', TAU = Math.PI * 2, sin = Math.sin, cos = Math.cos;
const ease = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t, lim = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), rnd = (a, b) => a + Math.random() * (b - a);
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };

// ================= 音 =================
let ac, out, mute = false, talking = []; const buf = {};
function audioOn() {
  try {
    if (ac) { if (ac.state !== 'running') ac.resume(); return; }
    ac = new (window.AudioContext || window.webkitAudioContext)();
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}   // マナーモードでも鳴るように
    out = ac.createGain(); out.gain.value = .8; out.connect(ac.destination);
  } catch (e) { ac = null; }
}
// 声は、つかう ときに よみこむ（まとめて よむと おもいので）
const load = n => buf[n] || (buf[n] = VOICE[n] ? new Promise(ok => ac.decodeAudioData(Uint8Array.from(atob(VOICE[n]), c => c.charCodeAt(0)).buffer, ok, () => ok(null))) : Promise.resolve(null));
// ならべた じゅんに しゃべる。まえの 声は とめる
let turn = 0, talkEnd = 0, waiting = false;
const busy = () => !!ac && !mute && (waiting || ac.currentTime < talkEnd);        // いま しゃべっている？
let line = 0;
const after = (...n) => { const me = turn, my = ++line; setTimeout(() => { if (me === turn && my === line) speak(...n); }, busy() ? Math.min(1500, Math.max(0, talkEnd - ac.currentTime) * 1000 + 60) : 0); };   // いまの 声が おわってから しゃべる
const murmur = (...n) => { if (!busy()) speak(...n); };                              // しゃべっている ときは、じゃまを しない
function speak(...names) {
  const me = ++turn; talking.forEach(s => { try { s.stop(); } catch (e) {} }); talking = []; talkEnd = 0; waiting = false; if (!ac || mute) return; waiting = true;
  Promise.all(names.filter(Boolean).map(load)).then(list => { if (me !== turn) return; waiting = false; if (mute) return; let t = ac.currentTime + .01; for (const d of list) { if (!d) continue; const s = ac.createBufferSource(); s.buffer = d; s.connect(out); s.start(t); t += d.duration + .06; talking.push(s); } talkEnd = t - .06; });
}
// good0, good1… の なかから、まえと ちがうものを えらぶ
const lastPick = {};
function any(name) { let n = 0, i; while (VOICE[name + n]) n++; do i = Math.random() * n | 0; while (n > 1 && i === lastPick[name]); lastPick[name] = i; return name + i; }
function tone(type, f0, f1, len, vol, at = 0) { if (!ac || mute) return; const t = ac.currentTime + at, o = ac.createOscillator(), v = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + len); v.gain.setValueAtTime(vol, t); v.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(v); v.connect(out); o.start(t); o.stop(t + len); }
const DO = [523, 587, 659, 784, 880, 1047];
const pin = i => { tone('triangle', DO[i % 6], DO[i % 6], .35, .3); tone('sine', DO[i % 6] * 2, DO[i % 6] * 2, .25, .12); };   // 1かく かけた（ドレミで 上がる）
const goto = () => tone('square', 95, 70, .05, .05);                                                                             // ガタゴト
const pyon = () => tone('sine', 380, 900, .16, .2);
const bubu = () => { for (const at of [0, .13]) { tone('sawtooth', 120, 104, .11, .13, at); tone('sine', 98, 88, .13, .3, at); } };                                   // まちがい（ブブッ。小さめ）
const kira = () => [1568, 2093, 2637].forEach((f, i) => tone('sine', f, f, .22, .09, i * .06));                                      // キラキラ
const fanfare = () => [0, 2, 3, 5].forEach((n, i) => { tone('triangle', DO[n], DO[n], .4, .3, i * .13); tone('sine', DO[n] / 2, DO[n] / 2, .4, .2, i * .13); });
function jaan() {                   // 苦手クリアの ファンファーレ
  [0, 0, 0, 2, 3, 5].forEach((n, i) => { const at = [0, .11, .22, .33, .5, .66][i], len = i > 4 ? 1.1 : .22; for (const [ty, k, v] of [['triangle', 1, .3], ['square', 1, .05], ['sine', .5, .25]]) tone(ty, DO[n] * k, DO[n] * k, len, v, at); });
  for (const f of [523, 659, 784]) tone('triangle', f, f, 1.2, .16, .66); for (let i = 0; i < 10; i++) tone('sine', 1500 + i * 190, 1700 + i * 190, .16, .07, .75 + i * .07); tone('sine', 150, 45, .4, .6, .66);
}
const don = () => { tone('sine', 170, 50, .25, .7); tone('triangle', 1200, 1600, .2, .15, .08); };                                // スタンプ
const poo = () => { for (const f of [440, 554]) tone('triangle', f, f, .55, .16); };                                             // プワーン

// ================= きろく（この タブレットの 中に のこす） =================
// paper: 日ごとの「苦手を入力」で 入れた 字、 st: 駅ごとの ★、 lap: なん周目か、 best: 記録チャレンジの 最高、 days: 日ごとの { sec: あそんだ秒, n: ついた駅の数 }、 ch: 字ごとの { ok, miss, last, w: 苦手か, lv: 苦手の 段階, x: 間違えた もんだいの 数, due: つぎに 復習する とき, r: 復習が なん回 すんだか }
const KEY = 'iori-kakijun-densha';
let save = { st: {}, days: {}, ch: {} };
try { save = Object.assign(save, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) {}
for (const d of Object.values(save.ch)) if (d.w && d.lv === undefined) d.lv = Math.max(1, (d.miss >= 6 ? 3 : d.miss >= 3 ? 2 : 1) - (d.s || 0));      // 前の 形の きろくから ひきつぐ
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) {} };
const dayKey = (off = 0) => { const d = new Date(); d.setHours(12); d.setDate(d.getDate() + off); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
if (!save.paper) { const L = Object.keys(save.ch).filter(c => save.ch[c].w && save.ch[c].last === 0).join(''); save.paper = L ? { [dayKey()]: L } : {}; }      // 日を おぼえる 前に 入力した 字は、今日の ぶんに する
const today = () => save.days[dayKey()] || (save.days[dayKey()] = { sec: 0, n: 0 });
const played = off => !!(save.days[dayKey(off)] && save.days[dayKey(off)].n);
function streak() {             // なん日 れんぞくか。REST_DAYS 日までの おやすみは ゆるす
  let n = played(0) ? 1 : 0, rest = 0;
  for (let d = -1; d > -3000; d--) { if (played(d)) { n++; rest = 0; } else if (++rest > REST_DAYS) break; }
  return n;
}
const pun = s => { if (s < 60) return Math.floor(s) + '秒'; const m = Math.floor(s / 60), h = Math.floor(m / 60), r = m % 60; return h ? h + '時間' + (r ? r + '分' : '') : m + '分'; };

// あそんだ時間を かぞえる。画面を 見ていない とき、ずっと さわらない ときは かぞえない
let lastTouch = -1e9, unsaved = 0;
function countTime(dt) {
  if (document.hidden || ['title', 'log'].includes(screen) || time - lastTouch > REST_SEC) return;
  dt = Math.min(dt, 1); today().sec += dt; if (lesson) lesson.sec += dt; if ((unsaved += dt) > 3) { unsaved = 0; store(); }
}
document.addEventListener('visibilitychange', () => { if (document.hidden) store(); else if (screen === 'home') renderHome(); });
addEventListener('pagehide', store);
addEventListener('pointerdown', () => { lastTouch = time; if (screen !== 'title') audioOn(); }, true);
addEventListener('pointermove', e => { if (e.buttons) lastTouch = time; }, true);

// ================= 駅 =================
// 1ぎょうを「まえ半分」「うしろ半分」「まとめ」の 駅に わける
const STATIONS = ROWS.flatMap((r, i) => {
  const L = [...r], first = L[0] + '行', o = L.length > 3 ? [{ L: L.slice(0, 3) }, { L: L.slice(3) }] : [{ L }];
  return [...o.map(s => ({ ...s, row: i, name: s.L.join('') })), { L, row: i, rev: true, name: 'まとめ', full: first + 'まとめ' }];
});
const nowSt = () => STATIONS.findIndex((_, i) => !save.st[i]);      // つぎの 駅（ぜんぶ おわったら -1）
const lap = () => save.lap || 1, world = (n = lap()) => WORLDS[(n - 1) % WORLDS.length];
const riders = () => lap() > 1 ? STATIONS.length : Object.keys(save.st).length;                   // のっている どうぶつの 数
const known = () => Object.keys(save.ch).filter(c => save.ch[c].ok);
const chOf = c => save.ch[c] || (save.ch[c] = { ok: 0, miss: 0, last: 0 });
const hard = () => ROWS.join('').split('').filter(c => save.ch[c] && save.ch[c].w);      // 苦手な字
// 苦手の 段階（lv）。3 = かなり苦手：点線と 矢印を ぜんぶ 見せる / 2 = 書きはじめの 番号だけ / 1 = 1画目の 番号だけ / 0 = ヒントなし（これで 書けたら クリア）
// 正しく 書けると 1つ 下がって ヒントが へる。間違えると 上がって ヒントが ふえる
const level = c => { const d = save.ch[c]; return d && d.w ? d.lv : 0; };
const lamps = n => '●'.repeat(n) + '○'.repeat(3 - n);
// 出発の れんしゅうに まぜる 字：苦手な字（よく 間違える じゅん）と、復習の 日が きた字
function reviews(not, n) {
  const old = (a, b) => save.ch[a].last - save.ch[b].last, ok = c => !not.includes(c);        // しばらく 出ていない 字から じゅんばんに
  const bad = hard().filter(ok).sort(old), due = known().filter(c => ok(c) && !save.ch[c].w && save.ch[c].due && save.ch[c].due <= Date.now()).sort(old);
  return [...bad, ...due].slice(0, n);
}
// にがてな 字、しばらく かいていない 字を えらぶ
const weak = (n, not = []) => { const s = c => (save.ch[c].w ? 50 : 0) + save.ch[c].miss * 2 - save.ch[c].ok + (Date.now() - save.ch[c].last) / 864e5; return known().filter(c => !not.includes(c)).sort((a, b) => s(b) - s(a)).slice(0, n); };

// ================= 画面の きりかえ =================
let screen = 'title', time = 0, W = 1, H = 1, dpr = 1;
function show(s) { screen = s; $('bar').classList.remove('last'); for (const id of ['title', 'home', 'les', 'res', 'pick', 'log', 'dojo']) $(id).hidden = id !== s; $('mute').hidden = ['pick', 'log', 'dojo'].includes(s); $('sure').hidden = true; bits = []; resize(); }
function resize() { W = stage.clientWidth; H = stage.clientHeight; dpr = Math.min(devicePixelRatio || 1, 2); cv.width = W * dpr; cv.height = H * dpr; }

function weekHtml(fresh) {      // 日〜土の スタンプ
  const wd = new Date().getDay();
  return `<div class="days">${[...'日月火水木金土'].map((n, i) => { const on = played(i - wd); return `<div class="${on ? 'on' : ''} ${i === wd ? 'now' : ''} ${fresh && i === wd ? 'new' : ''}">${n}<i>${on ? '★' : ''}</i></div>`; }).join('')}</div>`;
}
const fireHtml = () => { const n = streak(); return n ? `<div class="fire"><b>${n}</b>日連続！</div>` : '<div class="fire">今日のスタンプをもらおう</div>'; };

function renderHome() {
  const cur = nowSt(), next = STATIONS[cur];
  $('week').innerHTML = fireHtml() + weekHtml();
  $('start').innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l12.5-7.5z"/></svg><span>出発！<small>${(next ? (lap() > 1 ? lap() + '周目 ' : '次は ') + (next.full || next.name) : `${lap() + 1}周目 ${world(lap() + 1)[0]}へ`)}</small></span>`;
  const h = hard(); $('toRush').innerHTML = `${RUSH_SEC}秒チャレンジ${save.best ? `<small>最高 ${save.best}文字</small>` : ''}`; $('map').style.background = world()[1]; $('toHard').innerHTML = `苦手特訓${h.length ? `<small>${h.length}文字</small>` : ''}`;
  // 線路と 駅。じぐざぐに 下へ すすむ
  const GAP = 142, w = Math.min($('map').clientWidth, 520), X = [.5, .72, .5, .28]; let y = 40, html = '', pts = [], seen = -1;
  STATIONS.forEach((s, i) => {
    if (s.row !== seen) { seen = s.row; html += `<div class="sign" style="top:${y - 12}px">${ROWS[s.row][0]}行</div>`; y += 48; }
    y += GAP / 2; const x = w * X[i % 4], st = save.st[i], c = i === cur ? 'cur' : st ? 'ok' : 'yet';
    pts.push([x, y]); html += `<button type="button" class="st ${c}" data-i="${i}" style="left:${x}px;top:${y}px">${s.name}${st ? `<small>${'★'.repeat(st)}</small>` : ''}</button>`; y += GAP / 2;
  });
  y += 70; pts.push([w / 2, y]); html += `<div class="goal card" style="left:50%;top:${y}px">${cur < 0 ? `${lap()}周達成！` : '終点'}</div>`; y += 90;
  const deco = Array.from({ length: y / 46 | 0 }, (_, i) => dot(world()[4], (i * 197 + 31) % w, i * 46 + 20, i)).join('');
  const d = 'M' + pts.map(([a, b], i) => { if (!i) return a + ' ' + b; const [p, q] = pts[i - 1], m = (q + b) / 2; return `C${p} ${m} ${a} ${m} ${a} ${b}`; }).join('');
  $('map').innerHTML = `<div id="rail" style="height:${y}px"><svg fill="none">${deco}<path d="${d}" stroke="${INK}" stroke-width="17"/><path d="${d}" stroke="#eee4cc" stroke-width="13"/><path d="${d}" stroke="${INK}" stroke-width="27" stroke-dasharray="2 13"/></svg>${html}</div>`;
  $('map').scrollTop = pts[cur < 0 ? pts.length - 1 : cur][1] - $('map').clientHeight / 2;
}
// けしきの かざり 1つ（地図は SVG、れんしゅうの 画面は canvas に おなじ ものを かく）
const STAR = r => Array.from({ length: 10 }, (_, i) => [sin(i * TAU / 10) * (i % 2 ? r * .45 : r), -cos(i * TAU / 10) * (i % 2 ? r * .45 : r)]);
function dot(kind, x, y, i) {
  if (kind === 'star' || (kind === 'planet' && i % 4)) return `<path d="M${STAR(5 + i % 3 * 3).map(([a, b]) => (x + a).toFixed(1) + ' ' + (y + b).toFixed(1)).join('L')}Z" fill="#ecc962"/>`;
  if (kind === 'planet') return `<circle cx="${x}" cy="${y}" r="15" fill="${COLORS[i / 4 % 4 | 0]}" stroke="${INK}" stroke-width="2"/><ellipse cx="${x}" cy="${y}" rx="25" ry="6" stroke="#fffdf6" stroke-width="3" transform="rotate(-18 ${x} ${y})"/>`;
  return kind === 'bubble' ? `<circle cx="${x}" cy="${y}" r="${6 + i % 3 * 5}" stroke="#fffdf6" stroke-width="2.5"/>` : kind === 'snow' ? `<circle cx="${x}" cy="${y}" r="${3 + i % 3 * 2}" fill="#fffdf6"/>` : '';
}
function drawWorld() {
  const w = world(), kind = w[4], t = calm ? 0 : time; g.fillStyle = B.phase === 'run' || B.phase === 'done' ? w[3] : w[2]; g.fillRect(0, 0, W, H); if (!kind) return;
  for (let i = 0; i < 26; i++) {
    const x = (i * 197 + 31) % W, up = kind === 'bubble' ? -28 : kind === 'snow' ? 34 : 0, y = (((i * 131 + 20 + t * up * (1 + i % 3 * .3)) % (H + 40)) + H + 40) % (H + 40) - 20; g.save(); g.translate(x, y); g.beginPath();
    if (kind === 'star' || (kind === 'planet' && i % 4)) { g.globalAlpha = .65 + .35 * sin(t * 2 + i); STAR(5 + i % 3 * 3).forEach(p => g.lineTo(...p)); g.fillStyle = '#ecc962'; g.fill(); }
    else if (kind === 'planet') { g.arc(0, 0, 15, 0, TAU); g.fillStyle = COLORS[i / 4 % 4 | 0]; g.fill(); g.strokeStyle = INK; g.lineWidth = 2; g.stroke(); g.beginPath(); g.ellipse(0, 0, 25, 6, -.3, 0, TAU); g.strokeStyle = '#fffdf6'; g.lineWidth = 3; g.stroke(); }
    else if (kind === 'bubble') { g.arc(0, 0, 6 + i % 3 * 5, 0, TAU); g.strokeStyle = '#fffdf6'; g.lineWidth = 2.5; g.stroke(); }
    else { g.arc(0, 0, 3 + i % 3 * 2, 0, TAU); g.fillStyle = '#fffdf6'; g.fill(); }
    g.restore();
  }
}
function goHome() { lesson = null; show('home'); renderHome(); }
$('map').addEventListener('click', e => { const b = e.target.closest('.st'); if (b && !b.disabled) startStation(+b.dataset.i); });
$('yard').onclick = () => { const n = riders(); poo(); if (n) speak('y' + (Math.random() * n | 0) % PALS.length); };                   // でんしゃを さわると へんじする
$('toHard').onclick = openDojo;
$('toRush').onclick = startRush;
// 全部の 駅に 着いたら、つぎの 周へ。★は 新しく なる。苦手や 時間の 記録、のっている どうぶつは そのまま
$('start').onclick = () => { if (nowSt() < 0) { save.lap = lap() + 1; save.st = {}; store(); } startStation(nowSt()); };

// ================= れんしゅうの ながれ =================
// もんだいの しゅるい  trace: 点と やじるしを 見て なぞる / solo: じぶんで 線の じゅんばんを 思い出す / quiz: つぎは どこから？
let lesson = null, B = null;
const many = c => KANA[c].s.length > 1;
function startStation(i) {
  const s = STATIONS[i], q = (m, a) => a.map(ch => ({ m, ch }));
  const rv = reviews(s.L, s.L.length > 3 ? 1 : MIX), list = [...q('solo', s.rev || lap() > 1 ? shuffle(s.L) : s.L), ...(rv.length ? [] : q('quiz', shuffle(s.L.filter(many)).slice(0, 1)))];
  rv.forEach((ch, k) => list.splice(1 + k * 2, 0, { m: 'solo', ch, rev: true }));       // 復習の字を あいだに はさむ
  begin({ st: i, list });
}
// 記録チャレンジ：RUSH_SEC 秒で なん文字 書けるか。さいしょに 書きはじめたら 時計が うごく。ここでの 間違いは 苦手に 入れない
let bag = [];
function draw1() { if (!bag.length) { const k = known(), ok = k.filter(c => !save.ch[c].w); bag = shuffle(ok.length > 4 ? ok : [...new Set([...k, ...ROWS[0]])]); if (lesson && bag.at(-1) === lesson.list.at(-1).ch) bag.unshift(bag.pop()); } return { m: 'solo', ch: bag.pop() }; }
function startRush() { bag = []; lesson = null; begin({ st: -1, rush: true, told: true, n: 0, left: RUSH_SEC, say: 'rush', list: [draw1(), draw1()] }); }
function startFree(ch) { begin({ free: true, list: [{ m: 'solo', ch }, { m: 'solo', ch }] }); }
// 苦手特訓：苦手な字だけを、ヒントなしで 正しく かけるまで くりかえす。1回は 短く、のこりは つぎの 特訓で
// chosen: えらんだ 字だけを やるとき（1回に HARD_Q 文字まで。のこりは つぎに 先に 出る）
function startHard(chosen) {
  const L = (chosen || hard()).sort((a, b) => chOf(a).last - chOf(b).last).slice(0, chosen ? HARD_Q : HARD_N); if (!L.length) return;
  begin({ st: -1, hard: true, say: 'hard', list: L.map(ch => ({ m: 'solo', ch })) });
}
// なれている 字ばかりなら、さいしょから とっきゅう
const used = c => { const d = save.ch[c]; return d && d.ok >= 3 && d.miss <= d.ok; };
function begin(l) {
  lesson = { at: 0, sec: 0, miss: 0, combo: l.list.every(q => used(q.ch)) ? FAST : 0, best: 0, pal: riders(), ...l }; show('les'); $('demo').hidden = !!lesson.rush; poo();
  ask(lesson.free ? '' : l.say || 'st' + l.st);
  if (ac && !mute) for (const q of l.list) { load('k' + q.ch); load('w' + q.ch); }
}
const fast = () => lesson && (lesson.rush || (lesson.combo >= FAST && !lesson.slow));      // 復習の ときは とっきゅうに しない

function ask(first) {
  const q = lesson.list[lesson.at]; $('bar').firstElementChild.style.width = lesson.at / lesson.list.length * 100 + '%'; $('foot').className = '';
  lesson.slow = q.m !== 'quiz' && !lesson.rush && !!(q.rev || q.n || lesson.hard || (save.ch[q.ch] && save.ch[q.ch].w));      // 復習なら「各駅停車」
  const turnOn = fast() && !lesson.told; if (fast()) lesson.told = true; $('les').classList.toggle('fast', fast()); $('combo').textContent = fast() ? '特急！' + (lesson.combo > FAST ? ' ' + lesson.combo + '連続' : '') : lesson.slow ? (level(q.ch) > 1 ? 'ゆっくり　' : '復習　') + lamps(level(q.ch)) : ''; $('combo').className = lesson.slow ? 'slow' : '';
  setBoard(q.ch, q.m); if (lesson.rush) rushChip();
  const lead = turnOn ? 'fast' : first, cheer = !turnOn && fast() && VOICE['c' + lesson.combo] && 'c' + lesson.combo;
  if (q.m === 'trace') say(`<span>「<b>${q.ch}</b>」を<br>なぞってみよう</span>`);
  if (q.m === 'solo') say(lesson.slow ? `<span>復習「<b>${q.ch}</b>」<br>${['ヒントなしで書いてね', '書いてみよう', 'ゆっくり書いてみよう', 'ヒントを見て書いてね'][level(q.ch)]}</span>` : `<span>「<b>${q.ch}</b>」を<br>書いてみよう</span>`);
  if (q.m === 'quiz') say('<span>次はどこから？</span>');
  B.talk = q.m === 'quiz' ? [any('quiz')] : ['k' + q.ch, any(q.m === 'trace' ? 'nazoru' : level(q.ch) > 1 ? 'slow' : 'hitori')];
  if (fast()) speak(cheer || lead, q.m !== 'quiz' && 'k' + q.ch); else after(lead, ...B.talk);      // とっきゅうの ときは 字の よみだけ
}
function say(html) { const a = $('ask'); a.innerHTML = html; a.classList.remove('pop'); void a.offsetWidth; a.classList.add('pop'); }
function solved() {              // 1もん できた
  const q = lesson.list[lesson.at], c = save.ch[q.ch] || (save.ch[q.ch] = { ok: 0, miss: 0, last: 0 });
  if (lesson.rush) { lesson.n++; c.ok++; c.last = Date.now(); B.clean = true; B.won = false; lesson.combo = B.miss ? 0 : lesson.combo + 1; lesson.list.push(draw1()); const k = lesson.list.at(-1).ch; if (ac && !mute) load('k' + k); store(); rushChip(); if (save.best && lesson.n === save.best + 1) { kira(); party(40); } return; }
  const clean = !B.miss && !B.peek; B.clean = clean; B.won = false;
  if (clean) lesson.combo++; else lesson.combo = 0; lesson.best = Math.max(lesson.best, lesson.combo); lesson.miss += B.miss;
  c.miss += B.miss; c.last = Date.now(); if (q.m !== 'quiz') c.ok++;
  B.from0 = c.w ? c.lv : 0;
  if (!clean && q.m !== 'trace') { c.lv = Math.min(3, (c.w ? c.lv : 0) + (B.miss > 1 || c.x > 1 ? 2 : 1)); c.w = true; c.x = (c.x || 0) + 1; c.due = 0; c.r = 0; }          // 間違えた 字は「苦手」に 入る。何回も 間違える 字は 2つ 上がる
  else if (c.w && q.m === 'solo') { if (c.lv > 0) { c.lv--; B.down = true; } else { c.w = false; c.x = 0; c.r = 0; c.due = Date.now() + COMEBACK[0] * 864e5; B.won = true; lesson.won = (lesson.won || 0) + 1; } }
  else if (c.due && c.due <= Date.now() && q.m === 'solo') { c.r = (c.r || 0) + 1; c.due = COMEBACK[c.r] ? Date.now() + COMEBACK[c.r] * 864e5 : 0; }   // 日を あけて 復習できた
  // 間違えた字は、すこし あとに もういちど 出す。1ゲームが 長くならないように、上限が ある。のこりは つぎの ゲームで
  const L = lesson.list, more = lesson.hard ? c.w && L.length < HARD_Q : !clean && !q.n && !lesson.free && L.length < MAX_Q;
  if (q.m !== 'trace' && more && !L.slice(lesson.at + 1).some(x => x.ch === q.ch && x.m === 'solo')) L.splice(lesson.at + 1 + AGAIN, 0, { m: 'solo', ch: q.ch, n: 1 });
  store(); $('bar').firstElementChild.style.width = (lesson.at + 1) / lesson.list.length * 100 + '%';
}
function rushChip() { $('combo').className = save.best && lesson.n > save.best ? 'rec' : ''; $('combo').textContent = lesson.n + '文字'; $('bar').firstElementChild.style.width = lesson.left / RUSH_SEC * 100 + '%'; }
// 時計を すすめる。のこり 5秒は ピッピッと 鳴る
function rushClock(dt) {
  if (!lesson.on) { if (hand !== null) { lesson.on = true; } return; } if (!$('sure').hidden) return;
  const a = Math.ceil(lesson.left); lesson.left -= dt; $('bar').firstElementChild.style.width = Math.max(0, lesson.left) / RUSH_SEC * 100 + '%'; $('bar').classList.toggle('last', lesson.left < 10);
  if (Math.ceil(lesson.left) < a && lesson.left < 5 && lesson.left > 0) tone('triangle', 880, 880, .09, .2); if (lesson.left <= 0) rushEnd();
}
function rushEnd() {
  const n = lesson.n, old = save.best || 0, rec = n > old, d = today(), firstToday = !d.n; hand = null; if (n) d.n++; if (rec) save.best = n; store(); lesson = null; show('res'); arriveAt = time; newPal = -1;
  $('resBox').className = 'card'; $('resBox').innerHTML = `<h2>${n}文字！</h2><p>${rec && old ? `新記録！　前は${old}文字` : rec ? '最初の記録ができたよ' : n === old && n ? '最高記録と同じ！' : `最高は${old}文字`}</p>`; $('resAgain').hidden = false;
  if (rec) { jaan(); party(90); } else { fanfare(); party(30); } after(rec && old ? 'shin' : any('good')); steps = firstToday && n ? [stampStep] : [];
}
const early = () => !$('resAgain').hidden && time - arriveAt < .8;      // 書いている ゆびが ボタンに 当たっても、すぐには すすまない
$('resAgain').onclick = () => { if (!early()) startRush(); };
function finished() {            // でんしゃが さいごまで 走った
  if (B.phase === 'done') return; B.phase = 'done'; const w = KANA[B.ch].w;
  say(`<span>${B.miss || B.peek ? '書けた！' : 'すごい！'}<br>${w}${B.ch === 'を' ? '' : 'の'}「<b>${B.ch}</b>」${B.mode === 'solo' && level(B.ch) > B.from0 ? '<br><small>次はヒントを増やすね</small>' : ''}</span>`); B.auto = time + SLOW_WAIT; $('next').style.setProperty('--w', SLOW_WAIT + 's'); $('next').classList.add('wait');   // ほうっておいても つぎへ すすむ
}
$('again').onclick = () => { $('next').classList.remove('wait'); setBoard(B.ch, B.mode === 'quiz' ? 'solo' : B.mode); say(`<span>もう一度<br>「<b>${B.ch}</b>」</span>`); speak('k' + B.ch); $('foot').className = ''; };
$('next').onclick = goNext; function goNext() { $('les').classList.remove('won'); $('next').classList.remove('wait'); if (!lesson) return; if (++lesson.at < lesson.list.length) ask(); else arrive(); }
// どうぶつか ふきだしを さわると、もういちど 言ってくれる
for (const id of ['pal', 'ask']) $(id).addEventListener('click', () => { if (B && B.phase !== 'run' && B.phase !== 'done') speak(id === 'pal' && 'y' + lesson.pal % PALS.length, ...B.talk); else if (id === 'pal') speak('y' + lesson.pal % PALS.length); });
// お手本：でんしゃが 正しい じゅんばんで 走って 見せる（見た 字は「苦手」に 入る）
$('demo').onclick = () => { if (!B || B.phase !== 'play' || B.mode === 'quiz') return; hand = null; B.cur = 0; B.p = 0; B.peek = true; B.phase = 'demo'; B.t = 0; B.plan = plan(0); };
$('quit').onclick = () => { $('sure').hidden = false; };
$('stay').onclick = () => { $('sure').hidden = true; if (B && B.auto) B.auto = time + 1; };
$('leave').onclick = () => { $('les').classList.remove('won'); const f = lesson.free; speak(); goHome(); if (f) openPick(); };

// ================= 駅に ついた！ =================
let steps = [];
const stampStep = () => { $('resAgain').hidden = true; $('resBox').innerHTML = `<h2>スタンプゲット！</h2>${fireHtml().replace('class="fire"', 'style="font-size:26px;margin-top:8px"')}${weekHtml(true)}<p>また明日も遊ぼうね</p>`; setTimeout(() => { don(); party(40); }, calm ? 0 : 350); { const n = Math.min(streak(), 31); speak('stamp', n > 1 && 'd' + n, 'mata'); } };
// 1周 おわった おいわい。つぎの 線路の けしきを 見せる
const roundStep = () => { const nx = world(lap() + 1); $('resBox').innerHTML = `<h2>${lap()}周達成！</h2><p>${STATIONS.length}駅、全部まわったよ</p><p class="nx" style="background:${nx[1]}"><span>次は ${nx[0]}</span></p>`; jaan(); party(120); after('shuu'); };
function arrive() {
  if (lesson.free) { fanfare(); goHome(); openPick(); return; }
  const l = lesson, d = today(), firstToday = !d.n, isNew = l.st >= 0 && !save.st[l.st], stars = l.miss < 3 ? 3 : l.miss < 8 ? 2 : 1;
  d.n++; if (l.st >= 0) save.st[l.st] = Math.max(save.st[l.st] || 0, stars); store();
  lesson = null; show('res'); arriveAt = time; newPal = isNew && lap() < 2 ? riders() - 1 : -1; const rest = STATIONS.filter((_, i) => !save.st[i]).length, round = isNew && !rest;
  $('resAgain').hidden = true; $('resBox').className = 'card'; $('resBox').innerHTML = `<div class="stars" aria-label="星${stars}個">${'★'.repeat(stars)}<i>${'★'.repeat(3 - stars)}</i></div><h2>${l.hard ? '特訓完了！' : '駅に着いた！'}</h2><p>${newPal >= 0 ? palName(newPal) + 'が乗ったよ' : isNew && rest ? `あと${rest}駅で${lap()}周` : l.won ? `苦手を${l.won}文字クリア` : 'よくできました'}</p><p>タイム ${pun(l.sec)}${l.best >= FAST ? `　最高${l.best}問連続` : ''}</p>`;
  fanfare(); after(l.hard ? 'hardok' : 'tsuita', newPal >= 0 ? 'a' + newPal % PALS.length : any('good')); party(60);
  steps = [...(round ? [roundStep] : []), ...(firstToday ? [stampStep] : [])];
}
$('resNext').onclick = () => { if (early()) return; const f = steps.shift(); f ? f() : goHome(); };

// ================= じを えらぶ =================
// 「書く字」を えらぶ 画面と、「苦手を入力」の 画面は おなじ 字の 表を つかう。
// 苦手を入力：紙に 書いて 練習したときなど、ゲームの 外で 分かった 苦手な 字を 入れる
let marking = false, mark = 2;   // mark: いま えらんでいる 強さ
function openPick(m = false) { marking = m; show('pick'); speak(m ? 'nyu' : 'pick'); drawPick(); }
function drawPick() {
  const h = hard(); $('pickName').textContent = marking ? '苦手を入力' : '字を選ぶ'; $('levels').hidden = $('pickFoot').hidden = !marking;
  $('pickNote').textContent = marking ? '紙で間違えた字や、苦手な字をタッチ。もう一度タッチすると消えるよ' : '書きたい字をタッチしてね';
  $('levels').innerHTML = MARKS.map(([n, lv]) => `<button type="button" class="h${lv}" data-lv="${lv}" aria-pressed="${lv === mark}">${n}<small>${lamps(lv)}</small></button>`).join('');
  $('pickCount').innerHTML = h.length ? `苦手な字 <b>${h.length}</b>文字` : 'まだ入っていないよ'; $('drill').disabled = !h.length;
  $('grid').innerHTML = ROWS.map((r, i) => [...r].map((c, j) => { const row = r.length < 5 ? j * 2 : j, d = save.ch[c] || {}; return `<button type="button" class="${d.w ? 'hard h' + d.lv : d.ok ? 'ok' : ''}" style="--c:${i + 1};--r:${row + 1}" data-c="${c}">${c}${d.w ? `<small>${lamps(d.lv)}</small>` : ''}</button>`; }).join('')).join('');
}
$('toPick').onclick = () => openPick(); $('toMark').onclick = () => openPick(true); $('drill').onclick = openDojo;

// ================= 苦手特訓：どの 字を やるか えらぶ =================
// 入力した 日ごとの まとまりと、「ゲームで間違えた字など」。まとまりごとでも、1文字ずつ えらんでも できる
let chosen = new Set();
function groups() {
  const days = Object.keys(save.paper).filter(k => save.paper[k]).sort().reverse().slice(0, PAPER_DAYS), seen = days.map(k => save.paper[k]).join(''), rest = hard().filter(c => !seen.includes(c));
  const G = days.map(k => ({ name: (k === dayKey() ? '今日' : k === dayKey(-1) ? '昨日' : `${+k.slice(5, 7)}/${+k.slice(8)} に`) + '入力した字', L: [...save.paper[k]] }));
  return rest.length ? [...G, { name: G.length ? 'ほかの苦手な字' : '苦手な字', L: rest }] : G;
}
function openDojo() { if (!groups().length) { openPick(true); return; } chosen = new Set(); show('dojo'); drawDojo(); $('dojoBox').scrollTop = 0; }
function drawDojo() {
  $('dojoBox').innerHTML = groups().map((G, i) => `<div class="card"><h3>${G.name}</h3><div class="chips">${G.L.map(c => { const d = chOf(c); return `<button type="button" data-c="${c}" class="${d.w ? 'h' + d.lv : 'done'}" aria-pressed="${chosen.has(c)}">${c}<small>${d.w ? lamps(d.lv) : 'クリア'}</small></button>`; }).join('')}</div><button type="button" class="all" data-g="${i}">この${G.L.length}文字を特訓</button></div>`).join('');
  const n = chosen.size; $('dojoGo').textContent = n ? `選んだ${n}文字を特訓` : 'おまかせで特訓'; $('dojoGo').disabled = !n && !hard().length;
}
$('dojoBox').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; if (b.dataset.g) { startHard(groups()[b.dataset.g].L); return; }
  const c = b.dataset.c; if (!chosen.delete(c)) chosen.add(c); tone('triangle', chosen.has(c) ? 700 : 500, chosen.has(c) ? 900 : 400, .12, .25); drawDojo();
});
$('dojoGo').onclick = () => startHard(chosen.size ? [...chosen] : null);

$('levels').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; mark = +b.dataset.lv; tone('triangle', 600, 700, .1, .2); drawPick(); });
$('grid').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; if (!marking) { startFree(b.dataset.c); return; }
  const d = chOf(b.dataset.c); const k = dayKey(), c = b.dataset.c; save.paper[k] = (save.paper[k] || '').replace(c, '');      // 入れた 日も おぼえる
  if (d.w && d.lv === mark) d.w = false; else { save.paper[k] += c; d.w = true; d.lv = mark; d.last = 0; d.due = 0; d.r = 0; }      // last を 0 に すると、つぎの 練習で さきに 出る
  store(); tone('triangle', d.w ? 700 : 500, d.w ? 900 : 400, .12, .25); drawPick();
});
document.querySelectorAll('.back').forEach(b => b.onclick = goHome);

// ================= きろくを 見る =================
let weekOff = 0;
function openLog() {
  show('log'); const all = Object.values(save.days), total = all.reduce((a, d) => a + d.sec, 0), first = Object.keys(save.days).filter(k => save.days[k].sec >= 1).sort()[0] || dayKey(), wd = new Date().getDay();
  const days = [0, 1, 2, 3, 4, 5, 6].map(i => { const off = i - wd + weekOff * 7, k = dayKey(off); return { off, k, sec: (save.days[k] || { sec: 0 }).sec, md: `${+k.slice(5, 7)}/${+k.slice(8)}` }; });
  const top = Math.max(300, ...days.map(d => d.sec)), sum = days.reduce((a, d) => a + d.sec, 0), bad = hard(), often = Object.keys(save.ch).filter(c => save.ch[c].miss).sort((a, b) => save.ch[b].miss - save.ch[a].miss).slice(0, 10);   // クリアしても、間違えた回数は のこる
  $('logBox').innerHTML = `<div class="nums">${[['今日', pun(today().sec)], ['合計', pun(total)], ['連続', streak() + '日'], ['書けた字', known().length + ' / 46']].map(([a, b]) => `<div class="card">${a}<b>${b}</b></div>`).join('')}</div>
    <div class="card"><div class="wk"><button type="button" id="wkP" ${days[0].k <= first ? 'disabled' : ''}>前の週</button><span>${days[0].md}〜${days[6].md}　${pun(sum)}</span><button type="button" id="wkN" ${weekOff >= 0 ? 'disabled' : ''}>次の週</button></div>
    <div class="bars">${days.map((d, i) => `<div class="${d.sec < 1 ? 'none' : ''} ${d.off === 0 ? 'now' : ''}">${d.sec < 1 ? '' : pun(d.sec)}<i style="height:${d.sec / top * 72}%"></i>${'日月火水木金土'[i]}<br>${d.md}</div>`).join('')}</div></div>
    ${bad.length ? `<div class="card">苦手な字　<span style="font-size:32px;letter-spacing:.2em;color:var(--red)">${bad.map(c => `${c}<small style="font-size:14px;letter-spacing:0;color:var(--ink)">${lamps(level(c))}</small>`).join(' ')}</span></div>` : ''}
    ${often.length ? `<div class="card">これまでに間違えた回数　${often.map(c => `<span style="white-space:nowrap;margin-right:14px"><b style="font-size:26px;font-weight:600">${c}</b> ${save.ch[c].miss}回</span>`).join('')}</div>` : ''}
    <p class="note">${REST_SEC}秒さわらないと、時間は止まります。記録は、このタブレットの、このブラウザの中だけに残ります。</p>`;
  $('wkP').onclick = () => { weekOff--; openLog(); }; $('wkN').onclick = () => { weekOff++; openLog(); };
}
$('toLog').onclick = () => { weekOff = 0; openLog(); };

$('go').onclick = () => { audioOn(); lastTouch = time; poo(); goHome(); const h = new Date().getHours(); speak(h < 4 || h > 17 ? 'hi2' : h < 11 ? 'hi0' : 'hi1', 'go'); };
$('mute').onclick = () => { mute = !mute; $('mute').setAttribute('aria-pressed', mute); $('mute').setAttribute('aria-label', mute ? '音を出す' : '音を消す'); if (mute) speak(); };

// ================= 字の マス =================
// 線の データを、1ずつの 点の ならびに かえる
const cache = {};
function strokes(ch) {
  return cache[ch] || (cache[ch] = KANA[ch].s.map(d => { const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', d); const L = p.getTotalLength(), n = Math.max(2, Math.round(L)), a = []; for (let i = 0; i <= n; i++) { const q = p.getPointAtLength(L * i / n); a.push([q.x, q.y]); } return a; }));
}
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
function setBoard(ch, mode) {
  const s = strokes(ch); miss = null; B = { ch, mode, s, cur: 0, p: 0, miss: 0, phase: 'play', t: 0, idle: 0, lv: mode === 'solo' ? level(ch) : 0, hint: mode === 'trace' || (mode === 'solo' && level(ch) > 2), wob: 0, finger: null };
  if (mode === 'quiz') {           // とちゅうまで かいてある。のこりの かきはじめ と、線の おわりを こうほに する
    const k = Math.random() * (s.length - 1) | 0; B.cur = k; B.opt = [];
    for (const o of [{ q: s[k][0], ok: true }, ...s.slice(k + 1).map(a => ({ q: a[0] })), { q: s[k].at(-1) }]) if (B.opt.every(x => dist(x.q, o.q) > 19)) B.opt.push(o);
    B.opt = B.opt.slice(0, 4);
  }
}
// でんしゃが 走る よてい表。from かくめから さいごまで。線と 線の あいだは ピョンと とぶ
function plan(from) { let t = 0; const a = []; for (let i = from; i < B.s.length; i++) { if (i > from) { a.push({ hop: i, t0: t, t1: t += .3 }); } a.push({ i, t0: t, t1: t += (B.s[i].length - 1) / RUN_SPEED + .12 }); } return { a, end: t }; }
function onPlan(pl, t) {
  const e = pl.a.find(e => t < e.t1) || pl.a.at(-1), k = lim((t - e.t0) / (e.t1 - e.t0));
  if (e.hop) { const a = B.s[e.hop - 1].at(-1), b = B.s[e.hop][0]; return { i: e.hop, p: 0, x: mix(a[0], b[0], k), y: mix(a[1], b[1], k) - sin(k * Math.PI) * 12, hop: true }; }
  const p = k * (B.s[e.i].length - 1), q = B.s[e.i][Math.round(p)]; return { i: e.i, p, x: q[0], y: q[1] };
}

// ---- ゆびの うごき ----
let hand = null;                  // いま かいている ゆび（手のひらが さわっても だいじょうぶな ように 1本だけ 見る）
let box0 = { x: 0, y: 0, s: 1 };  // マスの 場所と 大きさ
const toCell = e => { const r = stage.getBoundingClientRect(); return [(e.clientX - r.left - box0.x) / box0.s, (e.clientY - r.top - box0.y) / box0.s]; };
$('les').addEventListener('pointerdown', e => {
  if (e.target.closest('button') || !B) return; const q = toCell(e);
  if (B.phase === 'demo') { B.phase = 'play'; B.idle = 0; }        // おてほんは さわると とばせる
  if (B.wonAt && B.phase === 'done' && time - B.wonAt > .6) { goNext(); return; }                 // おいわいは さわると とばせる
  if (B.phase !== 'play' || hand !== null) return;
  if (B.mode === 'quiz') { choose(q); return; }
  const s = B.s[B.cur], here = s[Math.floor(B.p)], end = s.at(-1);
  if (B.p > 0) {                    // とちゅうで ゆびが はなれても、のこりの 線の ちかくなら どこからでも つづけられる
    let k = -1, m = NEAR + 7; for (let i = Math.max(0, Math.floor(B.p) - 12); i <= Math.min(s.length - 1, B.p + 30); i++) { const d = dist(q, s[i]); if (d < m) { m = d; k = i; } }
    if (k >= 0) { hand = e.pointerId; B.finger = q; B.from = q; B.raw = null; B.gap = 0; B.t0 = 0; B.p = Math.max(B.p, k); } return;
  }                        // とちゅうから つづける
  const d = dist(q, s[0]), other = B.s.slice(B.cur + 1).reduce((m, a) => Math.min(m, dist(q, a[0])), 99);
  if ((d < NEAR && !(other < 9 && other < d * .6)) || (d < LOOSE && d < other && d < dist(q, end))) {   // すこし ずれて 書きはじめても OK
    B.raw = [q]; B.gap = 0; B.t0 = performance.now(); hand = e.pointerId; B.finger = q; B.from = q; if (!fast()) murmur('n' + (B.cur + 1)); }
  else if (other < NEAR) { miss = { id: e.pointerId, pts: [q] }; oops('are', 'あれれ？<br>順番が違うよ'); }
  else if (dist(q, end) < NEAR) { miss = { id: e.pointerId, pts: [q] }; oops('hantai', '反対だよ<br>こっちから書こう'); }
  else if (q[0] > 0 && q[0] < 109 && q[1] > 0 && q[1] < 109) { B.stray = (B.stray || 0) + 1; if (B.stray > 1) B.hint = true; }
});
$('les').addEventListener('pointermove', e => {
  if (miss && e.pointerId === miss.id && !miss.end) { miss.pts.push(toCell(e)); return; }
  if (e.pointerId !== hand || !B || B.phase !== 'play') return;
  const ev = e.getCoalescedEvents ? e.getCoalescedEvents() : []; for (const v of ev.length ? ev : [e]) trace(toCell(v));
});
for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { if (miss && e.pointerId === miss.id && !miss.end) miss.end = time; if (e.pointerId !== hand) return; hand = null; if (!B) return; if (B.phase === 'play' && B.mode !== 'quiz' && B.finger && (B.p > enough(B.s[B.cur]) || (n === 'pointerup' && B.raw && goodShape(B.raw, B.s[B.cur])))) { strokeDone(); return; }   // はやく シュッと かいても OK
  if (B.phase === 'play' && B.p < 3 && B.finger && B.from && dist(B.finger, B.from) > 18) oops('kocchi', 'こっちだよ<br>矢印の方へ'); if (B.p < 3) B.p = 0; B.finger = null; });

function oops(v, text) { if (lesson.combo >= FAST) { lesson.told = !!lesson.rush; if (!lesson.rush) $('les').classList.remove('fast'); if (!lesson.rush) $('combo').textContent = ''; } lesson.combo = 0; B.miss++; B.oops = true; B.wob = 1; B.idle = 0; if (B.lv || B.miss % 2 === 0 || v === 'kocchi' || v === 'hantai') B.hint = true; if (B.mode === 'solo' && save.ch[B.ch] && save.ch[B.ch].w) B.lv = Math.max(B.lv, 2); bubu(); shake(); speak(v === 'are' ? any('miss') : v); say(`<span>${text}</span>`); }

// ゆびが 線に そって すすんだら、でんしゃを すすめる。はやく うごかしても とばないように、こまかく くぎる
// まちがえた ときは、画面が すこし ゆれて、うすく 赤くなる。かいた 1本は きえて、つづきから
function shake() { const l = $('les'); l.style.setProperty('--sh', SHAKE + 'px'); cv.style.setProperty('--sh', SHAKE + 'px'); for (const e of [l, cv]) { e.classList.remove('shake'); void e.offsetWidth; e.classList.add('shake'); } }
let miss = null;                                          // まちがえた 線（はいいろで 出て、すぐ きえる）
let clack = 0;
// どこまで 書いたら「さいごまで 書けた」に するか。さいごの 小さい はねは、速く書くと つぶれるので なくても OK
function enough(s) {
  const n = s.length - 1; let tip = n * .78;
  for (let i = Math.max(5, n - 22); i < n - 2; i++) { const a = s[i - 5], b = s[i], c = s[Math.min(n, i + 4)], u = dist(a, b) * dist(b, c); if (u && ((b[0] - a[0]) * (c[0] - b[0]) + (b[1] - a[1]) * (c[1] - b[1])) / u < .2) { tip = Math.min(tip, i - 10); break; } }
  return Math.max(n * .36, tip);
}
// ゆびを はなした とき、1本 まるごとの 形で 見なおす。だいたい 合っていれば「書けた」に する
function goodShape(raw, s) {
  let len = 0; const L = [0]; for (let i = 1; i < raw.length; i++) L.push(len += dist(raw[i - 1], raw[i])); const full = s.length - 1;
  if (raw.length < 2 || len < full * .6 || len > full * 1.5 + 12 || dist(raw.at(-1), s.at(-1)) > LOOSE) return false;
  let sum = 0, j = 1; for (let k = 0; k <= 16; k++) { const t = len * k / 16; while (j < L.length - 1 && L[j] < t) j++; const f = lim((t - L[j - 1]) / (L[j] - L[j - 1] || 1)), d = dist([mix(raw[j - 1][0], raw[j][0], f), mix(raw[j - 1][1], raw[j][1], f)], s[Math.round(full * k / 16)]); if (d > 30) return false; sum += d; }
  return sum / 17 < WIDE;
}
function trace(to) {
  const from = B.finger || to, n = Math.max(1, Math.ceil(dist(from, to) / 2));
  for (let k = 1; k <= n && hand !== null; k++) {
    const q = [mix(from[0], to[0], k / n), mix(from[1], to[1], k / n)], s = B.s[B.cur], a = Math.floor(B.p);
    // gap = さいごに 線に のってから、ゆびが うごいた 長さ。その分だけ 先まで さがすので、角を まるく 書いても おいつける
    B.gap += dist(from, to) / n; let best = Math.min(LOOSE, WIDE + B.gap * .25), at = -1;
    for (let i = a; i <= Math.min(s.length - 1, a + 10 + B.gap * 1.25); i++) { const d = dist(q, s[i]); if (d < best) { best = d; at = i; } }
    if (at > a) { B.p = at; B.gap = Math.max(0, B.gap - (at - a)) * .5; B.idle = 0; if (at - clack > 9 || at < clack) { clack = at; goto(); } }
    if (B.p >= s.length - 1 - Math.min(5, s.length * .2)) { strokeDone(); return; }
  }
  if (B.raw) B.raw.push(to);
  B.finger = to;
}
function strokeDone() {
  // 復習で 速く書きすぎたら、いちどだけ 声を かける（まちがいには しない）
  if (B.lv > 1 && !B.hurry && B.t0 && B.s[B.cur].length > 18 && B.s[B.cur].length / Math.max(.02, (performance.now() - B.t0) / 1000) > TOO_FAST) { B.hurry = true; B.oops = false; say('<span>いいね！<br>もう少しゆっくり</span>'); murmur('speedy'); }
  pin(B.cur); kira(); twinkle(B.s[B.cur]); B.shine = { i: B.cur, t: 0 };
  hand = null; B.finger = null; B.cur++; B.p = 0; B.idle = 0; clack = 0; if (B.mode === 'solo') B.hint = B.lv > 2;
  if (B.cur >= B.s.length) win(0); else if (B.oops) { B.oops = false; say(`<span>そうそう！<br>続きから</span>`); }
}
function win(from) {
  solved(); spark(box0.x + 54 * box0.s, box0.y + 54 * box0.s, calm ? 0 : 26);
  const ding = () => { tone('triangle', 784, 784, .12, .25, .08); tone('triangle', 1047, 1047, .25, .25, .16); };
  if (B.won) { B.phase = 'done'; B.wonAt = time; B.auto = time + WON_SEC; B.pop = 0; $('les').classList.add('won'); jaan(); after('won', 'y' + lesson.pal % PALS.length); return; }
  if (B.clean) {                              // まちがえなかったら、待たずに つぎへ
    B.phase = 'done'; B.auto = time + (lesson.rush ? RUSH_WAIT : fast() ? FAST_WAIT : CLEAN_WAIT); ding();
    if (B.down) { $('combo').textContent = '復習　' + lamps(B.from0 - 1); say(`<span>いいね！<br>${B.from0 > 1 ? 'ヒントが減るよ' : '次はヒントなし！'}</span>`); murmur('down'); } else if (!fast() && !B.hurry) murmur(any('good')); return;
  }
  B.phase = 'run'; B.t = 0; B.plan = plan(from); B.runFrom = from; fanfare(); speak(any(B.miss ? 'ok' : 'good'), 'w' + B.ch); $('foot').className = 'on';   // 走っている とちゅうでも「つぎへ」を おせる
}
function choose(q) {
  const o = B.opt.filter(o => !o.out).sort((a, b) => dist(q, a.q) - dist(q, b.q))[0]; if (!o || dist(q, o.q) > 14) return;
  if (o.ok) { pin(4); kira(); twinkle(B.s[B.cur]); win(B.cur); } else { o.out = true; oops('are', 'あれれ？<br>ほかの丸かな？'); }
}

// ================= 絵の どうぐ（細いペンで かいた 絵本ふう） =================
// どんな 大きさでも 線の 太さが おなじに なるように、SC（いまの 倍率）で わる
let SC = 1, nth = 0;
const PEN = 2.1;                                   // ペンの 太さ
const pen = (k = 1) => { g.lineWidth = PEN * k / SC; g.strokeStyle = INK; };
// 手がきの ゆれ。1びょうに 3回くらい かきかわって、線が ぷるぷるする
const shaky = i => { const n = sin(i * 127.1 + (calm ? 0 : Math.floor(time * 3)) * 31.7) * 43758.5; return (n - Math.floor(n) - .5) * 2; };
function loop(pts, amp = 1) {                      // 点を なめらかに つなぐ（とじた 形）
  const p = pts.map(([x, y]) => [x + shaky(++nth) * amp / SC, y + shaky(++nth) * amp / SC]), m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  g.beginPath(); g.moveTo(...m(p.at(-1), p[0])); p.forEach((q, i) => g.quadraticCurveTo(...q, ...m(q, p[(i + 1) % p.length]))); g.closePath();
}
// 色は 線から すこし はみ出して ぬる
const tint = c => { if (!c) return; g.save(); g.translate(1.6 / SC, 1.3 / SC); g.fillStyle = c; g.fill(); g.restore(); };
const oval = (x, y, a, b, c, line, r = 0) => {
  if (!line) { g.beginPath(); g.ellipse(x, y, Math.max(0, a), Math.max(0, b), r, 0, TAU); if (c) { g.fillStyle = c; g.fill(); } return; }
  const n = 12, P = []; for (let i = 0; i < n; i++) { const t = i / n * TAU, u = cos(t) * a * 1.035, v = sin(t) * b * 1.035; P.push([x + u * cos(r) - v * sin(r), y + u * sin(r) + v * cos(r)]); } loop(P, .9); tint(c); g.stroke();
};
const box = (x, y, w, h, r, c, line) => {
  if (!line) { g.beginPath(); g.roundRect(x, y, w, h, r); if (c) { g.fillStyle = c; g.fill(); } return; }
  const j = () => shaky(++nth) * 1.4 / SC, a = [x + j(), y + j()], b = [x + w + j(), y + j()], d = [x + w + j(), y + h + j()], e = [x + j(), y + h + j()];
  g.beginPath(); g.moveTo(x + w / 2, (a[1] + b[1]) / 2); g.arcTo(...b, ...d, r); g.arcTo(...d, ...e, r); g.arcTo(...e, ...a, r); g.arcTo(...a, ...b, r); g.closePath(); tint(c); g.stroke();
};
const poly = (c, line, ...p) => { g.beginPath(); p.forEach(([x, y]) => g.lineTo(x + shaky(++nth) * .8 / SC, y + shaky(++nth) * .8 / SC)); g.closePath(); if (line) { tint(c); g.stroke(); } else if (c) { g.fillStyle = c; g.fill(); } };
const wire = (...p) => { g.beginPath(); g.moveTo(...p[0]); if (p.length === 3) g.quadraticCurveTo(...p[1], ...p[2]); else p.slice(1).forEach(q => g.lineTo(...q)); g.stroke(); };
const at = (x, y, s, f, rot = 0, flip = 1) => { const old = SC, n = nth; g.save(); g.translate(x, y); g.rotate(rot); g.scale(s * flip, s); SC *= s; nth = 0; g.lineJoin = g.lineCap = 'round'; pen(); f(); g.restore(); SC = old; nth = n; };

// どうぶつ。足もとが (0,0)、頭の てっぺんが -1 くらい。目は ちいさい 点、服を きている
const PALS = [['うさぎ', '#f7f1e6', 'long'], ['くま', '#c2a183', 'round'], ['シャチ', '#5f5e6b', 'orca'], ['ねこ', '#e6bd84', 'point'], ['いぬ', '#eadbc0', 'flop'], ['ぶた', '#ecc3bd', 'pig'], ['かえる', '#afc48b', 'eyes'], ['パンダ', '#f7f3ea', 'panda'], ['ひよこ', '#f0d98a', 'chick'], ['きつね', '#dd9f6c', 'point'], ['ぞう', '#b9c3cb', 'big']];
const WEAR = ['#d98a78', '#8fabbb', '#e3c77c', '#a5b88c', '#b7a3bd'];        // 服の 色
const palName = i => ['', '帽子の', '王様の'][Math.floor(i / PALS.length) % 3] + PALS[i % PALS.length][0];
function pal(i, mood = 'ok', arms = 0) {
  const [, c, k] = PALS[i % PALS.length], hat = Math.floor(i / PALS.length) % 3, dark = k === 'panda' ? '#6b625c' : c, wear = WEAR[(i * 3 + 1) % 5];
  if (k === 'orca') { wire([0, -.14], [0, -.05]); loop([[0, -.07], [.1, -.085], [.2, -.035], [.1, -.01], [0, -.03], [-.1, -.01], [-.2, -.035], [-.1, -.085]], .5); tint(c); g.stroke(); }      // シャチは 足の かわりに しっぽ
  else for (const d of [-1, 1]) { wire([d * .085, -.16], [d * .09, -.03]); oval(d * .115, -.025, .06, .028, k === 'chick' ? '#e0a45c' : dark, true); }                   // 足
  for (const d of [-1, 1]) { g.save(); g.translate(d * .145, -.43); g.rotate(d * mix(-.45, -2.55, arms)); loop([[-.035, -.02], [.035, -.02], [.032, .17], [0, .215], [-.032, .17]], .5); tint(dark); g.stroke(); g.restore(); }   // うで
  const body = [[-.1, -.56], [.1, -.56], [.2, -.3], [.215, -.14], [.1, -.1], [-.1, -.1], [-.215, -.14], [-.2, -.3]]; loop(body, .8); tint(wear); g.stroke();       // 服
  if (i % 3 === 0) for (const y of [-.36, -.28, -.2]) { const w = .15 + (y + .36) * .22; g.save(); g.lineWidth *= .8; wire([-w, y], [0, y + .025], [w, y]); g.restore(); }   // しましま
  if (i % 3 === 1) for (const y of [-.34, -.25, -.17]) oval(0, y, .013, .013, INK);                                                                              // ボタン
  if (i % 3 === 2) box(.02, -.31, .1, .1, .015, '#fffdf6', true);                                                                                              // ポケット
  for (const d of [-1, 1]) {                                                                                                                                 // 耳
    if (k === 'long') { oval(d * .1, -1.03, .055, .2, c, true, d * .12); wire([d * .1, -1.13], [d * .1, -.96]); }
    if (k === 'round' || k === 'panda') oval(d * .2, -.9, .075, .07, dark, true);
    if (k === 'point') poly(c, true, [d * .07, -.9], [d * .21, -1.06], [d * .25, -.8]);
    if (k === 'pig') poly('#dfa59e', true, [d * .1, -.9], [d * .22, -.99], [d * .22, -.82]);
    if (k === 'big') oval(d * .34, -.72, .14, .17, c, true);
  }
  if (k === 'orca') { loop([[-.09, -.88], [-.02, -1.02], [.1, -1.13], [.085, -1], [.12, -.88]], .6); tint(c); g.stroke(); }       // せびれ
  if (k === 'chick') { wire([-.01, -.92], [-.05, -1.01]); wire([.01, -.92], [.04, -1.02]); }
  loop([[0, -.945], [.17, -.92], [.275, -.8], [.29, -.65], [.2, -.53], [0, -.49], [-.2, -.53], [-.29, -.65], [-.275, -.8], [-.17, -.92]], .9); tint(c); g.stroke();   // 頭（おもちみたいな 形）
  if (k === 'orca') { oval(0, -.585, .19, .085, '#fffdf6'); for (const d of [-1, 1]) oval(d * .165, -.775, .062, .036, '#fffdf6', false, d * .45); }      // 白い もよう
  if (k === 'flop') for (const d of [-1, 1]) oval(d * .28, -.72, .06, .15, '#b99470', true, -d * .2);
  if (k === 'eyes') for (const d of [-1, 1]) oval(d * .13, -.93, .07, .065, c, true);
  if (k === 'panda') for (const d of [-1, 1]) oval(d * .115, -.7, .06, .065, dark, false, d * .3);
  for (const d of [-1, 1]) oval(d * .2, -.62, .042, .028, 'rgba(222,130,115,.38)');                                                                             // ほっぺ
  const ey = k === 'eyes' ? -.93 : -.7, e = k === 'panda' || k === 'orca' ? '#fffdf6' : INK, blink = !calm && mood === 'ok' && (time + i * 1.7) % 4.2 < .14;
  for (const d of [-1, 1]) if (blink) { g.save(); g.strokeStyle = e; wire([d * .115 - .02, ey], [d * .115 + .02, ey]); g.restore(); } else oval(d * .115, ey, .0175, .0215, e);   // 目
  if (k === 'big') { loop([[-.045, -.66], [.045, -.66], [.05, -.5], [.13, -.45], [.12, -.4], [0, -.42], [-.045, -.52]], .5); tint(c); g.stroke(); }
  else if (k === 'chick') poly('#e0a45c', true, [-.05, -.65], [.05, -.65], [0, -.6]);
  else {
    if (k === 'pig') { oval(0, -.635, .062, .042, '#dfa59e', true); oval(-.02, -.635, .009, .013, INK); oval(.02, -.635, .009, .013, INK); } else if (k !== 'eyes' && k !== 'orca') oval(0, -.65, .02, .014, INK);
    const y = k === 'pig' ? -.565 : -.595; if (mood === 'eek') wire([-.05, y], [-.025, y - .018], [0, y], [.025, y - .018], [.05, y]); else if (mood === 'yay') { loop([[-.05, y - .01], [.05, y - .01], [.025, y + .045], [-.025, y + .045]], .3); tint('#c9746a'); g.stroke(); } else wire([-.035, y], [0, y + .014], [.035, y]);
  }
  if (mood === 'eek') { loop([[.33, -.93], [.355, -.86], [.33, -.83], [.305, -.86]], .3); tint('#a9c6d3'); g.stroke(); }                                      // あせ
  if (hat === 1) { loop([[-.15, -.9], [-.13, -1.02], [.13, -1.02], [.15, -.9]], .6); tint('#8fabbb'); g.stroke(); wire([-.2, -.91], [.24, -.905]); } if (hat === 2) poly('#ecc962', true, [-.12, -.92], [-.14, -1.08], [-.05, -1], [0, -1.1], [.05, -1], [.14, -1.08], [.12, -.92]);
}
function face(lean = 0) {          // でんしゃの かお（正面）。まんなかが (0,0)、はば1
  g.rotate(lean); box(-.27, .4, .54, .1, .03, '#8d837a', true); box(-.42, -.5, .84, .92, .2, fast() ? '#7fa6bd' : '#dd7a66', true); box(-.31, -.37, .62, .4, .09, '#fffdf6', true);
  for (const d of [-1, 1]) { oval(d * .13, -.17, .032, .04, INK); oval(d * .27, .25, .055, .055, '#ecc962', true); } wire([-.05, -.07], [0, -.045], [.05, -.07]); wire([-.41, .14], [.41, .14]); wire([0, -.5], [0, -.6]); wire([-.08, -.61], [.08, -.61]);
}
const MUTTER = ['まどぎわがいい', 'おなかすいた', 'いま、どこ？', 'ねむい', 'もう着いた？', 'くつ、反対だった', 'あ、とんぼ', 'おやつ何かな', 'くしゃみ出そう', 'なにか忘れた気がする'];   // どうぶつの ひとりごと
function train(n, max, talk) {     // よこむきの でんしゃ。右むき、線路が y=0。うしろに どうぶつが のる
  const wheel = x => { oval(x, -.11, .11, .11, '#8d837a', true); oval(x, -.11, .02, .02, INK); }, bob = i => calm ? 0 : Math.abs(sin(time * 4 + i * 1.3)) * .025;
  const cars = Math.min(Math.ceil(n / 2), max), one = Math.floor(time / 5);
  for (let c = cars - 1; c >= 0; c--) {
    const x = -1.9 - c * 1.62; wire([x + .7, -.24], [x + .85, -.2], [x + 1, -.24]);
    for (const j of [1, 0]) { const i = n - 1 - c * 2 - j; if (i >= 0) { const px = x + (j ? -.32 : .32); at(px, -.36 - bob(i), .88, () => pal(i, i % 4 === one % 4 ? 'yay' : 'ok', i % 3 === one % 3 ? .75 + .2 * sin(time * 5) : .1)); } }
    box(x - .7, -.62, 1.4, .42, .05, ['#8fabbb', '#a5b88c', '#e3c77c', '#b7a3bd'][c % 4], true); wire([x - .68, -.5], [x + .68, -.49]); wheel(x - .4); wheel(x + .4);
    if (talk && n && c === one % cars && time % 5 > 1) { const w = MUTTER[one * 7 % MUTTER.length], i = n - 1 - c * 2; if (i >= 0) { g.save(); g.font = `600 ${Math.max(.2, 15 / SC)}px "Klee One",sans-serif`; g.textAlign = 'center'; g.fillStyle = INK; g.fillText(w, x + .32, -1.52); g.restore(); wire([x + .32, -1.44], [x + .32, -1.36]); } }
  }
  loop([[-1, -.2], [-1.01, -.7], [-1, -1.16], [-.6, -1.22], [.2, -1.21], [.72, -1.16], [.95, -.8], [1.02, -.45], [1, -.2], [.5, -.17], [-.5, -.17]], .9); tint('#dd7a66'); g.stroke();
  wire([-.98, -.45], [1, -.43]); for (const x of [-.82, -.36]) box(x, -1.03, .34, .36, .04, '#e4eeee', true);
  loop([[.17, -1.02], [.5, -1.02], [.7, -.95], [.82, -.68], [.75, -.6], [.17, -.61]], .7); tint('#fffdf6'); g.stroke(); for (const x of [.38, .6]) oval(x, -.8, .02, .026, INK); wire([.44, -.71], [.49, -.69], [.54, -.71]);
  oval(.92, -.31, .045, .045, '#ecc962', true); wire([-.3, -1.21], [-.18, -1.36], [-.3, -1.5]); wire([-.5, -1.5], [-.1, -1.5]); wheel(-.6); wheel(.55);
}

// けしき。(x,y,w,h) の 中に かく。線路の 高さを かえす。紙の 色に、うすい 色を ぽんぽん おく
function scene(x, y, w, h, up = 0) {
  const base = y + h * ((h < 420 && w < h * 3 ? .93 : .87) - up), z = Math.min(w, H), d = calm ? 0 : sin(time * .15) * w * .02;
  g.fillStyle = '#f6efdf'; g.fillRect(x, y, w, h); nth = 500; g.lineJoin = g.lineCap = 'round'; pen(.9);
  const cloud = (cx, cy, r) => { loop([[cx - r * 1.4, cy + r * .3], [cx - r * 1.2, cy - r * .25], [cx - r * .5, cy - r * .3], [cx, cy - r * .75], [cx + r * .6, cy - r * .3], [cx + r * 1.3, cy - r * .2], [cx + r * 1.4, cy + r * .3], [cx, cy + r * .38]], 1); tint('#dfe9ea'); g.stroke(); };
  cloud(x + w * .16 + d, y + h * .3, z * .06); cloud(x + w * .84 - d, y + h * .17, z * .05); cloud(x + w * .62 + d, y + h * .48, z * .035);
  const hill = (u, a, k, c) => { const P = []; g.beginPath(); for (let i = 0; i <= 40; i++) { const q = [x + w * i / 40, base - z * (u + a * sin(i / 40 * 5 + k))]; P.push(q); g.lineTo(...q); } g.lineTo(x + w, y + h); g.lineTo(x, y + h); g.fillStyle = c; g.fill(); g.beginPath(); P.forEach(q => g.lineTo(...q)); g.stroke(); return i => P[Math.round(i * 40)]; };
  const A = hill(.13, .05, .4, '#dbe1c4');
  for (const [i, s] of [[.08, 1], [.13, .7], [.55, .8], [.93, 1.1]]) { const [tx, ty] = A(i), r = z * .03 * s; wire([tx, ty + 2], [tx, ty - r * 1.2]); oval(tx, ty - r * 2, r * .8, r * 1.05, '#b9c99c', true); }        // 木
  { const [tx, ty] = A(.72), r = z * .032; box(tx - r, ty - r * 1.2, r * 2, r * 1.4, 1, '#fffdf6', true); poly('#d98a78', true, [tx - r * 1.3, ty - r * 1.1], [tx, ty - r * 2.2], [tx + r * 1.3, ty - r * 1.1]); box(tx - r * .3, ty - r * .6, r * .55, r * .75, 1, '#e3c77c', true); }   // いえ
  g.fillStyle = '#ccd6ad'; g.fillRect(x, base, w, y + h - base + 1);
  for (let i = 0; i < w; i += 26) { const k = x + i + shaky(i) * 2; wire([k, base + 1], [k - 3, base + 9]); } wire([x, base + 1], [x + w / 2, base - 1], [x + w, base + 1]);
  for (let i = 1; i < 12; i++) { const k = x + w * ((i * .377) % 1), m = base + 24 + (i * 37 % 60); if (m < y + h - 6) { wire([k - 5, m - 6], [k, m]); wire([k, m - 9], [k, m]); wire([k + 5, m - 6], [k, m]); } } return base;             // 草
}

// ---- 線路を しく。i かくめを、まえから p まで ----
function lay(i, p, c = COLORS[i]) {
  const s = B.s[i], n = Math.min(s.length - 1, Math.floor(p)); if (n < 1) return;
  const line = (w, col, off = 0) => { g.beginPath(); for (let k = 0; k <= n; k++) { let [x, y] = s[k]; if (off) { const [nx, ny] = side(s, k); x += nx * off; y += ny * off; } g.lineTo(x, y); } g.lineWidth = w; g.strokeStyle = col; g.stroke(); };
  g.lineCap = g.lineJoin = 'round'; line(11.9, INK); line(11.1, c); g.lineCap = 'butt'; g.beginPath(); for (let k = 2; k <= n; k += 5) { const [x, y] = s[k], [nx, ny] = side(s, k); g.moveTo(x - nx * 4.2, y - ny * 4.2); g.lineTo(x + nx * 4.2, y + ny * 4.2); } g.lineWidth = .9; g.strokeStyle = 'rgba(74,66,60,.7)'; g.stroke();
  g.lineCap = 'round'; line(.55, INK, 2.5); line(.55, INK, -2.5);
}
const side = (s, k) => { const a = s[Math.max(0, k - 2)], b = s[Math.min(s.length - 1, k + 2)], d = dist(a, b) || 1; return [-(b[1] - a[1]) / d, (b[0] - a[0]) / d]; };
function badge(i, x, y, r = 6.5) { pen(); oval(x, y, r, r, COLORS[i], true); g.fillStyle = '#fff'; g.font = `600 ${r * 1.4}px "Klee One",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(i + 1, x, y + r * .08); }

function drawBoard(dt) {
  const r = $('board').getBoundingClientRect(), o = stage.getBoundingClientRect(), side0 = Math.min(r.width, r.height); box0 = { x: r.left - o.left + (r.width - side0) / 2, y: r.top - o.top + (r.height - side0) / 2, s: side0 / 109 };
  if (lesson && lesson.rush) { rushClock(dt); if (!lesson) return; }
  B.t += dt; if (hand === null) B.idle += dt; B.wob = Math.max(0, B.wob - dt * 2.5); if (B.idle > HINT_WAIT && B.phase === 'play' && !B.told) { B.told = true; B.hint = true; if (B.mode !== 'quiz' && !B.p) speak('koko'); }
  if (B.auto && time > B.auto && $('sure').hidden && !(!fast() && busy() && time < B.auto + 1.2)) { B.auto = 0; goNext(); return; }
  g.save(); g.translate(box0.x, box0.y); g.scale(box0.s, box0.s); SC = box0.s; nth = 900;
  pen(1.1); box(1, 1, 106.5, 105.6, 5, '#fffdf6', true);
  g.setLineDash([2, 2.4]); g.strokeStyle = '#e3d5bb'; g.lineWidth = .5; g.beginPath(); g.moveTo(54.5, 4); g.lineTo(54.5, 104); g.moveTo(4, 54); g.lineTo(105, 54); g.stroke(); g.setLineDash([]);
  g.beginPath(); g.roundRect(1.5, 1.5, 106, 104.6, 6.5); g.save(); g.clip();
  const last = B.s.length, run = B.phase === 'run' || B.phase === 'demo' ? onPlan(B.plan, B.t) : null;
  // うすい 字
  g.lineCap = g.lineJoin = 'round'; for (const s of B.s) { g.beginPath(); s.forEach(([x, y]) => g.lineTo(x, y)); g.lineWidth = 12; g.strokeStyle = '#efe7d6'; g.stroke(); }
  let car = null; const ink = () => {                               // まちがえた 線は ゆびを はなすと スッと きえる
    if (!miss) return; const a = miss.end ? 1 - (time - miss.end) / .35 : 1; if (a <= 0) { miss = null; return; }
    g.globalAlpha = a * .6; g.lineCap = g.lineJoin = 'round'; g.lineWidth = 9; g.strokeStyle = '#8d8580'; g.beginPath(); miss.pts.forEach(p => g.lineTo(...p)); g.lineTo(...miss.pts.at(-1)); g.stroke(); g.globalAlpha = 1; };
  if (B.phase === 'demo') {                                         // おてほん：でんしゃが 走って 見せる
    for (let i = 0; i < run.i; i++) lay(i, 999); if (!run.hop) lay(run.i, run.p); for (let i = 0; i <= run.i; i++) badge(i, ...B.s[i][0]); car = run;
    if (B.t > B.plan.end + .5) { B.phase = 'play'; B.idle = 0; }
  } else if (B.phase === 'play') {
    for (let i = 0; i < B.cur; i++) lay(i, 999); if (B.mode !== 'quiz' && B.cur < last) lay(B.cur, B.p);
    if (B.mode === 'quiz') B.opt.forEach((q, i) => { if (q.out) return; const k = calm ? 0 : sin(time * 4 + i) * .7, h = B.hint && q.ok && B.idle > HINT_WAIT ? 2 : 0; pen(); oval(...q.q, 7.5 + k + h, 7.5 + k + h, '#ecc962', true); g.fillStyle = INK; g.font = '600 10px "Klee One",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('?', q.q[0], q.q[1] + .5); });
    else {
      const s = B.s[B.cur], c = COLORS[B.cur];
      if (B.hint) {                                                 // 点線と うごく やじるし
        g.setLineDash([.1, 4]); g.lineWidth = 1.8; g.strokeStyle = c; g.beginPath(); for (let k = Math.floor(B.p); k < s.length; k++) g.lineTo(...s[k]); g.stroke(); g.setLineDash([]);
        const m = s.length - 1, k = Math.floor(calm ? m * .6 : B.p + (time * 34) % Math.max(8, m - B.p)), q = s[Math.min(m, k)], a = s[Math.max(0, Math.min(m, k) - 3)], an = Math.atan2(q[1] - a[1], q[0] - a[0]); g.save(); g.translate(...q); g.rotate(an); pen(); poly(c, true, [4.5, 0], [-2.8, -4], [-1.2, 0], [-2.8, 4]); g.restore();
        if (B.p < 1) { const pu = calm ? .5 : (time * 1.1) % 1; g.globalAlpha = 1 - pu; g.lineWidth = 1.4; g.strokeStyle = c; oval(...s[0], 7 + pu * 8, 7 + pu * 8, null, true); g.globalAlpha = 1; }
      }
      if (B.p > 0) { const q = s[Math.floor(B.p)]; car = { x: q[0], y: q[1] }; } else if (B.hint || B.lv === 2 || (B.lv === 1 && !B.cur)) badge(B.cur, ...s[0], 7.5);
      else if (B.cur) { const q = B.s[B.cur - 1].at(-1); car = { x: q[0], y: q[1] }; }
    }
  } else {                                                          // かけた！ でんしゃが もういちど じゅんばんに 走る
    for (let i = 0; i < last; i++) if (B.mode !== 'quiz' || B.phase === 'done' || i < run.i) lay(i, 999); else if (i === run.i && !run.hop) lay(i, run.p);
    B.s.forEach((s, i) => { if (B.phase === 'done' || i <= run.i) badge(i, ...s[0], 5.5); });
    if (B.phase === 'run') { car = run; if (B.t > B.plan.end + .15) finished(); } else { const q = B.s[last - 1].at(-1); car = { x: q[0], y: q[1] - (calm ? 0 : Math.abs(sin(time * 5)) * 2) }; }
  }
  if (hand !== null && B.finger && B.phase === 'play' && B.p > 0 && B.cur < last) { const a = B.s[B.cur][Math.floor(B.p)]; if (dist(a, B.finger) > 4) { g.globalAlpha = .55; g.lineCap = 'round'; g.lineWidth = 9; g.strokeStyle = COLORS[B.cur]; g.beginPath(); g.moveTo(...a); g.lineTo(...B.finger); g.stroke(); g.globalAlpha = 1; } }
  ink();
  if (B.shine) {                                                    // かけた 線の 上を 光が 走る
    const s = B.s[B.shine.i], k = (B.shine.t += dt) / .45; if (k >= 1) B.shine = null; else { const m = Math.floor(k * (s.length - 1)); g.lineCap = 'round'; g.lineWidth = 8; g.strokeStyle = 'rgba(255,255,255,.8)'; g.beginPath(); for (let i = Math.max(0, m - 14); i <= m; i++) g.lineTo(...s[i]); g.stroke(); }
  }
  if (run && run.hop && !B.hopped) { pyon(); B.hopped = true; } else if (run && !run.hop) B.hopped = false;
  g.restore(); if (car) at(car.x, car.y - 1, 15, () => face(calm ? 0 : sin(time * 14) * .05)); g.restore(); SC = 1;
  // おうえんする どうぶつ
  const p = $('pal').getBoundingClientRect(), h = Math.min(p.height * .74, p.width * 1.05); if (h > 30) { const yay = B.phase === 'run' || B.phase === 'done'; at(p.left - o.left + p.width / 2, p.bottom - o.top - 6 - (yay && !calm ? Math.abs(sin(time * 7)) * h * .1 : 0), h, () => pal(lesson ? lesson.pal : 0, yay ? 'yay' : B.wob ? 'eek' : 'ok', yay ? 1 : .15 + .1 * sin(time * 2))); }
}

// ================= 苦手クリアの おいわい =================
function drawWon() {
  const t = time - B.wonAt, cx = W / 2, cy = H * .43, R = Math.min(W, H) * .24, back = k => { k = lim(k) - 1; return 1 + 2.7 * k * k * k + 1.7 * k * k; };
  // うしろで 光が ぐるぐる まわる
  const open = ease(t / .3) * Math.hypot(W, H); g.save(); g.beginPath(); g.arc(cx, cy, open, 0, TAU); g.clip(); g.fillStyle = '#f3d57c'; g.fillRect(0, 0, W, H); g.fillStyle = '#fbeab4';
  for (let i = 0; i < 14; i++) { const a = i * TAU / 14 + (calm ? 0 : t * .35); g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + cos(a) * open, cy + sin(a) * open); g.lineTo(cx + cos(a + TAU / 28) * open, cy + sin(a + TAU / 28) * open); g.fill(); }
  // どうぶつたちが 下から とび出して ばんざい
  const n = W > H ? 7 : 5, s = Math.min(H * .27, W / n * 1.05); for (let i = 0; i < n; i++) { const k = back((t - .25 - i * .06) / .4); at(W * (i + .5) / n, H + s * .16 + s * 1.2 * (1 - k) - (calm ? 0 : Math.abs(sin(t * 7 + i)) * s * .16), s, () => pal((lesson.pal + i) % PALS.length, 'yay', 1)); }
  // まん中に 大きな メダル
  const k = back((t - .08) / .4); if (k > .01) at(cx, cy, R * k, () => {
    poly('#cf604b', true, [-.5, .7], [-.72, 1.42], [-.4, 1.24], [-.2, 1.46], [-.05, .8]); poly('#6f9db8', true, [.5, .7], [.72, 1.42], [.4, 1.24], [.2, 1.46], [.05, .8]);
    const P = []; for (let i = 0; i < 32; i++) { const a = i * TAU / 32, q = i % 2 ? .94 : 1.08; P.push([cos(a) * q, sin(a) * q]); } loop(P, .5); tint('#ecc962'); g.stroke(); oval(0, 0, .8, .8, '#fffdf6', true);
    g.fillStyle = INK; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '600 1.05px "Klee One",sans-serif'; g.save(); g.scale(.01, .01); g.font = '600 105px "Klee One",sans-serif'; g.fillText(B.ch, 0, 6); g.restore();
  });
  const m = back((t - .3) / .35), f = Math.min(W * .115, H * .11); if (m > .01) { g.save(); g.translate(cx, Math.max(f * .75, cy - R * 1.12 - f * .72)); g.rotate(-.03); g.scale(m, m); g.font = `600 ${f}px "Klee One",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.strokeStyle = '#fffdf6'; g.lineWidth = f * .26; g.strokeText('苦手クリア！', 0, 0); g.fillStyle = '#cf604b'; g.strokeStyle = '#cf604b'; g.lineWidth = f * .035; g.fillText('苦手クリア！', 0, 0); g.strokeText('苦手クリア！', 0, 0); g.restore(); }
  g.restore();
  // 花火を どんどん あげる
  if (!calm && t > .3 + B.pop * .17 && B.pop < 11) { B.pop++; const x = rnd(W * .06, W * .94), y = rnd(H * .08, H * .6), c = [...COLORS, '#fffdf6'][B.pop % 5]; for (let i = 0; i < 20; i++) { const a = i * TAU / 20, v = rnd(130, 250); bits.push({ x, y, vx: cos(a) * v, vy: sin(a) * v, t: 0, c, s: rnd(9, 17), r: 0, star: 1 }); } if (B.pop === 2 || B.pop === 6) party(40); tone('sine', 220, 70, .2, .22); }
}

// ================= きらきら =================
let bits = [];
function spark(x, y, n, c) { for (let i = 0; i < n; i++) { const a = rnd(0, TAU), v = rnd(80, 330); bits.push({ x, y, vx: cos(a) * v, vy: sin(a) * v - 120, t: 0, c: c || COLORS[i % 4], s: rnd(7, 13), r: rnd(0, 6) }); } }
// 線に そって 星が キラキラ
function twinkle(s) { if (calm) return; for (let i = 0; i < KIRA; i++) { const [x, y] = s[Math.random() * s.length | 0], a = rnd(0, TAU), v = rnd(20, 110); bits.push({ x: box0.x + x * box0.s, y: box0.y + y * box0.s, vx: cos(a) * v, vy: sin(a) * v, t: rnd(-.35, .2), c: i % 3 ? '#ecc962' : '#fffdf6', s: box0.s * rnd(2, 4.6), r: rnd(0, 1), star: 1 }); } }
function party(n) { if (calm) return; for (let i = 0; i < n; i++) bits.push({ x: rnd(0, W), y: rnd(-H * .5, 0), vx: rnd(-30, 30), vy: rnd(120, 260), t: -1.6, c: i % 5 ? COLORS[i % 4] : '#ecc962', s: rnd(9, 16), r: rnd(0, 6), fall: 1 }); }
function drawBits(dt) { bits = bits.filter(b => (b.t += dt) < 1.1); for (const b of bits) { b.x += b.vx * dt; b.y += b.vy * dt; if (!b.fall && !b.star) b.vy += 620 * dt; g.save(); g.globalAlpha = lim((1.1 - b.t) * 3); g.translate(b.x, b.y); g.rotate(b.star ? b.r : b.r + b.t * 5); g.fillStyle = b.c;
    if (b.star) { const k = b.s * Math.max(0, sin(lim((b.t + .35) / 1.45) * Math.PI)); g.beginPath(); for (let i = 0; i < 8; i++) g.lineTo(cos(i * TAU / 8) * (i % 2 ? k * .3 : k), sin(i * TAU / 8) * (i % 2 ? k * .3 : k)); g.closePath(); g.strokeStyle = INK; g.lineWidth = 1.6; g.lineJoin = 'round'; g.stroke(); g.fill(); g.restore(); continue; } g.fillRect(-b.s / 2, -b.s / 3, b.s, b.s * .66); g.restore(); } }

// ================= まいフレーム =================
let arriveAt = 0, newPal = -1, before = performance.now();
function frame(now) {
  const real = (now - before) / 1000, dt = Math.min(real, .05); before = now; time += real; countTime(real);
  if (W !== stage.clientWidth || H !== stage.clientHeight) { resize(); if (screen === 'home') renderHome(); }
  g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H); const n = riders();
  if (screen === 'title') { const b = scene(0, 0, W, H, H < 520 ? .27 : .15), s = Math.min(W, H) * .17, len = s * 8; at(calm ? W * .7 : (time * W * .09 + W * .62) % (W + len), b, s, () => train(Math.max(n, 6), 4)); }
  if (screen === 'home') {
    const r = $('panel').getBoundingClientRect(), o = stage.getBoundingClientRect(), y = $('yard').getBoundingClientRect(), b = scene(0, 0, r.width, r.height), s = Math.min((b - y.top + o.top) * .72, r.width * .17), len = s * (2.2 + Math.ceil(n / 2) * 1.62);
    g.save(); g.beginPath(); g.rect(0, 0, r.width, r.height); g.clip(); if (s > 12) at(calm ? r.width * .8 : (time * 55 + r.width * .8) % (r.width + len + s), b, s, () => train(n, 20, true)); g.restore();
  }
  if (screen === 'les' && B) { drawWorld();
    if (fast()) { g.fillStyle = 'rgba(74,66,60,.22)'; for (let i = 0; i < 16; i++) { const w = W * (.1 + i % 4 * .05), x = calm ? i * 97 % W : W - (time * W * (.9 + i % 3 * .3) + i * 377) % (W + w * 2); g.fillRect(x, H * (i + .5) / 16, w, 2); } }   // スピードの 線
    drawBoard(dt); if (B && B.wonAt && screen === 'les') drawWon(); }
  if (screen === 'res') {                                           // でんしゃが 駅に 入ってきて、あたらしい どうぶつが とびのる
    const b = scene(0, 0, W, H), s = Math.min(W * .13, H * .15), k = calm ? 1 : 1 - Math.pow(1 - lim((time - arriveAt) / .9), 3), x = mix(-s * 2, W * .5 + s * 2.4, k), j = calm ? 1 : lim((time - arriveAt - .9) / .6), on = newPal < 0 || j >= 1;
    at(x, b, s, () => train(on ? n : n - 1, 20));
    if (!on) { const px = W * .5 + s * 4.1, tx = x - s * 1.6; at(mix(px, tx, j), b - s * .1 - sin(j * Math.PI) * s * 1.6 - j * s * .35, s * .86, () => pal(newPal, 'yay', j ? 1 : .3)); }
  }
  drawBits(dt); requestAnimationFrame(frame);
}
addEventListener('resize', () => { resize(); if (screen === 'home') renderHome(); });
document.addEventListener('contextmenu', e => e.preventDefault()); document.addEventListener('gesturestart', e => e.preventDefault());
if (document.fonts) document.fonts.load('600 20px "Klee One"', '1234?');
resize(); requestAnimationFrame(frame);
}
