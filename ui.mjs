import { calendar, clamp, clock, terms } from './sun.mjs';

const byId = id => document.getElementById(id);
const write = (id, text) => {
  const node = byId(id);
  if (node.textContent !== text) node.textContent = text;
};
const mm = (m, digits = 1) => (m * 1000).toFixed(digits);
const pct = x => x * 100 + '%';
const pressed = (el, on) => el.setAttribute('aria-pressed', String(on));
const adjust = [
  ['h', '孔高', 'm', .001],
  ['x', '距西墙', 'm', .001],
  ['diam', '孔径', 'mm', 1]
];
const measured = [
  ['w', '开间', 'm', .001, 3, 7],
  ['d', '进深', 'm', .001, 4, 10],
  ['eave', '檐口高', 'm', .001, 2.75, 4],
  ['ridge', '屋脊高', 'm', .001, 3.3, 6],
  ['angle', '偏角', '°', .01, -35, 35],
  ['lat', '纬度', '°N', .000001, 24, 50],
  ['lon', '经度', '°E', .000001, 73, 135]
];

// Keep the rim of a circular plate within the south-facing roof.
function apertureLimits(p) {
  const slope = 2 * (p.ridge - p.eave) / p.d;
  const side = Math.ceil(p.diam / 2) / 1000;
  const dh = Math.ceil(p.diam / 2 * slope / Math.hypot(1, slope)) / 1000;
  return {
    h: [+(p.eave + dh).toFixed(3), +(p.ridge - dh).toFixed(3)],
    x: [side, +(p.w - side).toFixed(3)],
    diam: [5, 80]
  };
}

function parameters(api) {
  const fields = new Map();
  function change(key, value) {
    const p = api.get().plan.p;
    if (p[key] === value) return;
    const patch = { [key]: value };
    const limits = apertureLimits({ ...p, ...patch });
    for (const name of ['x', 'h']) {
      const v = clamp(patch[name] ?? p[name], ...limits[name]);
      if (v !== p[name]) patch[name] = v;
    }
    api.param(patch);
  }

  for (const [key, label, unit, step, min, max] of [...adjust, ...measured]) {
    const row = document.createElement(min == null ? 'div' : 'label');
    const id = 'input-' + key;
    const number = document.createElement('input');
    number.type = 'number';
    number.className = 'numeric';
    number.id = id;
    number.step = step;
    number.setAttribute('aria-label', label + '（' + unit + '）');
    let slider;
    if (min == null) {
      row.className = 'adjust';
      row.innerHTML = '<label for="' + id + '">' + label + '</label>' +
        '<div class="rail">' + (key === 'h' ? '<span id="critical"></span>' : '') +
        '<div class="cursor"></div><input class="slider" type="range"></div>';
      slider = row.querySelector('input');
      slider.id = key + '-slide';
      slider.step = step;
      slider.setAttribute('aria-label', label);
      slider.oninput = () => change(key, slider.valueAsNumber);
      byId('hole-controls').append(row);
    } else {
      number.min = min;
      number.max = max;
      row.textContent = label;
      byId('measures').append(row);
    }
    const units = document.createElement('span');
    units.className = 'unit';
    units.textContent = unit;
    row.append(number, units);
    fields.set(key, {number, slider});

    const digits = Math.round(-Math.log10(step));
    const format = p => slider ? p[key].toFixed(digits) : String(p[key]);
    function commit() {
      if (number.value !== '' && Number.isFinite(number.valueAsNumber)) {
        const value = clamp(number.valueAsNumber, +number.min, +number.max);
        change(key, +value.toFixed(digits));
      }
      number.value = format(api.get().plan.p);
    }
    if (slider) number.oninput = () => {
      if (number.value !== '' && number.validity.valid) change(key, number.valueAsNumber);
    };
    number.onkeydown = e => {
      if (e.key === 'Enter') number.blur();
    };
    number.onblur = commit;
  }
  byId('fold').onchange = e => api.param({fold:e.target.checked});

  return ({p, critical}) => {
    const limits = apertureLimits(p);
    fields.get('eave').number.max = Math.min(4, +(p.ridge - .351).toFixed(3));
    fields.get('ridge').number.min = Math.max(3.3, +(p.eave + .351).toFixed(3));
    for (const [key, {number, slider}] of fields) {
      const digits = Math.round(-Math.log10(+number.step));
      if (document.activeElement !== number)
        number.value = slider ? p[key].toFixed(digits) : String(p[key]);
      if (!slider) continue;
      const [lo, hi] = limits[key];
      slider.min = number.min = lo;
      slider.max = number.max = hi;
      slider.value = p[key];
      slider.parentNode.style.setProperty('--pos', pct((p[key]-lo)/(hi-lo)));
      if (key === 'h') {
        const mark = byId('critical');
        mark.style.left = pct(clamp((critical-lo)/(hi-lo),0,1));
        mark.hidden = critical < lo || critical > hi;
        slider.title = '临界孔高 ' + critical.toFixed(4) + ' m';
      }
    }
    byId('fold').checked = p.fold;
  };
}

