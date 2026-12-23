'use strict';
/* ---------- state ---------- */
const KEY = 'little-forest-v1';
const fresh = () => ({ lang: 'ko', sky: 'auto', share: true, started: false, points: 0, walked: 0,
  logs: [], cheers: [], sent: [], friends: ['yeou', 'tokki', 'bambi'], chat: [], level: 1 });
let S = fresh();
try { S = { ...S, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { /* storage blocked: run in memory */ }
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(S)); return true; }
  catch { return false; }
}

const $ = (q, el = document) => el.querySelector(q);
const T = (ko, en) => (S.lang === 'ko' ? ko : en);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const screen = $('#screen'), nav = $('#nav'), modal = $('#modal');

const KINDS = {
  training: { ko: '운동', en: 'Training', em: '' },
  walking: { ko: '산책', en: 'Outdoors', em: '🌿' },
  study: { ko: '공부', en: 'Study', em: '📚' },
  meal: { ko: '식사', en: 'Meal', em: '🍽️' },
  rest: { ko: '휴식', en: 'Rest', em: '🛋️' },
};
const kindName = k => (KINDS[k] ? T(KINDS[k].ko, KINDS[k].en) : T('기록', 'Log'));
const LEVELS = [0, 100, 300];           // points needed for Lv. 01, 02, 03
const LOG_POINTS = 50, WALK_POINTS = 10; // per analysed photo, per 100 m
const FRIENDS = {
  yeou: { em: '🦊', c: '#33a7ff', x: 30, y: 28, ko: '날씨가 너무 좋다!\n같이 걷자~', en: 'Lovely weather!\nLet us walk' },
  tokki: { em: '🐰', c: '#cc7d00', x: 59, y: 41, ko: '오늘도 화이팅!', en: 'You got this!' },
  bambi: { em: '🫎', c: '#ffbac5', x: 83, y: 58, ko: '힘내!!', en: 'Cheer up!!' },
};
const levelOf = p => LEVELS.filter(n => p >= n).length;
const dayKey = d => { d = new Date(d); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
const clock = d => { d = new Date(d); return `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`; };
const isNight = () => S.sky === 'night' || (S.sky === 'auto' && (new Date().getHours() < 6 || new Date().getHours() >= 18));

function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('on');
  clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('on'), 2400);
}
function openModal(html, cls = '') {
  modal.innerHTML = `<div class="pop ${cls}" role="dialog" aria-modal="true">${html}</div>`;
  modal.hidden = false; $('button,textarea', modal)?.focus();
}
const closeModal = () => { modal.hidden = true; modal.innerHTML = ''; };
modal.addEventListener('click', e => { if (e.target === modal && !modal.dataset.lock) closeModal(); });
addEventListener('keydown', e => { if (e.key === 'Escape' && !modal.dataset.lock) closeModal(); });

function addPoints(n) {
  S.points += n;
  const now = levelOf(S.points), up = now > S.level;
  S.level = now; save();
  return up;
}

/* ---------- navigation ---------- */
let leave = null, current = '';
function go(name, arg) {
  if (leave) { leave(); leave = null; }
  closeModal(); current = name;
  screen.className = ''; screen.scrollTop = 0;
  nav.hidden = ['camera', 'chat'].includes(name);
  nav.querySelectorAll('button').forEach(b => {
    b.classList.toggle('on', b.dataset.go === name);
    b.setAttribute('aria-label', { home: T('홈', 'Home'), map: T('친구 지도', 'Friends map'), camera: T('사진 찍기', 'Take a photo'), chat: T('AI 새싹이', 'Chat'), profile: T('내 정보', 'Profile') }[b.dataset.go]);
  });
  document.documentElement.lang = S.lang;
  SCREENS[name](arg);
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-go]');
  if (b) go(b.dataset.go, b.dataset.arg);
});
const tabs = on => `<div class="tabs"><button data-go="home" class="${on === 'home' ? 'on' : ''}">My Plants</button><button data-go="map" class="${on === 'map' ? 'on' : ''}">map</button></div>`;

