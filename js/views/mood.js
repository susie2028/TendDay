/* 기분 체크: 스트레스·행복을 게이지로 고르고,
   스트레스가 50 이상이면 오늘 하루를 몇 가지 물어봐서 상태를 정리해 보여주고 풀 거리를 추천해요. */
(function () {
  const U = TD.util, esc = U.esc, T = (s, v) => TD.t(s, v);
  const A = TD.actions;

  TD.addKo({
    'mood': '기분', 'Check in': '기분 체크', 'Not checked today': '오늘은 아직 체크 안 했어요',
    'Stress': '스트레스', 'Happiness': '행복', 'Next': '다음', 'Back': '이전', 'Save': '저장', 'Done': '완료',
    'How are you right now?': '지금 기분은 어때요?', 'Saved': '기록했어요',
    'Happiness {h} · Stress {s}': '행복 {h} · 스트레스 {s}',
    'Stress came out at 50% or more. Let\'s look at today.': '스트레스가 50% 이상으로 나왔어요. 오늘 하루를 같이 볼게요.',
    'How many hours today?': '오늘 몇 시간 했나요?', 'Work': '작업', 'Phone': '스마트폰', 'Caffeine': '카페인',
    '{n} h': '{n}시간', '{n} cups': '{n}잔',
    'Did you go outside today?': '오늘 밖에 나갔나요?', 'Not at all': '안 나감', 'Briefly': '잠깐', '30 min–1 h': '30분~1시간', 'Over 1 h': '1시간 이상',
    'Did you move your body?': '몸을 움직였나요?', 'No': '안 함', 'A little': '가볍게', 'Properly': '제대로',
    'When did you sleep last night?': '어제 몇 시에 잤나요?', 'Fell asleep': '잠든 시간', 'Woke up': '일어난 시간', 'Slept {t}': '수면 {t}',
    '{h}h {m}m': '{h}시간 {m}분', '{h}h': '{h}시간',
    'Today, objectively': '오늘 내 상태', 'Sleep': '수면', 'Outside': '야외', 'Movement': '움직임', 'Bedtime': '잠든 시각',
    'Long work day': '작업 시간이 길어요', 'Lots of screen time': '폰을 오래 봤어요', 'A lot of caffeine': '카페인이 많아요',
    'Barely went out': '바깥 공기를 거의 못 쐬었어요', 'Hardly moved': '몸을 거의 안 움직였어요', 'Short sleep': '잠이 부족해요', 'Late night': '늦게 잠들었어요',
    'Nothing stands out — some days are just heavy.': '눈에 띄는 원인은 없어요. 그냥 무거운 날도 있어요.',
    'Recent average stress {n}': '최근 평균 스트레스 {n}',
    'Try one of these': '이 중에 하나 해봐요', 'Edit my list': '내 목록 수정', 'Things that help me': '나를 풀어주는 것',
    'One per line': '한 줄에 하나씩', 'Open the glimmer box': '행복 상자 열기',
    'Walk outside for 10 minutes': '밖에서 10분만 걷기', 'Put the phone down for 30 minutes': '폰 내려두고 30분 쉬기',
    'Go to bed early tonight': '오늘은 일찍 자기', 'Stop work and stretch': '작업 멈추고 스트레칭', 'No more caffeine today': '오늘 카페인은 그만',
    'Good. {x}': '좋아요. {x}', 'Play a game': '게임하기', 'today {t}': '오늘 {t}',
  });

  const COLORS = { stress: '#c4574b', happy: '#6fa8d6' };
  const DEFAULT_COMFORT = {
    ko: ['넷플릭스 보기', '따뜻한 차 마시기', '좋아하는 음악 듣기', '따뜻한 물로 샤워하기'],
    en: ['Watch Netflix', 'Make a warm tea', 'Listen to favorite music', 'Take a warm shower'],
  };
  const comforts = () => TD.store.get().settings.comforts || DEFAULT_COMFORT[TD.lang()] || DEFAULT_COMFORT.en;
  const logs = () => TD.store.get().moods || [];
  const todayLogs = () => logs().filter((m) => m.date === U.today());

  const OUT = ['Not at all', 'Briefly', '30 min–1 h', 'Over 1 h'];
  const MOVE = ['No', 'A little', 'Properly'];

  const mins = (t) => { const [h, m] = (t || '0:0').split(':').map(Number); return h * 60 + m; };
  const sleepMin = (bed, wake) => (mins(wake) - mins(bed) + 1440) % 1440;
  const fmtDur = (m) => (m % 60 ? T('{h}h {m}m', { h: Math.floor(m / 60), m: m % 60 }) : T('{h}h', { h: m / 60 }));
  const fmtH = (n) => T('{n} h', { n: String(n).replace(/\.0$/, '') });

  /* ---------- 오늘 화면 칸 ---------- */
  TD.views.moodPanel = () => {
    const last = todayLogs().slice(-1)[0];
    const bar = (label, v, color) => `
      <div class="mood-row"><span>${label}</span><div class="mood-track"><i style="width:${v}%;background:${color}"></i></div><b>${v}</b></div>`;
    return `
      <section class="panel">
        <div class="ph"><span>${T('mood')}</span>${last ? `<span>${T('today {t}', { t: last.time })}</span>` : ''}<span class="r"><button class="btn sm" data-action="mood-open">${T('Check in')}</button></span></div>
        <div class="pb">
          ${last ? bar(T('Stress'), last.stress, COLORS.stress) + bar(T('Happiness'), last.happy, COLORS.happy) : `<p class="empty">${T('Not checked today')}</p>`}
        </div>
      </section>`;
  };

  /* ---------- 체크 창 ---------- */
  let f = null;

  const gauge = (key, label, color) => `
    <div class="gauge-f">
      <div class="gauge-h"><span>${label}</span><b id="gv-${key}">${f[key]}</b></div>
      <input type="range" class="gauge" min="0" max="100" step="5" value="${f[key]}" data-g="${key}" style="--v:${f[key]};--g:${color}" aria-label="${label}">
    </div>`;
  const step = (key, label, unit, max, inc) => `
    <div class="field mood-step"><span class="label">${label}</span>
      <div class="stepper">
        <button class="icon-btn" data-ms="${key}" data-d="${-inc}" aria-label="−">−</button>
        <b class="mood-num" id="ms-${key}">${unit(f[key])}</b>
        <button class="icon-btn" data-ms="${key}" data-d="${inc}" aria-label="+">+</button>
      </div>
    </div>`;
  const chips = (key, opts) => `<div class="chips">${opts.map((o, i) => `<button class="chip ${f[key] === i ? 'on' : ''}" data-mc="${key}" data-i="${i}">${T(o)}</button>`).join('')}</div>`;
  const nav = (next, label) => `
    <div class="sheet-foot mood-foot">
      ${f.step > 0 ? `<button class="btn" data-mstep="${f.step - 1}">${T('Back')}</button>` : '<span></span>'}
      <button class="btn primary" ${next == null ? 'data-msave' : `data-mstep="${next}"`}>${T(label)}</button>
    </div>`;

  function flags() {
    const sl = sleepMin(f.bed, f.wake), bedM = mins(f.bed);
    const rows = [
      { k: 'Work', v: fmtH(f.work), bad: f.work >= 8, note: 'Long work day' },
      { k: 'Phone', v: fmtH(f.phone), bad: f.phone >= 4, note: 'Lots of screen time' },
      { k: 'Caffeine', v: T('{n} cups', { n: f.caf }), bad: f.caf >= 3, note: 'A lot of caffeine' },
      { k: 'Outside', v: T(OUT[f.out]), bad: f.out === 0, note: 'Barely went out' },
      { k: 'Movement', v: T(MOVE[f.move]), bad: f.move === 0, note: 'Hardly moved' },
      { k: 'Sleep', v: fmtDur(sl), bad: sl < 360, note: 'Short sleep' },
      { k: 'Bedtime', v: f.bed, bad: bedM >= 60 && bedM < 360, note: 'Late night' },
    ];
    return { rows, sl, bedM };
  }

  function recs() {
    const { sl, bedM } = flags();
    const out = [];
    if (f.out === 0) out.push({ label: T('Walk outside for 10 minutes') });
    if (f.phone >= 4) out.push({ label: T('Put the phone down for 30 minutes') });
    if (f.work >= 8) out.push({ label: T('Stop work and stretch') });
    if (f.caf >= 3) out.push({ label: T('No more caffeine today') });
    if (sl < 360 || (bedM >= 60 && bedM < 360)) out.push({ label: T('Go to bed early tonight') });
    const mine = [...comforts()].sort(() => Math.random() - 0.5).slice(0, 3);
    const box = TD.store.get().glimmers.length ? [{ label: T('Open the glimmer box'), glimmer: true }] : [];
    // 게임하기는 항상 보여줘요
    const game = [{ label: T('Play a game') }];
    const rest = mine.filter((x) => x !== game[0].label);
    return box.concat(game, out.slice(0, 3), rest.map((label) => ({ label, mine: true })));
  }

  function render() {
    const s = f.step;
    if (s === 0)
      return `
        <p class="mood-q">${T('How are you right now?')}</p>
        ${gauge('stress', T('Stress'), COLORS.stress)}
        ${gauge('happy', T('Happiness'), COLORS.happy)}
        ${f.stress >= 50 ? nav(1, 'Next') : nav(null, 'Save')}`;
    const head = `<p class="mood-sum">${T('Happiness {h} · Stress {s}', { h: `<b style="color:${COLORS.happy}">${f.happy}</b>`, s: `<b style="color:${COLORS.stress}">${f.stress}</b>` })}</p>`;
    if (s === 1)
      return `${head}<p class="mood-note">${T("Stress came out at 50% or more. Let's look at today.")}</p>
        <p class="mood-q">${T('How many hours today?')}</p>
        ${step('work', T('Work'), fmtH, 16, 0.5)}
        ${step('phone', T('Phone'), fmtH, 16, 0.5)}
        ${step('caf', T('Caffeine'), (n) => T('{n} cups', { n }), 10, 1)}
        ${nav(2, 'Next')}`;
    if (s === 2)
      return `${head}
        <p class="mood-q">${T('Did you go outside today?')}</p>${chips('out', OUT)}
        <p class="mood-q">${T('Did you move your body?')}</p>${chips('move', MOVE)}
        ${nav(3, 'Next')}`;
    if (s === 3)
      return `${head}
        <p class="mood-q">${T('When did you sleep last night?')}</p>
        <div class="mood-times">
          <label class="field"><span class="label">${T('Fell asleep')}</span><input class="input" type="time" data-mt="bed" value="${f.bed}"></label>
          <label class="field"><span class="label">${T('Woke up')}</span><input class="input" type="time" data-mt="wake" value="${f.wake}"></label>
        </div>
        <p class="mood-note" id="mood-sleep">${T('Slept {t}', { t: fmtDur(sleepMin(f.bed, f.wake)) })}</p>
        ${nav(4, 'Next')}`;
    // 결과
    const { rows } = flags();
    const bad = rows.filter((r) => r.bad);
    const prev = logs().filter((m) => m.date >= U.addDays(U.today(), -7));
    const avg = prev.length >= 2 ? Math.round(prev.reduce((a, m) => a + m.stress, 0) / prev.length) : null;
    f.recs = f.recs || recs();
    return `${head}
      <div class="mood-sec">${T('Today, objectively')}</div>
      <div class="mood-table">${rows.map((r) => `<div class="${r.bad ? 'bad' : ''}"><span>${T(r.k)}</span><b>${esc(r.v)}</b></div>`).join('')}</div>
      <ul class="mood-flags">${bad.length ? bad.map((r) => `<li>${T(r.note)}</li>`).join('') : `<li class="ok">${T('Nothing stands out — some days are just heavy.')}</li>`}</ul>
      ${avg != null ? `<p class="mood-note">${T('Recent average stress {n}', { n: avg })}</p>` : ''}
      <div class="mood-sec">${T('Try one of these')}<button class="link" data-medit>${T('Edit my list')}</button></div>
      <div class="mood-recs">${f.recs.map((r, i) => `<button class="mood-rec ${f.pick === r.label ? 'on' : ''} ${r.glimmer ? 'gl' : ''}" data-mrec="${i}">${esc(r.label)}</button>`).join('')}</div>
      ${nav(null, 'Done')}`;
  }

  function save() {
    const now = new Date();
    const entry = { id: U.uid(), date: U.today(), time: `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`, stress: f.stress, happy: f.happy };
    if (f.stress >= 50) Object.assign(entry, { work: f.work, phone: f.phone, caf: f.caf, out: f.out, move: f.move, bed: f.bed, wake: f.wake, pick: f.pick || null });
    TD.store.update((s) => (s.moods = s.moods || []).push(entry));
  }

  A['mood-open'] = () => {
    const last = logs().filter((m) => m.bed).slice(-1)[0] || {};
    const prev = todayLogs().slice(-1)[0] || {};
    f = { step: 0, stress: prev.stress != null ? prev.stress : 30, happy: prev.happy != null ? prev.happy : 60, work: 0, phone: 0, caf: 0, out: null, move: null, bed: last.bed || '00:00', wake: last.wake || '08:00', pick: null, recs: null };
    TD.ui.modal({
      title: T('mood'),
      body: render,
      onMount(sheet) {
        const body = sheet.querySelector('.sheet-body');
        const rerender = () => (body.innerHTML = render());
        body.addEventListener('input', (e) => {
          const g = e.target.dataset.g;
          if (g) {
            f[g] = Number(e.target.value);
            e.target.style.setProperty('--v', f[g]);
            body.querySelector(`#gv-${g}`).textContent = f[g];
            // 스트레스 50을 넘나들 때만 버튼(저장/다음)이 바뀌어요
            const foot = body.querySelector('.mood-foot .primary');
            const want = f.stress >= 50 ? 'next' : 'save';
            if (foot && foot.dataset.kind !== want) { foot.outerHTML = want === 'next' ? `<button class="btn primary" data-mstep="1" data-kind="next">${T('Next')}</button>` : `<button class="btn primary" data-msave data-kind="save">${T('Save')}</button>`; }
          }
          const t = e.target.dataset.mt;
          if (t) { f[t] = e.target.value; const el = body.querySelector('#mood-sleep'); if (el) el.textContent = T('Slept {t}', { t: fmtDur(sleepMin(f.bed, f.wake)) }); }
        });
        body.addEventListener('click', (e) => {
          const b = e.target.closest('button');
          if (!b) return;
          if (b.dataset.ms) {
            const k = b.dataset.ms, max = k === 'caf' ? 10 : 16;
            f[k] = Math.min(max, Math.max(0, f[k] + Number(b.dataset.d)));
            const unit = k === 'caf' ? T('{n} cups', { n: f[k] }) : fmtH(f[k]);
            body.querySelector(`#ms-${k}`).textContent = unit;
          } else if (b.dataset.mc) {
            f[b.dataset.mc] = Number(b.dataset.i);
            b.parentElement.querySelectorAll('.chip').forEach((c) => c.classList.toggle('on', c === b));
          } else if (b.dataset.mstep != null) {
            const to = Number(b.dataset.mstep);
            if (to === 3 && (f.out == null || f.move == null)) { if (f.out == null) f.out = 0; if (f.move == null) f.move = 0; }
            f.step = to;
            rerender();
          } else if (b.hasAttribute('data-msave')) {
            save();
            TD.ui.close();
            TD.ui.toast(T('Saved'));
          } else if (b.dataset.mrec != null) {
            const r = f.recs[Number(b.dataset.mrec)];
            f.pick = r.label;
            if (r.glimmer) { save(); TD.ui.close(); TD.views.showGlimmer(); return; }
            body.querySelectorAll('.mood-rec').forEach((x) => x.classList.toggle('on', x === b));
          } else if (b.hasAttribute('data-medit')) {
            const keep = Object.assign({}, f);
            TD.ui.prompt(T('Things that help me'), { value: comforts().join('\n'), multiline: true, placeholder: T('One per line') }, (v) => {
              const list = v.split('\n').map((x) => x.trim()).filter(Boolean);
              TD.store.update((s) => (s.settings.comforts = list));
              f = Object.assign(keep, { recs: null });
              A['mood-reopen']();
            });
          }
        });
      },
    });
    // 첫 화면 버튼에 상태 표시
    const p = document.querySelector('.mood-foot .primary');
    if (p) p.dataset.kind = f.stress >= 50 ? 'next' : 'save';
  };
  // 목록 수정 뒤 결과 화면으로 다시
  A['mood-reopen'] = () => {
    const keep = f;
    A['mood-open']();
    f = keep;
    TD.ui.refresh();
  };
})();