// Orthographic YZ section. Dragging projects the cursor onto the south slope.
function section(api) {
  const svg = byId('drawing'), handle = byId('roof-drag');
  const attrs = (id, values) => {
    for (const [key, value] of Object.entries(values)) byId(id).setAttribute(key, value);
  };
  const path = (id, d) => attrs(id, {d});
  let projection;
  let offset = 0;
  function roofHeight(e) {
    const {left, bottom, scale, eave, slope} = projection;
    const pointer = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse());
    const y = (pointer.x - left) / scale;
    const z = (bottom - pointer.y) / scale;
    return eave + slope * (y + slope * (z - eave)) / (1 + slope * slope);
  }
  function move(e) {
    const p = api.get().plan.p;
    const h = clamp(+(roofHeight(e) + offset).toFixed(3), ...apertureLimits(p).h);
    if (p.h !== h) api.param({h});
  }
  handle.onpointerdown = e => {
    if (e.button !== 0) return;
    e.preventDefault();
    handle.setPointerCapture(e.pointerId);
    offset = e.target.closest('#hole') ? api.get().plan.p.h - roofHeight(e) : 0;
    move(e);
  };
  handle.onpointermove = e => {
    if (handle.hasPointerCapture(e.pointerId)) move(e);
  };
  return plan => {
    const {p, O, slope, summer, winter, purlins, north, bend, lineLength} = plan;
    const {eave, ridge, d} = p;
    const scale = Math.min(141 / ridge, 254 / d), bottom = 154, left = (312 - d * scale) / 2;
    projection = {scale, bottom, left, eave, slope};
    const x = y => left + y * scale;
    const z = h => bottom - h * scale;
    const point = (y, h) => x(y) + ' ' + z(h);
    const hole = point(O[1], p.h);
    path('house', 'M' + point(0,0) + 'L' + point(0,eave) + 'L' + point(d/2,ridge) + 'L' + point(d,eave) + 'L' + point(d,0) + 'Z');
    path('eaves', 'M' + point(-.75,eave-.75*slope) + 'L' + point(d/2,ridge) + 'L' + point(d,eave));
    path('window', 'M' + point(0,.86) + 'L' + point(0,2.62));
    path('slope-hit', 'M' + point(0,eave) + 'L' + point(d/2,ridge));
    byId('purlins').innerHTML = purlins.map(q =>
      '<circle cx="' + x(q.y) + '" cy="' + z(q.z) + '" r="' + q.r*scale + '"/>').join('');
    path('plumb', 'M' + hole + 'V' + bottom);
    const lengthOnFloor = (bend[1] - O[1]) / north[1];
    path('copper-line', 'M' + point(O[1],0) + 'H' + x(O[1] + Math.min(lineLength,lengthOnFloor)*north[1]) + 'V' + z(Math.max(0, lineLength-lengthOnFloor)));
    attrs('hole', {transform:'translate(' + hole + ')'});
    attrs('south', {x:left-8,y:bottom-7});
    attrs('north', {x:x(d)+8,y:bottom-7});
    attrs('foot', {x:Math.min(x(O[1])-6,x(summer.xyz[1])-18), y:bottom+18});
    for (const [name, q] of [['summer',summer],['winter',winter]]) {
      const [, y, h] = q.xyz;
      path(name + '-line', 'M' + hole + 'L' + point(y,h));
      attrs(name + '-line', {'stroke-dasharray':q.blocked ? '4 2' : 'none'});
      attrs(name + '-point', {cx:x(y), cy:z(h)});
      const wall = q.face !== '地面' && h*scale>14;
      const near = Math.abs(x(winter.xyz[1]) - x(summer.xyz[1])) < 32;
      const px = wall ? x(y) - 21 : near && name === 'winter' ? x(summer.xyz[1]) + 32 : x(y);
      attrs(name + '-label', {x:clamp(px,16,296), y:wall ? z(h)+13 : bottom+18});
    }
    attrs('winter-point', {fill:plan.gap<0 ? '#9d2d1a' : '#436163'});
  };
}