/* ---------- screens ---------- */
const SCREENS = {
  home(grew) {
    screen.className = 'fix';
    const lv = levelOf(S.points), next = LEVELS[lv], base = LEVELS[lv - 1];
    const pct = next ? Math.round((S.points - base) / (next - base) * 100) : 100;
    const spots = [[22, 16], [54, 8], [26, 41], [70, 50], [42, 40]];
    const apples = lv === 3 ? S.cheers.slice(-5).map((c, i) =>
      `<img class="ap" src="assets/apple.webp" alt="" style="left:${spots[i][0]}%;top:${spots[i][1]}%">`).join('') : '';
    screen.innerHTML = `<div class="home ${isNight() ? 'night' : ''}">
      <div class="sky"></div><div class="brand"><img src="assets/logo.webp" alt="">LittleForest</div>${tabs('home')}
      <button class="orb" aria-label="${T('낮과 밤 바꾸기', 'Switch day and night')}">${isNight() ? '<img src="assets/moon.webp" alt="">' : '<i></i>'}</button>
      <div class="tree"><button class="${grew ? 'grow' : ''}" style="--h:${[0, 150, 270, 335][lv]}px" aria-label="${T('응원 편지 보기', 'Open cheer letters')}"><img src="assets/tree${lv}.webp" alt="${T('내 나무', 'My tree')} Lv. ${lv}">${apples}</button></div>
      <div class="lv"><div><img src="assets/leaf.webp" alt="">Lv. 0${lv} · ${S.points}P</div><div class="bar"><i style="width:${pct}%"></i></div></div>
      <div class="acts"><button class="act dark" data-go="log"><img src="assets/clock.webp" alt=""><b>timestamp</b></button>
      <button class="act" data-go="walk"><img src="assets/walk.webp" alt=""><b>walking</b></button></div></div>`;
    $('.orb').onclick = () => { S.sky = isNight() ? 'day' : 'night'; save(); go('home'); };
    $('.tree button').onclick = () => showLetter(S.cheers.length - 1);
  },

  map() {
    screen.className = 'fix';
    const grp = (x, y, n, gu, em) => `<button class="grp" data-gu="${gu}" data-n="${n}" style="left:${x}%;top:${y}%" aria-label="${gu} ${n}+"><b>${n}+</b>${em.map((e, i) => {
      const a = (i * 60 - 60) * Math.PI / 180;
      return `<i style="--c:${['#ffb84d', '#8ad', '#e88', '#96c', '#cc6', '#f9b'][i]};left:${41 + Math.cos(a) * 41}px;top:${37 + Math.sin(a) * 38}px">${e}</i>`;
    }).join('')}</button>`;
    screen.innerHTML = `<div class="map">${tabs('map')}
      <div class="demo">${T('친구와 인원은 예시 데이터예요', 'Friends and counts are sample data')}</div>
      <span class="gu" style="left:18%;top:36%">${T('동구', 'Dong-gu')}</span><span class="gu" style="left:78%;top:33%">${T('서구', 'Seo-gu')}</span><span class="gu" style="left:64%;top:61%">${T('유성구', 'Yuseong-gu')}</span><span class="gu" style="left:20%;top:64%">${T('중구', 'Jung-gu')}</span>
      ${grp(78, 25, 480, T('서구', 'Seo-gu'), ['🐥', '🧚', '🐭', '🐮', '🐼', '🐶'])}${grp(18, 56, 200, T('중구', 'Jung-gu'), ['🐵', '🐧', '🐮', '🦄', '🐬', '🦞'])}
      ${S.friends.filter(f => FRIENDS[f]).map(f => { const v = FRIENDS[f];
        return `<span class="say" style="left:${v.x}%;top:calc(${v.y}% - ${T(v.ko, v.en).includes('\n') ? 46 : 32}px)">${esc(T(v.ko, v.en))}</span><button class="pin" data-f="${f}" style="--c:${v.c};left:${v.x}%;top:${v.y}%"><i>${v.em}</i>${f}</button>`; }).join('')}
      ${S.share ? `<button class="pin" data-f="me" style="--c:#1f4e20;left:46%;top:67%"><i>🐻</i>me</button>` : ''}
      <div class="mapbtn"><button class="pill dark" id="five">👏 ${T('하이파이브', 'High five')}</button><button class="pill" id="add">${T('응원 보내기', 'Send a cheer')}</button></div></div>`;
    screen.querySelectorAll('.pin').forEach(b => b.onclick = () => (b.dataset.f === 'me' ? showTree() : writeCheer(b.dataset.f)));
    screen.querySelectorAll('.grp').forEach(b => b.onclick = () => openModal(`<h2>${b.dataset.gu}</h2><p>${T(`지금 ${b.dataset.n}명 이상이 활동하고 있어요.`, `More than ${b.dataset.n} people are active now.`)}</p><p class="small">${T('안심하고 쓸 수 있도록 다른 사용자의 정확한 위치는 보여 주지 않고, 구 단위 인원만 알려 드려요.', 'To keep everyone safe, we show only district totals, never exact locations.')}</p><button class="pill dark" onclick="closeModal()">${T('확인', 'OK')}</button>`));
    $('#five').onclick = () => toast(T('친구 모두에게 하이파이브를 보냈어요 👏', 'High five sent to all your friends 👏'));
    $('#add').onclick = () => writeCheer();
  },

  log(day) {
    const today = new Date(), sel = day ? new Date(+day) : today;
    const mon = new Date(sel); mon.setDate(sel.getDate() - (sel.getDay() + 6) % 7);
    const has = new Set(S.logs.map(l => dayKey(l.at)));
    const cal = [...Array(7)].map((_, i) => { const d = new Date(mon); d.setDate(mon.getDate() + i);
      return `<button data-go="log" data-arg="${+d}" class="${dayKey(d) === dayKey(sel) ? 'on' : ''} ${has.has(dayKey(d)) ? 'has' : ''}">${'Mon Tue Wed Thu Fri Sat Sun'.split(' ')[i]}<br>${d.getDate()}</button>`; }).join('');
    const items = S.logs.filter(l => dayKey(l.at) === dayKey(sel)).sort((a, b) => a.at - b.at);
    screen.innerHTML = `<div class="cal">${cal}</div>${items.length
      ? `<div class="list">${items.map(l => `<button class="row card" data-go="detail" data-arg="${l.id}"><img src="${l.img}" alt=""><span><b>${clock(l.at)}</b><span class="small">${l.kind ? kindName(l.kind) + (l.rewarded ? ` · +${LOG_POINTS}P` : '') : T('분석 전', 'Not analysed yet')}</span></span></button>`).join('')}</div>`
      : `<div class="empty"><img src="assets/mascot.webp" alt=""><p>${T('이날의 기록이 없어요.<br>작은 일도 괜찮으니 사진으로 남겨 보세요.', 'Nothing logged for this day.<br>Even something small counts.')}</p><button class="pill dark" data-go="camera">${T('사진 찍기', 'Take a photo')}</button></div>`}`;
  },

  detail(id) {
    const all = [...S.logs].sort((a, b) => a.at - b.at), i = all.findIndex(l => l.id === id), l = all[i];
    if (!l) return go('log');
    screen.innerHTML = `<div class="head"><h1>${new Date(l.at).toLocaleDateString(S.lang === 'ko' ? 'ko-KR' : 'en-US', { month: 'long', day: 'numeric', weekday: 'short' })}</h1></div>
      <div class="big card"><img src="${l.img}" alt="">${l.baked ? '' : `<div>${clock(l.at)}<br>${l.kind ? kindName(l.kind) : ''}</div>`}</div>
      <div class="pager"><button class="pill" id="prev" ${i ? '' : 'disabled'}>← ${T('이전', 'Prev')}</button><button class="pill dark" data-go="log" data-arg="${l.at}">${T('총 기록 보기', 'All logs')}</button><button class="pill" id="next" ${i < all.length - 1 ? '' : 'disabled'}>${T('다음', 'Next')} →</button></div>
      <div class="chips" style="padding:16px">${l.kind ? '' : `<button data-go="analyze" data-arg="${l.id}">${T('사진 분석하기', 'Analyse photo')}</button>`}<button id="del">${T('기록 삭제', 'Delete')}</button></div>`;
    $('#prev').onclick = () => go('detail', all[i - 1].id);
    $('#next').onclick = () => go('detail', all[i + 1].id);
    $('#del').onclick = () => {
      openModal(`<h2>${T('삭제할까요?', 'Delete this?')}</h2><p class="small">${T('사진은 되돌릴 수 없어요. 받은 포인트는 그대로 남아요.', 'The photo cannot be recovered. Your points stay.')}</p><button class="pill dark" id="yes">${T('삭제', 'Delete')}</button><button class="pill" onclick="closeModal()">${T('취소', 'Cancel')}</button>`, 'white');
      $('#yes').onclick = () => { S.logs = S.logs.filter(x => x.id !== id); save(); go('log', l.at); };
    };
  },

  camera() {
    screen.className = 'fix';
    let stream = null, facing = 'environment', gone = false;
    screen.innerHTML = `<div class="camv"><div class="view"><p>${T('카메라를 여는 중이에요…', 'Opening the camera…')}</p><video playsinline muted hidden></video><div class="stamp">${clock(Date.now())}</div></div>
      <div class="samples">${T('예시 사진', 'Samples')}${['study', 'dog', 'run'].map(n => `<button data-s="${n}" aria-label="${T('예시 사진', 'Sample photo')} ${n}" style="background-image:url(assets/sample-${n}.jpg)"></button>`).join('')}</div>
      <div class="ctl"><label>${T('앨범', 'Album')}<input class="vis" type="file" accept="image/*"></label><button class="shut" disabled aria-label="${T('촬영', 'Shutter')}"></button><button id="flip">${T('전환', 'Flip')}</button></div>
      <button id="x" style="position:absolute;top:14px;left:10px;width:48px;height:48px;font-size:26px;z-index:2;text-shadow:0 0 6px #000" aria-label="${T('닫기', 'Close')}">✕</button></div>`;
    const video = $('video'), shut = $('.shut');
    const stop = () => { stream?.getTracks().forEach(t => t.stop()); stream = null; };
    async function start() {
      stop();
      try {
        const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: facing, width: { ideal: 1280 } }, audio: false });
        if (gone) return s.getTracks().forEach(t => t.stop());
        stream = s; video.srcObject = s; await video.play(); video.hidden = false; $('.view p').hidden = true; shut.disabled = false;
      } catch {
        if (gone) return;
        shut.disabled = true; video.hidden = true; $('.view p').hidden = false;
        $('.view p').textContent = T('카메라를 쓸 수 없어요. 앨범에서 고르거나 아래 예시 사진으로 해 보세요.', 'The camera is not available. Choose from your album or try a sample photo below.');
      }
    }
    leave = () => { gone = true; stop(); };
    $('#x').onclick = () => go('home');
    $('#flip').onclick = () => { facing = facing === 'user' ? 'environment' : 'user'; start(); };
    shut.onclick = () => preview(shrink(video, video.videoWidth, video.videoHeight));
    $('input').onchange = async e => {
      const f = e.target.files[0]; if (!f) return;
      const url = URL.createObjectURL(f);
      try { const im = await loadImg(url); preview(shrink(im, im.naturalWidth, im.naturalHeight)); }
      catch { toast(T('이 사진은 열 수 없어요. 다른 사진을 골라 주세요.', 'That photo could not be opened. Try another one.')); }
      finally { URL.revokeObjectURL(url); }
    };
    screen.querySelectorAll('[data-s]').forEach(b => b.onclick = () => preview(`assets/sample-${b.dataset.s}.jpg`, b.dataset.s === 'study'));
    function preview(img, baked) {
      leave?.(); leave = null;
      screen.innerHTML = `<div class="camv"><div class="view"><img src="${img}" alt=""><div class="stamp">${baked ? '' : clock(Date.now())}</div></div><div class="stack" style="margin-bottom:34px"><button class="pill" id="re">${T('다시 찍기', 'Retake')}</button><button class="pill dark" id="ok" style="border-color:#fff">${T('저장하기', 'Save')}</button></div></div>`;
      $('#re').onclick = () => go('camera');
      $('#ok').onclick = () => {
        const l = { id: 'l' + Date.now(), at: Date.now(), img, baked: !!baked, kind: null, rewarded: false };
        S.logs.push(l);
        if (!save()) { S.logs.pop(); save(); return toast(T('저장 공간이 부족해요. 오래된 기록을 지워 주세요.', 'Storage is full. Please delete some old logs.')); }
        go('saved', l.id);
      };
    }
    start();
  },

  saved(id) {
    const l = S.logs.find(x => x.id === id);
    screen.innerHTML = `<div class="head"><h1>${T('기록했어요', 'Saved')}</h1></div><div class="photo card"><img src="${l.img}" alt=""><b>${clock(l.at)}</b></div>
      <div class="stack"><button class="pill dark" data-go="analyze" data-arg="${id}">${T('사진 분석하기', 'Analyse photo')}</button><button class="pill" data-go="log">${T('Daily Log 보러 가기', 'Go to Daily Log')}</button></div>`;
  },

  async analyze(id) {
    const l = S.logs.find(x => x.id === id);
    if (!l) return go('log');
    let alive = true; leave = () => { alive = false; };
    screen.innerHTML = `<div class="head"><h1>${T('분석 결과', 'Analysis')}</h1></div><div class="scan card go"><img src="${l.img}" alt=""></div><div class="res card"><p class="small" style="text-align:center;padding-top:80px">${T('기기 안에서 사진을 살펴보고 있어요.<br>사진은 밖으로 전송되지 않아요.', 'Looking at your photo on this device.<br>It is never uploaded.')}</p></div>`;
    let r = null;
    try {
      const [res] = await Promise.all([loadImg(l.img).then(Classifier.classify), new Promise(f => setTimeout(f, 1200))]);
      r = res;
    } catch (e) { console.warn('Photo recognition unavailable', e); }
    if (!alive) return;
    $('.scan').classList.remove('go');
    const pick = `<div class="chips" style="margin-top:14px">${Object.keys(KINDS).map(k => `<button data-k="${k}">${kindName(k)}</button>`).join('')}</div>`;
    if (!r) $('.res').innerHTML = `<p style="text-align:center">${T('자동 분석을 불러오지 못했어요.<br>어떤 활동이었나요?', 'Automatic analysis did not load.<br>What were you doing?')}</p>${pick}`;
    else {
      $('.res').innerHTML = `${r.scores.map(s => `<div class="sc">${kindName(s.kind)}<em>${Math.round(s.score * 100)}%</em><span><i style="width:${s.score * 100}%"></i></span></div>`).join('')}
        <p style="text-align:center;font-weight:500">${r.confident ? T(`${kindName(r.scores[0].kind)} 사진 같아요. 맞나요?`, `This looks like ${kindName(r.scores[0].kind).toLowerCase()}. Is that right?`) : T('잘 모르겠어요. 어떤 활동이었나요?', 'I am not sure. What were you doing?')}</p>
        ${r.confident ? `<button class="pill dark" id="yes" style="margin-top:12px">${T('맞아요', 'Yes')}</button>` : ''}${pick}
        <p class="small" style="text-align:center;margin-top:12px">${T('인식한 사물', 'Seen')}: ${r.top.map(t => `${esc(t.label)} ${Math.round(t.score * 100)}%`).join(', ')}</p>`;
      if (r.confident) $('#yes').onclick = () => finish(r.scores[0].kind);
    }
    screen.querySelectorAll('[data-k]').forEach(b => b.onclick = () => finish(b.dataset.k));

    function finish(kind) {
      l.kind = kind;
      const first = !l.rewarded; l.rewarded = true;          // one reward per photo, never twice
      const up = first ? addPoints(LOG_POINTS) : (save(), false);
      if (first && S.logs.length % 2 === 0) receiveCheer();
      $('.res').innerHTML = `<div class="done">${kind === 'training' ? '<img src="assets/shoe.webp" alt="">' : `<div class="em">${KINDS[kind].em}</div>`}<h2>${kindName(kind)}!</h2></div>`;
      setTimeout(() => {
        if (!alive || !first) return;
        openModal(`<h2>Reward!</h2><img src="assets/tree${up ? S.level : 1}.webp" alt="" style="height:120px"><h2>+ ${LOG_POINTS}P</h2>${up ? `<p>${T(`나무가 Lv. 0${S.level}로 자랐어요!`, `Your tree grew to Lv. 0${S.level}!`)}</p>` : ''}<button class="pill dark" id="nx">${T('다음', 'Next')}</button>`);
        $('#nx').onclick = () => {
          openModal(`<div class="bub">${esc(praise(kind))}</div><div class="duo"><img src="assets/mascot.webp" alt=""><div class="bub">${T('다른 활동이 필요하다면 제가 추천해 드릴게요!', 'Need another idea? I can suggest one!')}</div></div><button class="pill dark" id="ai">${T('활동 AI 추천 받으러 가기', 'Get a suggestion')}</button><button class="pill" id="tree">${T('내 나무 보기', 'See my tree')}</button>`);
          $('#ai').onclick = () => { S.chat.push({ me: 1, img: l.img, t: clock(l.at) }, { t: praise(kind) }); save(); go('chat'); };
          $('#tree').onclick = () => go('home', up);
        };
      }, 900);
    }
  },

  walk() {
    let watch = null, last = null, m = 0, paid = 0, t0 = 0, timer = null, sim = null;
    screen.innerHTML = `<div class="head"><h1>${T('산책하기', 'Walking')}</h1></div><div class="empty" style="padding-top:10px"><img src="assets/mascot.webp" alt=""><div><span class="dist">0</span> m</div><p class="small" id="st">${T(`100m마다 ${WALK_POINTS}P를 받아요.`, `Earn ${WALK_POINTS}P for every 100 m.`)}</p></div>
      <div class="nums"><div class="card"><b id="tm">0:00</b>${T('시간', 'Time')}</div><div class="card"><b id="pt">0P</b>${T('받은 포인트', 'Points')}</div><div class="card"><b>${(S.walked / 1000).toFixed(1)}km</b>${T('누적', 'Total')}</div></div>
      <div class="stack"><button class="pill dark" id="go">${T('산책 시작', 'Start walking')}</button><button class="pill" id="sim">${T('실내에서 체험하기', 'Try it indoors')}</button></div>`;
    const draw = () => { $('.dist').textContent = Math.round(m); $('#pt').textContent = Math.floor(m / 100) * WALK_POINTS + 'P'; };
    const end = () => { if (watch !== null) navigator.geolocation.clearWatch(watch); clearInterval(timer); clearInterval(sim); watch = timer = sim = null; };
    const pay = () => { const p = Math.floor(m / 100) * WALK_POINTS - paid; paid += p; return p > 0 ? addPoints(p) : false; };
    leave = () => { if (watch !== null) { S.walked += m; pay(); save(); } end(); };
    const begin = () => { m = 0; paid = 0; last = null; t0 = Date.now(); draw();
      timer = setInterval(() => { const s = Math.floor((Date.now() - t0) / 1000); $('#tm').textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; }, 500);
      $('#go').textContent = T('산책 끝내기', 'Finish'); $('#sim').hidden = true; };
    function finish(real) {
      end(); let up = false;
      if (real) { S.walked += m; up = pay(); save(); }
      openModal(`<h2>${T('수고했어요!', 'Well done!')}</h2><img src="assets/shoe.webp" alt="" style="height:120px"><p>${Math.round(m)} m${real ? ` · +${paid}P` : ''}</p>${real ? '' : `<p class="small">${T('체험 모드라서 포인트는 쌓이지 않아요.', 'This was a demo, so no points were added.')}</p>`}<button class="pill dark" id="hm">${T('내 나무 보기', 'See my tree')}</button>`);
      $('#hm').onclick = () => go('home', up);
    }
    $('#go').onclick = () => {
      if (timer) return finish(watch !== null);
      if (!navigator.geolocation) return toast(T('이 기기에서는 위치를 쓸 수 없어요.', 'Location is not available on this device.'));
      begin(); $('#st').textContent = T('GPS 신호를 찾고 있어요…', 'Finding GPS…');
      watch = navigator.geolocation.watchPosition(({ coords: c, timestamp: ts }) => {
        if (c.accuracy > 35) { $('#st').textContent = T('GPS 신호가 약해요. 하늘이 보이는 곳으로 가 보세요.', 'GPS is weak. Move to an open area.'); return; }
        $('#st').textContent = T('걷는 중이에요. 화면을 켜 두세요.', 'Tracking. Keep the screen on.');
        if (last) {
          const d = meters(last, c), dt = (ts - last.ts) / 1000;
          if (d < Math.max(4, c.accuracy / 3)) return;       // ignore GPS jitter
          if (dt > 0 && d / dt < 4) m += d;                  // ignore jumps and vehicles
        }
        last = { latitude: c.latitude, longitude: c.longitude, ts }; draw();
      }, err => {
        // A lost signal is temporary, so keep tracking. Only a denied permission stops the walk.
        if (err.code !== 1) { $('#st').textContent = T('GPS 신호를 기다리고 있어요…', 'Waiting for GPS…'); return; }
        end(); $('#go').textContent = T('산책 시작', 'Start walking'); $('#sim').hidden = false;
        $('#st').textContent = T('위치 권한이 필요해요. 브라우저 설정에서 허용하거나 실내에서 체험해 보세요.', 'Location permission is needed. Allow it in your browser or try the indoor demo.');
      }, { enableHighAccuracy: true, maximumAge: 0, timeout: 20000 });
    };
    $('#sim').onclick = () => { begin(); $('#st').textContent = T('체험 모드: 가상으로 걷고 있어요.', 'Demo: simulated walking.'); sim = setInterval(() => { m += 7 + Math.random() * 5; draw(); }, 300); };
  },

  chat() {
    screen.className = 'fix';
    if (!S.chat.length) S.chat.push({ t: greeting() });
    S.chat = S.chat.slice(-40); save();
    screen.innerHTML = `<div class="chat"><header><button data-go="home" aria-label="${T('뒤로', 'Back')}">‹</button>Little Forest AI<small>${T('기록·시간·날씨를 보고 추천해요', 'Suggestions from your logs, time and weather')}</small></header><div class="msgs" role="log"></div>
      <div class="quick">${[T('오늘은 뭘 하는 게 좋을까?', 'What should I do today?'), T('오늘 날씨 어때?', 'How is the weather?'), T('내 기록 알려줘', 'Show my progress'), T('좀 무기력해', 'I feel low')].map(q => `<button>${q}</button>`).join('')}</div>
      <form class="ask"><input maxlength="200" placeholder="Ask me anything..." aria-label="${T('메시지', 'Message')}"><button aria-label="${T('보내기', 'Send')}"><svg width="24" height="24" viewBox="0 0 24 24" fill="#fff"><path d="M21.5 2.5 2.8 9.6c-.9.4-.9 1.6 0 1.9l6.6 2.5 2.6 6.7c.3.9 1.6.9 1.9 0z"/></svg></button></form></div>`;
    const box = $('.msgs');
    const draw = () => { let prev = 1; box.innerHTML = S.chat.map(c => { const av = !c.me && prev; prev = c.me; return `<div class="m ${c.me ? 'me' : ''} ${av ? 'av' : ''}">${c.img ? `<img src="${c.img}" alt="">` : ''}${esc(c.t)}</div>`; }).join(''); box.scrollTop = 1e6; };
    let busy = false, alive = true; leave = () => { alive = false; };
    async function ask(q) {
      q = q.trim(); if (!q || busy) return;
      busy = true; S.chat.push({ me: 1, t: q }); draw();
      const lines = await reply(q);
      for (const t of lines) S.chat.push({ t });
      save(); busy = false; if (alive) draw();
    }
    $('.ask').onsubmit = e => { e.preventDefault(); const i = $('.ask input'); ask(i.value); i.value = ''; };
    screen.querySelectorAll('.quick button').forEach(b => b.onclick = () => ask(b.textContent));
    draw();
  },

  profile() {
    const days = new Set(S.logs.map(l => dayKey(l.at))).size;
    const sw = (id, on) => `<button class="sw" id="${id}" role="switch" aria-checked="${on}" aria-label="${id}"></button>`;
    screen.innerHTML = `<div class="head"><h1>${T('내 정보', 'Profile')}</h1></div><div class="empty" style="padding:0"><img src="assets/tree${S.level}.webp" alt="" style="width:auto;height:130px"><b>Lv. 0${S.level} · ${S.points}P</b></div>
      <div class="nums"><div class="card"><b>${S.logs.length}</b>${T('기록', 'Logs')}</div><div class="card"><b>${days}</b>${T('기록한 날', 'Days')}</div><div class="card"><b>${(S.walked / 1000).toFixed(1)}km</b>${T('산책', 'Walked')}</div></div>
      <div class="set card"><div>Language<select id="lang" aria-label="Language"><option value="ko">한국어</option><option value="en">English</option></select></div>
      <div>${T('하늘', 'Sky')}<select id="sky" aria-label="${T('하늘', 'Sky')}"><option value="auto">${T('시간에 맞춤', 'Auto')}</option><option value="day">${T('낮', 'Day')}</option><option value="night">${T('밤', 'Night')}</option></select></div>
      <div><span>${T('지도에 나 표시하기', 'Show me on the map')}<br><span class="small">${T('끄면 내 캐릭터가 지도에서 사라져요', 'Turn off to hide your character')}</span></span>${sw('share', S.share)}</div>
      <div>${T('모든 기록', 'All data')}<button id="reset" class="small" style="text-decoration:underline;min-height:40px">${T('초기화', 'Reset')}</button></div></div>
      <p class="small" style="padding:18px 9%">${T('사진과 기록은 이 브라우저에만 저장돼요. 이 앱은 생활 습관을 돕는 서비스이며 의료 진단이나 치료를 대신하지 않아요.', 'Photos and logs stay in this browser. This app supports daily habits and does not replace medical care.')}</p>`;
    $('#lang').value = S.lang; $('#sky').value = S.sky;
    $('#lang').onchange = e => { S.lang = e.target.value; S.chat = []; save(); go('profile'); };
    $('#sky').onchange = e => { S.sky = e.target.value; save(); };
    $('#share').onclick = () => { S.share = !S.share; save(); go('profile'); };
    $('#reset').onclick = () => {
      openModal(`<h2>${T('초기화할까요?', 'Reset everything?')}</h2><p class="small">${T('사진, 포인트, 대화가 모두 지워지고 되돌릴 수 없어요.', 'Photos, points and chats will be deleted for good.')}</p><button class="pill dark" id="yes">${T('모두 지우기', 'Delete all')}</button><button class="pill" onclick="closeModal()">${T('취소', 'Cancel')}</button>`, 'white');
      $('#yes').onclick = () => { S = { ...fresh(), lang: S.lang }; save(); go('home'); welcome(); };
    };
  },
};

