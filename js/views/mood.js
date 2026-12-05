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
    'Good. {x}': '좋아요. {x}', 'history': '기록', 'Anything on your mind?': '따로 적고 싶은 이유가 있나요?', 'Write it if you want': '쓰고 싶으면 적어요', 'optional': '선택', 'Redo': '다시하기', 'Mood': '기분', 'Mood log': '기분 기록',
    'avg stress': '평균 스트레스', 'avg happiness': '평균 행복', 'stressed days': '스트레스 50↑',
    '{n} days': '{n}일', 'On stressed days': '스트레스 높은 날엔', 'Most often': '자주 걸린 것', '{x} ({n}×)': '{x} ({n}번)',
    'Heaviest weekday': '스트레스 높은 요일', 'No check-ins this month': '이번 달 기록이 없어요', 'No check-in this day': '이 날은 기록이 없어요',
    'Picked': '고른 것', 'Delete this check-in?': '이 기록을 삭제할까요?', 'avg {n}': '평균 {n}', 'Delete': '삭제',
    'Only shown for check-ins with stress 50+.': '스트레스 50 이상일 때 답한 것만 모아요.', 'Play a game': '게임하기', 'today {t}': '오늘 {t}',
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
        <div class="ph"><span>${T('mood')}</span>${last ? `<span>${T('today {t}', { t: last.time })}</span>` : ''}<span class="r">${logs().length ? `<a href="#mood">${T('history')}</a>` : ''}<button class="btn sm" data-action="mood-open">${T('Check in')}</button></span></div>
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

  function flags(e = f) {
    const sl = sleepMin(e.bed, e.wake), bedM = mins(e.bed);
    const rows = [
      { k: 'Work', v: fmtH(e.work), bad: e.work >= 5, note: 'Long work day' },
      { k: 'Phone', v: fmtH(e.phone), bad: e.phone >= 4, note: 'Lots of screen time' },
      { k: 'Caffeine', v: T('{n} cups', { n: e.caf }), bad: e.caf >= 2, note: 'A lot of caffeine' },
      { k: 'Outside', v: T(OUT[e.out]), bad: e.out === 0, note: 'Barely went out' },
      { k: 'Movement', v: T(MOVE[e.move]), bad: e.move === 0, note: 'Hardly moved' },
      { k: 'Sleep', v: fmtDur(sl), bad: sl < 360, note: 'Short sleep' },
      { k: 'Bedtime', v: e.bed, bad: bedM >= 60 && bedM < 360, note: 'Late night' },
    ];
    return { rows, sl, bedM };
  }

  function recs(e = f, seed) {
    const { sl, bedM } = flags(e);
    const out = [];
    // 기록 화면에선 같은 기록이면 늘 같은 추천이 나오게 (id로 섞기)
    let h = 0;
    for (const ch of String(seed || '')) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    const rnd = seed ? () => ((h = (h * 1103515245 + 12345) >>> 0) / 4294967296) : Math.random;
    const f = e;
    if (f.out === 0) out.push({ label: T('Walk outside for 10 minutes') });
    if (f.phone >= 4) out.push({ label: T('Put the phone down for 30 minutes') });
    if (f.work >= 5) out.push({ label: T('Stop work and stretch') });
    if (f.caf >= 2) out.push({ label: T('No more caffeine today') });
    if (sl < 360 || (bedM >= 60 && bedM < 360)) out.push({ label: T('Go to bed early tonight') });
    const mine = [...comforts()].map((x) => [rnd(), x]).sort((a, b) => a[0] - b[0]).map((x) => x[1]).slice(0, 3);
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
        <p class="mood-q">${T('Anything on your mind?')} <span class="opt">${T('optional')}</span></p>
        <textarea class="input mood-why" data-mwhy rows="2" maxlength="500" placeholder="${T('Write it if you want')}">${esc(f.why || '')}</textarea>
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
      ${f.why && f.why.trim() ? `<p class="mood-why-q">${esc(f.why.trim())}</p>` : ''}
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
    if (f.stress >= 50) Object.assign(entry, { work: f.work, phone: f.phone, caf: f.caf, out: f.out, move: f.move, bed: f.bed, wake: f.wake, pick: f.pick || null, why: (f.why || '').trim() || null });
    // 다시하기: 그 기록을 새 답으로 바꿔요 (날짜·시간은 그대로)
    if (f.editId) {
      return TD.store.update((s) => {
        const i = s.moods.findIndex((m) => m.id === f.editId);
        if (i < 0) return;
        const old = s.moods[i];
        s.moods[i] = Object.assign(entry, { id: old.id, date: old.date, time: old.time });
      });
    }
    TD.store.update((s) => (s.moods = s.moods || []).push(entry));
  }

  // (클릭으로 열 때 두 번째 값은 클릭 이벤트라서, 다시하기는 따로 넘겨요)
  A['mood-redo'] = (el) => openCheck(logs().find((m) => m.id === el.dataset.id));
  A['mood-open'] = () => openCheck(null);
  function openCheck(from) {
    const last = logs().filter((m) => m.bed).slice(-1)[0] || {};
    const prev = todayLogs().slice(-1)[0] || {};
    f = { step: 0, stress: prev.stress != null ? prev.stress : 30, happy: prev.happy != null ? prev.happy : 60, work: 0, phone: 0, caf: 0, out: null, move: null, bed: last.bed || '00:00', wake: last.wake || '08:00', pick: null, recs: null };
    if (from && from.id) {
      Object.assign(f, { stress: from.stress, happy: from.happy, editId: from.id });
      if (from.bed) Object.assign(f, { work: from.work, phone: from.phone, caf: from.caf, out: from.out, move: from.move, bed: from.bed, wake: from.wake, why: from.why || '' });
    }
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
          if (e.target.hasAttribute('data-mwhy')) f.why = e.target.value;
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
  }
  // 목록 수정 뒤 결과 화면으로 다시
  A['mood-reopen'] = () => {
    const keep = f;
    openCheck(null);
    f = keep;
    TD.ui.refresh();
  };

  /* ---------- 기분 기록 화면: 달력 + 흐름 그래프 + 그날 결과 ---------- */
  const byDay = () => {
    const m = {};
    logs().forEach((e) => (m[e.date] = m[e.date] || []).push(e));
    return m;
  };
  const avgOf = (list, k) => Math.round(list.reduce((a, e) => a + e[k], 0) / list.length);
  TD.views.moodDay = (d) => {
    const list = byDay()[d];
    return list ? { stress: avgOf(list, 'stress'), happy: avgOf(list, 'happy') } : null;
  };

  function entryCard(e) {
    const bar = (label, v, color) => `<div class="mood-row"><span>${label}</span><div class="mood-track"><i style="width:${v}%;background:${color}"></i></div><b>${v}</b></div>`;
    let more = '';
    if (e.bed) {
      const { rows } = flags(e);
      const bad = rows.filter((r) => r.bad);
      more = `
        ${e.why ? `<p class="mood-why-q">${esc(e.why)}</p>` : ''}
        <div class="mood-table">${rows.map((r) => `<div class="${r.bad ? 'bad' : ''}"><span>${T(r.k)}</span><b>${esc(r.v)}</b></div>`).join('')}</div>
        ${bad.length ? `<ul class="mood-flags">${bad.map((r) => `<li>${T(r.note)}</li>`).join('')}</ul>` : ''}
        <div class="mood-sec">${T('Try one of these')}</div>
        <div class="mood-recs">${recs(e, e.id).map((r) => `<button class="mood-rec ${r.glimmer ? 'gl' : ''}" data-action="mood-try" ${r.glimmer ? 'data-glimmer="1"' : ''} data-label="${esc(r.label)}">${esc(r.label)}</button>`).join('')}</div>`;
    }
    return `
      <div class="mood-entry">
        <div class="mood-entry-h"><span>${e.time}</span><span class="r"><button class="link" data-action="mood-redo" data-id="${e.id}">${T('Redo')}</button><button class="link" data-action="mood-del" data-id="${e.id}">${T('Delete')}</button></span></div>
        ${bar(T('Stress'), e.stress, COLORS.stress)}${bar(T('Happiness'), e.happy, COLORS.happy)}
        ${more}
      </div>`;
  }

  function chart(month, days) {
    const W = 600, H = 150, P = 8;
    const last = new Date(+month.slice(0, 4), +month.slice(5, 7), 0).getDate();
    const x = (day) => P + ((day - 1) / (last - 1)) * (W - 2 * P);
    const y = (v) => P + (1 - v / 100) * (H - 2 * P);
    const pts = (k) => days.map(([d, v]) => `${x(+d.slice(8)).toFixed(1)},${y(v[k]).toFixed(1)}`).join(' ');
    const dots = (k, c) => days.map(([d, v]) => `<circle cx="${x(+d.slice(8)).toFixed(1)}" cy="${y(v[k]).toFixed(1)}" r="3" fill="${c}"/>`).join('');
    return `
      <svg class="mood-chart" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="${T('Mood log')}">
        <line x1="${P}" x2="${W - P}" y1="${y(50)}" y2="${y(50)}" stroke="var(--line)" stroke-dasharray="4 4"/>
        ${days.length > 1 ? `<polyline points="${pts('happy')}" fill="none" stroke="${COLORS.happy}" stroke-width="2" vector-effect="non-scaling-stroke"/><polyline points="${pts('stress')}" fill="none" stroke="${COLORS.stress}" stroke-width="2" vector-effect="non-scaling-stroke"/>` : ''}
        ${dots('happy', COLORS.happy)}${dots('stress', COLORS.stress)}
      </svg>
      <div class="mood-axis"><span>1</span><span>${Math.ceil(last / 2)}</span><span>${last}</span></div>`;
  }

  TD.views.mood = () => {
    const today = U.today();
    const month = TD.state.moodMonth || (TD.state.moodMonth = today.slice(0, 8) + '01');
    const map = byDay();
    const ym = month.slice(0, 7);
    const days = Object.keys(map).filter((d) => d.startsWith(ym)).sort().map((d) => [d, TD.views.moodDay(d)]);
    const sel = TD.state.moodSel && TD.state.moodSel.startsWith(ym) ? TD.state.moodSel : (map[today] && today.startsWith(ym) ? today : (days.length ? days[days.length - 1][0] : today));

    const d0 = U.parse(month), y0 = d0.getFullYear(), m0 = d0.getMonth();
    const lastD = new Date(y0, m0 + 1, 0).getDate(), lead = (new Date(y0, m0, 1).getDay() + 6) % 7;
    let cells = '<span></span>'.repeat(lead);
    for (let i = 1; i <= lastD; i++) {
      const d = U.ymd(new Date(y0, m0, i)), v = TD.views.moodDay(d);
      cells += `<button class="mcell ${d === sel ? 'sel' : ''} ${d === today ? 'today' : ''}" data-action="mood-pick" data-date="${d}" aria-label="${U.fmtLong(d)}">
        <span class="n">${i}</span>
        ${v ? `<span class="mb"><i style="height:${Math.max(8, v.stress)}%;background:${COLORS.stress}"></i><i style="height:${Math.max(8, v.happy)}%;background:${COLORS.happy}"></i></span>` : '<span class="mb"></span>'}
      </button>`;
    }

    // 이번 달 정리
    const all = logs().filter((e) => e.date.startsWith(ym));
    let stats = `<p class="empty">${T('No check-ins this month')}</p>`;
    if (all.length) {
      const hi = days.filter(([, v]) => v.stress >= 50);
      const det = all.filter((e) => e.bed && e.stress >= 50);
      const cnt = {};
      det.forEach((e) => flags(e).rows.filter((r) => r.bad).forEach((r) => (cnt[r.note] = (cnt[r.note] || 0) + 1)));
      const top = Object.entries(cnt).sort((a, b) => b[1] - a[1]).slice(0, 3);
      const wd = {};
      hi.forEach(([d]) => { const k = (U.parse(d).getDay() + 6) % 7; wd[k] = (wd[k] || 0) + 1; });
      const topWd = Object.entries(wd).sort((a, b) => b[1] - a[1])[0];
      const avgN = (k) => (det.reduce((a, e) => a + e[k], 0) / det.length);
      const avgSleep = det.length ? Math.round(det.reduce((a, e) => a + sleepMin(e.bed, e.wake), 0) / det.length / 10) * 10 : 0;
      stats = `
        <div class="mood-stats">
          <div><span>${T('avg stress')}</span><b style="color:${COLORS.stress}">${avgOf(all, 'stress')}</b></div>
          <div><span>${T('avg happiness')}</span><b style="color:${COLORS.happy}">${avgOf(all, 'happy')}</b></div>
          <div><span>${T('stressed days')}</span><b>${T('{n} days', { n: hi.length })}</b></div>
        </div>
        ${det.length ? `
          <div class="mood-sec">${T('On stressed days')}</div>
          <div class="mood-table">
            <div><span>${T('Sleep')}</span><b>${fmtDur(avgSleep)}</b></div>
            <div><span>${T('Work')}</span><b>${fmtH(Math.round(avgN('work') * 10) / 10)}</b></div>
            <div><span>${T('Phone')}</span><b>${fmtH(Math.round(avgN('phone') * 10) / 10)}</b></div>
            <div><span>${T('Caffeine')}</span><b>${T('{n} cups', { n: Math.round(avgN('caf') * 10) / 10 })}</b></div>
          </div>
          ${top.length ? `<p class="mood-line"><span>${T('Most often')}</span>${top.map(([k, n]) => T('{x} ({n}×)', { x: T(k), n })).join(' · ')}</p>` : ''}
          ${topWd && hi.length >= 3 ? `<p class="mood-line"><span>${T('Heaviest weekday')}</span>${U.DOW_HEAD[topWd[0]]} · ${T('{n} days', { n: topWd[1] })}</p>` : ''}
          <p class="mood-note small">${T('Only shown for check-ins with stress 50+.')}</p>` : ''}`;
    }

    const left = `
      <section class="panel">
        <div class="ph"><span>${U.fmtMonth(month)}</span><span class="r">
          <button class="icon-btn" data-action="mood-month" data-n="-1" aria-label="${T('Previous month')}">${TD.icon('left', 15)}</button>
          <button class="icon-btn" data-action="mood-month" data-n="1" aria-label="${T('Next month')}">${TD.icon('right', 15)}</button></span></div>
        <div class="pb">
          <div class="mcal">${U.DOW_HEAD.map((d) => `<span class="dh">${d}</span>`).join('')}${cells}</div>
          ${days.length ? chart(month, days) : ''}
          <div class="mood-legend"><span><i style="background:${COLORS.stress}"></i>${T('Stress')}</span><span><i style="background:${COLORS.happy}"></i>${T('Happiness')}</span></div>
        </div>
      </section>`;
    const list = map[sel] || [];
    const right = `
      <section class="panel">
        <div class="ph"><span>${U.fmtLong(sel)}</span></div>
        <div class="pb">${list.length ? list.slice().reverse().map(entryCard).join('') : `<p class="empty">${T('No check-in this day')}</p>`}</div>
      </section>
      <section class="panel"><div class="ph"><span>${U.fmtMonth(month)}</span></div><div class="pb">${stats}</div></section>`;
    return { title: T('Mood log'), actions: `<button class="btn" data-action="mood-open">${T('Check in')}</button>`, left, right };
  };

  A['mood-try'] = (el) => {
    if (el.dataset.glimmer) return TD.views.showGlimmer();
    TD.ui.toast(T('Good. {x}', { x: el.dataset.label }));
  };
  A['mood-pick'] = (el) => { TD.state.moodSel = el.dataset.date; TD.app.render(); };
  A['mood-month'] = (el) => {
    const d = U.parse(TD.state.moodMonth);
    d.setMonth(d.getMonth() + Number(el.dataset.n));
    TD.state.moodMonth = U.ymd(d).slice(0, 8) + '01';
    TD.state.moodSel = null;
    TD.app.render();
  };
  A['mood-del'] = (el) =>
    TD.ui.confirm(T('Delete'), T('Delete this check-in?'), T('Delete'), () =>
      TD.store.update((s) => (s.moods = s.moods.filter((m) => m.id !== el.dataset.id))));
})();