function readings(plan) {
  const {O, gap, summer, winter, lineLength, critical, pins, warnings} = plan;
  write('position', mm(O[1]) + ' / ' + mm(O[0]) + ' mm');
  const side = ['西墙','东墙'].includes(winter.face);
  byId('gap-row').classList.toggle('warning', side || gap<0);
  write('gap', side ? '先到' + winter.face : gap<0 ? '越墙脚 ' + mm(-gap) + ' mm' : mm(gap) + ' mm');
  if (winter.face === '北墙') byId('gap').title = '钉心高出墙脚 ' + mm(winter.xyz[2]) + ' mm';
  else byId('gap').removeAttribute('title');
  write('offset', summer.face !== '地面' ? '先到' + summer.face : mm(summer.distance) + ' mm');
  write('threshold', critical.toFixed(4) + ' m');
  for (const [i, key] of ['width', 'length'].entries()) {
    const sizes = pins.map(q => q.size[i]);
    write(key, mm(Math.min(...sizes)) + ' – ' + mm(Math.max(...sizes)) + ' mm');
  }
  write('line-length', mm(lineLength) + ' mm');
  const notes = warnings.map(message => {
    const line = document.createElement('div');
    line.textContent = message;
    return line;
  });
  byId('alerts').replaceChildren(...notes);
}