/* ---------- letters and friends ---------- */
const CHEERS = [['냥냥', 'Nyang', '오늘도 멋지게 보내는구나!!\n오늘 하루 힘내~', 'You are doing great today!!\nKeep it up~'], ['yeou', 'yeou', '한 걸음이면 충분해!\n같이 걷자', 'One step is enough!\nLet us walk together'], ['tokki', 'tokki', '네 나무 정말 예쁘다.\n내일도 보러 올게', 'Your tree is lovely.\nI will visit again tomorrow']];
function receiveCheer() { S.cheers.push(CHEERS[S.cheers.length % CHEERS.length]); save(); }
function showLetter(i) {
  const c = S.cheers[i];
  if (!c) return openModal(`<img src="assets/mascot.webp" alt="" style="width:100px"><p>${T('아직 받은 응원 편지가 없어요.<br>기록을 남기면 친구들이 응원해 줄 거예요.', 'No letters yet.<br>Keep logging and your friends will cheer you on.')}</p><button class="pill dark" onclick="closeModal()">${T('확인', 'OK')}</button>`);
  openModal(`<p style="font-weight:500">🍎 ${esc(T(`${c[0]}님의 응원 메시지입니다!`, `A cheer from ${c[1]}!`))}</p><div class="letter">${esc(T(c[2], c[3]))}</div><button class="pill dark" id="wr">${T('나도 응원 메시지 남기기', 'Write one back')}</button>${i > 0 ? `<button class="pill" id="pv">${T('이전 편지 보기', 'Previous letter')}</button>` : `<button class="pill" onclick="closeModal()">${T('닫기', 'Close')}</button>`}`);
  $('#wr').onclick = () => writeCheer(FRIENDS[c[0]] ? c[0] : null);
  if (i > 0) $('#pv').onclick = () => showLetter(i - 1);
}
function writeCheer(to) {
  // Ready-made messages instead of free text, so nobody receives a hurtful note.
  let who = to || S.friends[0], msg = 0;
  const M = [T('오늘도 화이팅!', 'You got this!'), T('같이 걷자~', 'Let us walk together~'), T('충분히 잘하고 있어', 'You are doing well'), T('푹 쉬는 것도 좋아', 'Resting is fine too')];
  openModal(`<h2>${T('응원 보내기', 'Send a cheer')}</h2><div class="fr">${S.friends.map(f => `<button data-w="${f}"><i>${FRIENDS[f].em}</i>${f}</button>`).join('')}</div><div class="chips">${M.map((m, i) => `<button data-m="${i}">${m}</button>`).join('')}</div><button class="pill dark" id="snd">${T('보내기', 'Send')}</button>`, 'white');
  const draw = () => { modal.querySelectorAll('[data-w] i').forEach(i => { i.style.outline = i.parentNode.dataset.w === who ? '3px solid #1f4e20' : ''; }); modal.querySelectorAll('[data-m]').forEach(b => b.classList.toggle('on', +b.dataset.m === msg)); };
  modal.querySelectorAll('[data-w]').forEach(b => b.onclick = () => { who = b.dataset.w; draw(); });
  modal.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { msg = +b.dataset.m; draw(); });
  $('#snd').onclick = () => { S.sent.push({ to: who, msg, at: Date.now() }); save(); closeModal(); toast(T(`${who}에게 응원을 보냈어요 🌱`, `Cheer sent to ${who} 🌱`)); };
  draw();
}
function showTree() {
  openModal(`<h2 style="font-size:22px;color:#000">🐻 ${T('내 나무 현황', 'My tree')}</h2><div class="tbox"><img src="assets/tree${S.level}.webp" alt=""><p style="font-weight:600;font-size:18px">Lv. 0${S.level}</p></div><p class="small">${T('친구한테 나무 자랑하기', 'Show it to a friend')}</p><div class="fr">${S.friends.map(f => `<button data-w="${f}"><i>${FRIENDS[f].em}</i>${f}</button>`).join('')}</div>`, 'white');
  modal.querySelectorAll('[data-w]').forEach(b => b.onclick = () => { closeModal(); toast(T(`${b.dataset.w}에게 나무를 자랑했어요!`, `You showed your tree to ${b.dataset.w}!`)); });
}

/* ---------- companion: rules over real context (time, logs, weather) ---------- */
const praise = k => ({
  training: T('와우~ 운동을 하셨군요! 좋은 하루예요~', 'Wow, you worked out! What a good day~'),
  walking: T('바깥 공기를 쐬고 오셨네요! 정말 잘했어요~', 'You got some fresh air! Well done~'),
  study: T('집중해서 공부하셨군요! 잠깐 쉬어도 좋아요~', 'You focused on studying! A short break is fine~'),
  meal: T('잘 챙겨 드셨네요! 든든한 하루예요~', 'You took time for a meal! Good for you~'),
  rest: T('푹 쉬는 것도 중요한 활동이에요~', 'Resting is an important activity too~'),
}[k]);
function greeting() {
  const h = new Date().getHours();
  return h < 5 ? T('아직 깨어 있군요. 천천히 이야기해요.', 'Still awake? Take your time.') : h < 11 ? T('안녕하세요~ 좋은 아침이에요!', 'Good morning~') : h < 18 ? T('안녕하세요~ 오늘 하루 어때요?', 'Hello~ How is your day?') : T('좋은 저녁이에요~ 오늘도 수고했어요.', 'Good evening~ You made it through today.');
}
let wx = null;
async function weather() {
  if (wx && Date.now() - wx.at < 6e5) return wx;
  const at = 'latitude=36.35&longitude=127.38&timezone=Asia%2FSeoul'; // Daejeon
  const get = async u => { const r = await fetch(u, { signal: AbortSignal.timeout(6000) }); if (!r.ok) throw new Error(r.status); return (await r.json()).current; };
  const [w, a] = await Promise.all([get(`https://api.open-meteo.com/v1/forecast?${at}&current=temperature_2m,relative_humidity_2m,weather_code`), get(`https://air-quality-api.open-meteo.com/v1/air-quality?${at}&current=pm2_5`).catch(() => null)]);
  wx = { at: Date.now(), t: Math.round(w.temperature_2m), h: w.relative_humidity_2m, code: w.weather_code, pm: a?.pm2_5 ?? null };
  return wx;
}
const wet = w => w.code >= 51, dusty = w => w.pm !== null && w.pm > 35;
const wxText = w => T(`지금 대전 날씨예요.\n${wet(w) ? '🌧️' : w.code <= 1 ? '☀️' : '☁️'} 기온 ${w.t}℃\n💧 습도 ${w.h}%${w.pm === null ? '' : `\n🌫️ 초미세먼지 ${w.pm <= 15 ? '좋음' : w.pm <= 35 ? '보통' : '나쁨'}`}`, `Daejeon right now:\n${wet(w) ? '🌧️' : w.code <= 1 ? '☀️' : '☁️'} ${w.t}℃\n💧 Humidity ${w.h}%${w.pm === null ? '' : `\n🌫️ Fine dust: ${w.pm <= 15 ? 'good' : w.pm <= 35 ? 'moderate' : 'bad'}`}`);
async function reply(q) {
  const s = q.toLowerCase(), any = (...w) => w.some(x => s.includes(x));
  const today = S.logs.filter(l => dayKey(l.at) === dayKey(Date.now()));
  if (any('죽고', '죽을', '자살', '자해', '사라지고 싶', 'suicid', 'kill myself', 'hurt myself', 'self-harm', 'self harm', 'want to die', 'end my life'))
    return [T('이야기해 줘서 고마워요. 지금 많이 힘들었겠어요. 저는 간단한 안내만 할 수 있는 앱이라, 지금은 사람과 이야기하는 게 꼭 필요해요.', 'Thank you for telling me. That sounds really hard. I am only a simple app, so please talk with a person right now.'),
      T('자살예방 상담전화 109는 24시간 열려 있어요. 지금 위험하다면 112나 119에 전화하거나, 가까운 사람에게 곁에 있어 달라고 말해 주세요.', 'In Korea, call 109 any time, or 112 or 119 in an emergency. Elsewhere, please call your local emergency or crisis line, and ask someone you trust to stay with you.')];
  if (any('날씨', '미세먼지', 'weather', 'rain', '비 와', '비와')) {
    try { const w = await weather(); return [wxText(w), wet(w) ? T('비나 눈이 오니 실내 스트레칭은 어때요?', 'It is wet outside. How about stretching indoors?') : dusty(w) ? T('공기가 좋지 않으니 실내 활동을 추천해요.', 'The air is not great, so stay indoors.') : w.t < 0 || w.t > 31 ? T('밖에 나간다면 짧게만 다녀와요.', 'If you go out, keep it short.') : T('잠깐 걷기 괜찮은 날이에요!', 'It is fine for a short walk!')]; }
    catch { return [T('지금은 날씨를 불러오지 못했어요. 잠시 뒤 다시 물어봐 주세요.', 'I could not load the weather. Please ask again later.')]; }
  }
  if (any('기록', '포인트', '나무', '레벨', 'progress', 'log', 'point', 'level', 'tree')) {
    const lv = levelOf(S.points), left = LEVELS[lv] - S.points;
    return [T(`오늘 기록은 ${today.length}개, 지금까지 ${S.points}P를 모았어요.`, `You have ${today.length} logs today and ${S.points}P in total.`), left > 0 ? T(`${left}P만 더 모으면 나무가 자라요 🌱`, `${left}P more and your tree will grow 🌱`) : T('나무가 다 자랐어요. 정말 대단해요!', 'Your tree is fully grown. Amazing!')];
  }
  if (any('무기력', '힘들', '우울', '지쳤', '피곤', '슬퍼', '귀찮', 'low', 'tired', 'sad', 'depress', 'exhaust'))
    return [T('그런 날도 있어요. 억지로 힘내지 않아도 괜찮아요.', 'Some days are like that. You do not have to force yourself.'), T('할 수 있을 것 같으면 창문을 열고 바깥을 한 장 찍어 볼까요? 그것도 충분한 기록이에요.', 'If you feel up to it, open a window and take one photo. That counts.'), T('이런 날이 오래 이어지면 학교 상담센터나 믿을 만한 사람과 이야기해 보세요.', 'If this goes on for a while, consider talking to a counsellor or someone you trust.')];
  if (any('뭘', '뭐', '추천', '심심', 'what should', 'suggest', 'recommend', 'bored', 'idea')) {
    let w = null; try { w = await weather(); } catch { /* suggest without weather */ }
    const h = new Date().getHours(), out = w && !wet(w) && !dusty(w) && w.t >= 0 && w.t <= 31;
    const did = new Set(today.map(l => l.kind));
    const idea = h >= 22 || h < 5 ? T('늦은 시간이니 오늘 좋았던 일 하나를 떠올리고 푹 쉬어요.', 'It is late. Think of one good thing from today and rest.')
      : out && !did.has('walking') ? T('10분만 산책해 보는 건 어때요? 홈에서 walking을 누르면 거리도 재 드려요.', 'How about a 10-minute walk? Tap walking on the home screen and I will track it.')
      : !did.has('meal') && h >= 11 ? T('따뜻한 음식을 챙겨 먹고 사진으로 남겨 볼까요?', 'How about a warm meal and a photo of it?')
      : T('5분 동안 가볍게 스트레칭해 봐요.', 'Try five minutes of light stretching.');
    return [...(w ? [wxText(w)] : []), today.length ? T(`오늘 벌써 ${today.length}개를 기록했네요!`, `You already logged ${today.length} today!`) : T('오늘의 첫 기록을 만들어 봐요.', 'Let us make your first log today.'), idea];
  }
  if (any('안녕', '좋은 아침', '좋은아침', 'hello', 'hi', 'good morning')) return [greeting(), T('추천이 필요하면 "뭘 하는 게 좋을까?"라고 물어봐 주세요.', 'Ask "What should I do today?" for a suggestion.')];
  if (any('고마', '감사', 'thank')) return [T('저야말로 고마워요 🌱', 'Thank you too 🌱')];
  return [T('아직 그 말은 잘 이해하지 못해요. 활동 추천, 날씨, 내 기록을 물어봐 주세요.', 'I do not understand that yet. Try asking for a suggestion, the weather, or your progress.')];
}