function timeline(api) {
  const hours = byId('hour-slide'), days = byId('date-slide'), picker = byId('day-picker');
  const yearRail = byId('year-axis'), hourRail = byId('hour-axis');
  const dayMs = 86400000;
  const termButtons = terms.map((name, index) => {
    const button = document.createElement('button');
    button.className = 'term' + (index%6 === 5 ? ' pivot' : '');
    button.textContent = name;
    button.onclick = () => api.date(events[index].date, true);
    byId('terms').append(button);
    return button;
  });
  let events, year, jan, span, lastDate, lastDay, lastPlaying, lastNoon;
  function setYear(y) {
    year = y;
    jan = Date.UTC(year,0,1);
    span = (Date.UTC(year+1,0,1)-jan) / dayMs - 1;
    days.max = span;
    events = calendar(year);
    yearRail.style.setProperty('--week',pct(7 / span));
    events.forEach(({name, date, day}, i) => {
      const tick = termButtons[i];
      tick.style.left = pct(day/span);
      tick.title = name + ' · ' + date + ' · 真太阳时正午';
    });
  }
  picker.min = '1901-01-01';
  picker.max = '2099-12-31';
  picker.onchange = () => {
    if (picker.value && picker.validity.valid) api.date(picker.value);
    else picker.value = api.get().date;
  };
  days.oninput = () => {
    const date = new Date(jan + days.valueAsNumber * dayMs).toISOString().slice(0,10);
    api.date(date);
  };
  // A direct click on a tick acts like its printed name. Dragging stays continuous.
  let downX;
  days.onpointerdown = e => { downX = e.clientX; };
  days.onpointerup = e => {
    if (Math.abs(e.clientX - downX) > 2) return;
    const bounds = yearRail.getBoundingClientRect();
    const pos = e.clientX - bounds.left;
    const event = events.find(t => Math.abs(t.day / span * bounds.width - pos) < Math.min(6,bounds.width / 65));
    if (event) api.date(event.date, true);
  };
  hours.oninput = () => {
    const minute = Math.min(1439, hours.valueAsNumber);
    const noon = api.get().day.noon;
    api.minute(Math.abs(minute - noon) <= .51 ? 'noon' : minute);
  };
  hours.onpointerup = e => {
    const bounds = hourRail.getBoundingClientRect();
    if (Math.abs(e.clientX - bounds.left - api.get().day.noon / 1440 * bounds.width) < 4)
      api.minute('noon');
  };
  for (const mode of ['day','year'])
    byId('play-' + mode).onclick = () => api.play(api.get().playing === mode ? '' : mode);
  byId('noon').onclick = () => api.minute('noon');

  return ({date,minute,sun,day,playing}) => {
    if (date !== lastDate) {
      lastDate = date;
      if (+date.slice(0,4) !== year) setYear(+date.slice(0,4));
      picker.value = date;
      write('day-text',date.replaceAll('-','.'));
      byId('day-text').dateTime = date;
      const n = (Date.parse(date)-jan)/dayMs;
      const term = events.findLast(t => t.day <= n);
      const name = term?.name ?? '冬至';
      write('term-now', name);
      byId('term-now').title = term?.date === date ? '今日交节' : name + '期间';
      days.value = n;
      days.setAttribute('aria-valuetext', date + ' ' + name);
      yearRail.style.setProperty('--pos',pct(n/span));
      for (const [i, button] of termButtons.entries()) {
        if (i === (term?.i ?? 23)) button.setAttribute('aria-current', term?.date === date ? 'date' : 'true');
        else button.removeAttribute('aria-current');
      }
    }
    if (!lastDay || day.rise !== lastDay.rise || day.set !== lastDay.set || day.noon !== lastDay.noon) {
      lastDay = day;
      for (const key of ['rise','set','noon']) hourRail.style.setProperty('--' + key, pct(day[key]/1440));
      for (const key of ['rise','set']) byId(key).querySelector('time').textContent = clock(Math.round(day[key])).slice(0,5);
      byId('noon').title = '真太阳时正午 · 北京时间 ' + clock(day.noon);
      hours.title = '北京时间 · 真太阳时正午 ' + clock(day.noon);
    }
    const time = clock(minute);
    write('local-time',time);
    write('alt',sun.alt.toFixed(2) + '°');
    write('az',sun.az.toFixed(2) + '°');
    hours.value = Math.round(minute);
    hours.setAttribute('aria-valuetext',time);
    hourRail.style.setProperty('--pos', pct(minute/1440));
    const isNoon = Math.abs(minute-day.noon) < 1/120;
    if (isNoon !== lastNoon) {
      lastNoon = isNoon;
      hourRail.classList.toggle('exact',isNoon);
      pressed(byId('noon'),isNoon);
    }
    if (lastPlaying !== playing) {
      lastPlaying = playing;
      for (const mode of ['day','year']) pressed(byId('play-' + mode),playing === mode);
    }
  };
}