/* ---------- helpers ---------- */
function loadImg(src) { return new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; }); }
function shrink(src, w, h) {
  const k = Math.min(1, 640 / Math.max(w, h)), c = document.createElement('canvas');
  c.width = Math.round(w * k); c.height = Math.round(h * k);
  c.getContext('2d').drawImage(src, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', 0.75);
}
function meters(a, b) {
  const r = Math.PI / 180, dy = (b.latitude - a.latitude) * r, dx = (b.longitude - a.longitude) * r;
  const h = Math.sin(dy / 2) ** 2 + Math.cos(a.latitude * r) * Math.cos(b.latitude * r) * Math.sin(dx / 2) ** 2;
  return 12742000 * Math.asin(Math.sqrt(h));
}

/* ---------- first visit ---------- */
function welcome() {
  modal.dataset.lock = 1;
  openModal(`<img src="assets/mascot.webp" alt="" style="width:110px"><h2>Little Forest</h2><p>${T('작은 활동 하나가<br>내 나무를 키워요.', 'Every small activity<br>helps your tree grow.')}</p><button class="pill dark" id="a">${T('새싹부터 시작하기', 'Start with a sprout')}</button><button class="pill" id="b">${T('예시 기록으로 둘러보기', 'Explore with sample logs')}</button><button class="small" id="c" style="min-height:40px;text-decoration:underline">${T('English', '한국어')}</button>`);
  const done = () => { delete modal.dataset.lock; S.started = true; save(); go('home'); };
  $('#a').onclick = done;
  $('#b').onclick = () => {
    const day = (ago, h) => { const d = new Date(); d.setDate(d.getDate() - ago); d.setHours(h, 0, 0, 0); return +d; };
    S.logs = [['run', 2, 7, 'training'], ['dog', 1, 11, 'walking'], ['study', 1, 18, 'study']].map(([n, a, h, kind], i) => ({ id: 's' + i, at: day(a, h), img: `assets/sample-${n}.jpg`, baked: n === 'study', kind, rewarded: true }));
    S.points = 260; S.level = 2; S.cheers = [CHEERS[1], CHEERS[0]]; S.walked = 1100; done();
  };
  $('#c').onclick = () => { S.lang = S.lang === 'ko' ? 'en' : 'ko'; save(); go('home'); welcome(); };
}

S.level = levelOf(S.points);
go('home');
if (!S.started) welcome();