function pinTag(pin, clientX, clientY) {
  const tip = byId('pin-tip');
  if (!pin || byId('ui').hidden) {
    tip.hidden = true;
    return;
  }
  if (tip.pin !== pin) {
    tip.pin = pin;
    const title = document.createElement('strong');
    title.textContent = pin.names.join(' · ');
    const list = document.createElement('dl');
    function row(label, value) {
      const line = document.createElement('div');
      const dt = document.createElement('dt'), dd = document.createElement('dd');
      dt.textContent = label;
      dd.textContent = value;
      line.append(dt,dd);
      list.append(line);
    }
    row('沿线距 O', mm(pin.s) + ' mm');
    row('光斑宽 × 长',pin.size.map(s => mm(s)).join(' × ') + ' mm');
    for (const {delta, date} of pin.deviations) {
      row(date + ' 正午偏差', (delta>0 ? '+' : '') + mm(delta,2) + ' mm');
    }
    if (pin.blocked || !pin.valid) row('提醒', pin.blocked ? '桁条挡光' : '不可放样');
    tip.replaceChildren(title,list);
  }
  tip.hidden = false;
  const w = tip.offsetWidth, h = tip.offsetHeight;
  const x = clientX + w + 26 < innerWidth ? clientX+15 : clientX-w-15;
  const y = clientY - h - 18 > 0 ? clientY-h-14 : clientY+18;
  tip.style.left = clamp(x,8,innerWidth-w-8) + 'px';
  tip.style.top = clamp(y,8,innerHeight-h-8) + 'px';
}

export function ui(api) {
  const root = byId('ui'), panel = byId('panel');
  const setControls = parameters(api);
  const setSection = section(api);
  const setDate = timeline(api);
  const views = new Map();
  for (const [key, labels] of [
    ['wide', '全貌 茶室 天井 铜线 光柱 铜钉'],
    ['detail', '茶席 条案 书案 博古 侧光 仰望']
  ]) {
    for (const name of labels.split(' ')) {
      const button = document.createElement('button');
      button.textContent = name;
      button.onclick = () => {
        if (innerWidth<=760) openPanel(false);
        api.camera(name);
      };
      byId(key).append(button);
      views.set(name,button);
    }
  }
  const zones = byId('zones');
  zones.onchange = () => api.isolate(zones.value);
  for (const button of panel.querySelectorAll('[data-save]')) {
    button.onclick = () => api.download(button.dataset.save);
  }
  function openPanel(on) {
    root.classList.toggle('open',on);
    byId('open').setAttribute('aria-expanded',String(on));
    panel.inert = !on;
    if (!on) byId('open').focus({preventScroll:true});
    window.dispatchEvent(new Event('resize'));
  }
  byId('open').onclick = () => openPanel(true);
  byId('close').onclick = () => openPanel(false);
  window.addEventListener('keydown', e => {
    if (e.key === 'Escape' && root.classList.contains('open') && !root.hidden) openPanel(false);
  });
  let lastPlan, lastCamera, lastZones, lastHide;
  function update(state) {
    const {plan,camera,hide,zone,hit} = state;
    if (hide !== lastHide) {
      root.hidden = !!hide;
      if (hide) pinTag(null);
      const resize = lastHide != null && root.classList.contains('open');
      lastHide = hide;
      if (resize) window.dispatchEvent(new Event('resize'));
    }
    if (camera !== lastCamera) {
      lastCamera = camera;
      for (const [name, button] of views) pressed(button, camera === name);
    }
    root.classList.toggle('near', camera !== '全貌' || state.sun.alt < 0);
    if (lastPlan !== plan) {
      lastPlan = plan;
      setSection(plan);
      setControls(plan);
      readings(plan);
      pinTag(null);
    }
    const key = state.zones.join('\n');
    if (key !== lastZones) {
      lastZones = key;
      zones.replaceChildren(new Option('全部分区',''), ...state.zones.map(s => new Option(s,s)));
    }
    if (zones.value !== zone) zones.value = zone;
    write('hit',hit || '—');
    setDate(state);
  }
  function ready() {
    const veil = byId('veil');
    veil.addEventListener('transitionend', () => veil.remove(), {once:true});
    veil.classList.add('done');
  }
  if (new URLSearchParams(location.search).get('panel') === '1') {
    root.classList.add('open');
    panel.inert = false;
    byId('open').setAttribute('aria-expanded','true');
  }
  return {update,ready,tooltip:pinTag};
}
