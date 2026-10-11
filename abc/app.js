// ABC Score: a small editor for ABC notation. The ABC text is the document:
// every edit rewrites one slice of it, then abcjs draws the score from it and
// turns it into the notes the built-in synth plays.
(() => {
'use strict';

const STORE = 'abc-score';
const DEFAULT_ABC = `X:1
T:Ode to Joy
C:L. van Beethoven
M:4/4
L:1/4
Q:1/4=110
K:D
F F G A | A G F E | D D E F | F3/2 E/ E2 |
F F G A | A G F E | D D E F | E3/2 D/ D2 |]
`;
const BLANK_ABC = `X:1
T:Untitled
M:4/4
L:1/8
Q:1/4=100
K:C
C2 D2 E2 F2 | G8 |]
`;

const HOLD_MS = 280;   // touch: hold this long on a note to drag its pitch
const SWIPE_PX = 36;   // horizontal travel that counts as a swipe
const STEP_PX = 14;    // vertical travel per pitch step while dragging
const SLOP_PX = 8;     // movement below this is still a tap

const $ = id => document.getElementById(id);
const wrap = $('paper-wrap'), paper = $('paper'), ta = $('abc'), playBtn = $('play');
const coarse = matchMedia('(pointer: coarse)').matches;

let abc = load();
let tune = null;       // abcjs visual object of the first tune
let notes = [];        // notes and rests in text order: {start, end, p, rest, nodes}
let selStart = -1;     // startChar of the selected note (survives re-renders)

// ---------- ABC note text ----------

// Everything that can sit in front of a note: chord symbols, decorations,
// grace notes, slur and tuplet openers.
const PREFIX = /^(?:"[^"]*"|![^!]*!|\+[^+]*\+|\{[^}]*\}|\(\d*(?::\d*)*|[.~HLMOPSTuv]|\s)*/;
const BODY = /^(\[[^\]]*\]|(?:\^\^|\^|__|_|=)?[A-Ga-g][',]*|[zxZX])(\d*\/*\d*)/;
const PITCH = /(\^\^|\^|__|_|=)?([A-Ga-g])([',]*)/g;
const LETTERS = 'CDEFGAB';
const MIN_STEP = 7, MAX_STEP = 62;   // C,,, .. b'''

// Splits a note's source text into prefix, body (pitch, chord or rest),
// duration and whatever follows (ties, slur ends, spaces).
function parseNote(text) {
    const pre = text.match(PREFIX)[0];
    const m = text.slice(pre.length).match(BODY);
    if (!m) return null;
    return { pre, body: m[1], dur: m[2], tail: text.slice(pre.length + m[0].length) };
}

const isRestBody = body => /^[zxZX]$/.test(body);

function toStep(letter, marks) {
    let oct = letter >= 'a' ? 5 : 4;
    for (const c of marks) oct += c === "'" ? 1 : -1;
    return oct * 7 + LETTERS.indexOf(letter.toUpperCase());
}

function fromStep(step) {
    const oct = Math.floor(step / 7), L = LETTERS[step - oct * 7];
    return oct >= 5 ? L.toLowerCase() + "'".repeat(oct - 5) : L + ','.repeat(4 - oct);
}

// Durations are fractions of the L: unit: "" 1, "2" 2, "/" 1/2, "3/2", "//" 1/4.
function parseDur(s) {
    const m = s.match(/^(\d*)(\/*)(\d*)$/);
    const num = m[1] ? +m[1] : 1;
    let den = 1;
    if (m[2]) den = m[3] ? +m[3] * 2 ** (m[2].length - 1) : 2 ** m[2].length;
    return [num, den];
}

const gcd = (a, b) => b ? gcd(b, a % b) : a;

function fmtDur([n, d]) {
    const g = gcd(n, d);
    n /= g; d /= g;
    if (d === 1) return n === 1 ? '' : String(n);
    if (n === 1 && d === 2) return '/';
    return (n === 1 ? '' : n) + '/' + d;
}

// ---------- Rendering ----------

function render() {
    const w = wrap.clientWidth;
    const narrow = w < 600;
    const scale = narrow ? 1.3 : 1.05;
    const result = ABCJS.renderAbc(paper, abc, {
        add_classes: true,
        scale,
        staffwidth: Math.max(220, Math.floor(w / scale) - 40),
        wrap: { minSpacing: 1.8, maxSpacing: 2.7, preferredMeasuresPerLine: narrow ? 2 : 4 },
        paddingleft: 12, paddingright: 12, paddingtop: 6, paddingbottom: 6,
    });
    tune = result[0] || null;
    notes = tune ? collect(tune) : [];
    paintSel();
    updateTools();
    const warn = $('warn');
    const msgs = (tune && tune.warnings) || [];
    warn.hidden = !msgs.length;
    warn.textContent = msgs.map(s => s.replace(/<[^>]*>/g, '')).join('\n');
}

function collect(t) {
    const list = [];
    for (const line of t.lines) {
        if (!line.staff) continue;
        for (const st of line.staff) for (const voice of st.voices) for (const el of voice) {
            if (el.el_type !== 'note' || el.startChar == null) continue;
            const p = parseNote(abc.slice(el.startChar, el.endChar));
            if (!p) continue;
            list.push({
                start: el.startChar, end: el.endChar, p,
                rest: isRestBody(p.body),
                nodes: (el.abselem && el.abselem.elemset) || [],
            });
        }
    }
    return list.sort((a, b) => a.start - b.start);
}

const selected = () => notes.find(n => n.start === selStart) || null;
const selIndex = () => notes.findIndex(n => n.start === selStart);

function paintSel() {
    paper.querySelectorAll('.sel').forEach(e => e.classList.remove('sel'));
    const n = selected();
    if (n) n.nodes.forEach(e => e.classList.add('sel'));
}

function updateTools() {
    const n = selected();
    document.querySelectorAll('.tools .btn').forEach(b => {
        const a = b.dataset.act;
        b.disabled = a === 'prev' || a === 'next' ? !notes.length
            : !n || (n.rest && /^(flat|natural|sharp)$/.test(a));
    });
    $('undo').disabled = !past.length;
    $('redo').disabled = !future.length;
}

function select(start, preview = true) {
    selStart = start;
    paintSel();
    updateTools();
    if (preview) previewSel();
}

// ---------- History and saving ----------

const past = [], future = [];
let lastMerge = null;

function pushHistory(merge) {
    if (merge && merge === lastMerge) return;
    past.push({ abc, selStart });
    if (past.length > 300) past.shift();
    future.length = 0;
    lastMerge = merge || null;
}

function restore(from, to) {
    if (!from.length) return;
    to.push({ abc, selStart });
    ({ abc, selStart } = from.pop());
    lastMerge = null;
    changed();
}

const undo = () => restore(past, future);
const redo = () => restore(future, past);

function changed({ fromText = false } = {}) {
    stop();
    render();
    if (!fromText) ta.value = abc;
    try { localStorage.setItem(STORE, abc); } catch (e) { /* private mode */ }
}

function load() {
    try { return localStorage.getItem(STORE) || DEFAULT_ABC; } catch (e) { return DEFAULT_ABC; }
}

function replaceRange(start, end, text, newSel, merge) {
    pushHistory(merge);
    abc = abc.slice(0, start) + text + abc.slice(end);
    selStart = newSel;
    changed();
}

// ---------- Edits ----------

// Rewrites the selected note through fn(parts); fn returns false to skip.
function rewrite(fn, merge) {
    const n = selected();
    if (!n) return false;
    const p = { ...n.p };
    if (fn(p, n) === false) return false;
    const text = p.pre + p.body + p.dur + p.tail;
    if (text === abc.slice(n.start, n.end)) return false;
    replaceRange(n.start, n.end, text, n.start, merge);
    previewSel();
    return true;
}

// Moves a note (or every note of a chord) one staff step, so it follows the key.
function pitchStep(dir, merge) {
    rewrite(p => {
        if (isRestBody(p.body)) return false;
        p.body = p.body.replace(PITCH, (all, acc, L, marks) =>
            fromStep(Math.min(MAX_STEP, Math.max(MIN_STEP, toStep(L, marks) + dir))));
    }, merge);
}

function accidental(kind) {
    rewrite(p => {
        if (isRestBody(p.body)) return false;
        p.body = p.body.replace(PITCH, (all, acc, L, marks) => (acc === kind ? '' : kind) + L + marks);
    });
}

function scaleDur(up) {
    rewrite(p => {
        const [n, d] = parseDur(p.dur);
        const v = n / d;
        if (up ? v >= 16 : v <= 1 / 16) return false;
        p.dur = fmtDur(up ? [n * 2, d] : [n, d * 2]);
    });
}

function toggleDot() {
    rewrite(p => {
        const [n, d] = parseDur(p.dur);
        p.dur = fmtDur(n % 3 === 0 ? [n * 2, d * 3] : [n * 3, d * 2]);
    });
}

function toggleRest() {
    rewrite((p, n) => {
        if (n.rest) {
            const before = notes.slice(0, selIndex()).reverse().find(m => !m.rest);
            p.body = before ? before.p.body : 'B';
        } else {
            p.body = 'z';
        }
    });
}

// Where new text goes after the selected note: past its ties and slur ends,
// before the spaces that follow it.
const afterNote = n => n.start + abc.slice(n.start, n.end).trimEnd().length;

function insertNote() {
    const n = selected();
    if (!n) return;
    const at = afterNote(n);
    replaceRange(at, at, n.p.body + n.p.dur, at);
    previewSel();
}

function insertBar() {
    const n = selected();
    if (!n) return;
    const at = afterNote(n);
    if (/^\s*[|:\]]/.test(abc.slice(at))) return toast('Already a bar line here');
    replaceRange(at, at, ' |', n.start);
}

function deleteNote() {
    const i = selIndex();
    if (i < 0) return;
    const n = notes[i], cut = afterNote(n) - n.start;
    const next = notes[i + 1], prev = notes[i - 1];
    const newSel = next ? next.start - cut : prev ? prev.start : -1;
    replaceRange(n.start, n.start + cut, '', newSel);
}

function move(dir) {
    if (!notes.length) return;
    const i = selIndex();
    const j = i < 0 ? (dir > 0 ? 0 : notes.length - 1) : Math.min(notes.length - 1, Math.max(0, i + dir));
    select(notes[j].start);
    reveal(notes[j]);
}

function act(name) {
    if (name === 'prev') return move(-1);
    if (name === 'next') return move(1);
    if (!selected()) {
        if (notes.length) select(notes[0].start);
        return;
    }
    switch (name) {
        case 'up': return pitchStep(1);
        case 'down': return pitchStep(-1);
        case 'longer': return scaleDur(true);
        case 'shorter': return scaleDur(false);
        case 'sharp': return accidental('^');
        case 'flat': return accidental('_');
        case 'natural': return accidental('=');
        case 'dot': return toggleDot();
        case 'rest': return toggleRest();
        case 'insert': return insertNote();
        case 'bar': return insertBar();
        case 'delete': return deleteNote();
    }
}

function reveal(n) {
    const node = n && n.nodes[0];
    if (!node) return;
    const r = node.getBoundingClientRect();
    const top = 64, bottom = innerHeight - 80;
    if (r.top < top || r.bottom > bottom) node.scrollIntoView({ block: 'center', behavior: 'smooth' });
}

// ---------- Sound ----------

let ctx = null, master = null;

function audio() {
    if (!ctx) {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
        const comp = ctx.createDynamicsCompressor();
        master = ctx.createGain();
        master.gain.value = 0.6;
        master.connect(comp).connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
}

// A plucked, piano-ish tone: a triangle with a soft octave, quick attack, slow decay.
function tone(midi, when, dur, volume, out) {
    const c = audio(), f = 440 * 2 ** ((midi - 69) / 12), v = (volume || 90) / 127 * 0.3;
    const end = when + Math.max(dur, 0.06);
    const g = c.createGain();
    g.gain.setValueAtTime(0, when);
    g.gain.linearRampToValueAtTime(v, when + 0.008);
    g.gain.setTargetAtTime(v * 0.3, when + 0.008, 0.4);
    g.gain.setTargetAtTime(0, end, 0.05);
    g.connect(out || master);
    for (const [type, mult, amp] of [['triangle', 1, 1], ['sine', 2, 0.2]]) {
        const o = c.createOscillator(), og = c.createGain();
        o.type = type;
        o.frequency.value = f * mult;
        og.gain.value = amp;
        o.connect(og).connect(g);
        o.start(when);
        o.stop(end + 0.4);
    }
}

function secPerWhole() {
    const bar = tune.getBarLength(), mpm = tune.millisecondsPerMeasure();
    return bar > 0 && mpm > 0 ? mpm / 1000 / bar : 2;
}

function noteEvents() {
    const events = [];
    for (const track of tune.setUpAudio().tracks)
        for (const e of track) if (e.cmd === 'note' && e.pitch != null) events.push(e);
    return events.sort((a, b) => a.start - b.start);
}

function previewSel() {
    const n = selected();
    if (!n || n.rest || !tune) return;
    const spw = secPerWhole(), c = audio();
    const evs = noteEvents().filter(e => e.startChar === n.start);
    const first = evs.length && evs[0].start;
    for (const e of evs) if (e.start === first)
        tone(e.pitch, c.currentTime + 0.01, Math.min(e.duration * spw, 1.2), e.volume);
}

let playing = null;

function play() {
    if (playing) return stop();
    if (!tune) return;
    const c = audio(), spw = secPerWhole();
    let events = noteEvents();
    if (!events.length) return;
    // Start from the selected note, if any
    const s = selected();
    const at = s && events.find(e => e.startChar >= s.start);
    const from = at ? at.start : 0;
    events = events.filter(e => e.start >= from - 1e-9);
    const bus = c.createGain();
    bus.connect(master);
    const t0 = c.currentTime + 0.1;
    const last = Math.max(...events.map(e => e.start + e.duration));
    playing = { bus, t0, from, spw, events, next: 0, lit: new Set(), raf: 0, timer: 0 };
    // Schedule a little ahead of time; draw the moving highlight every frame
    const schedule = () => {
        const p = playing;
        const horizon = (c.currentTime - p.t0 + 0.3) / spw + from;
        while (p.next < events.length && events[p.next].start < horizon) {
            const e = events[p.next++];
            tone(e.pitch, p.t0 + (e.start - from) * spw, e.duration * spw, e.volume, bus);
        }
        p.timer = setTimeout(schedule, 60);
    };
    const draw = () => {
        const p = playing;
        const t = (c.currentTime - p.t0) / spw + from;
        if (t > last) return stop();
        const now = new Set(events.filter(e => e.start <= t && t < e.start + e.duration).map(e => e.startChar));
        for (const sc of p.lit) if (!now.has(sc)) light(sc, false);
        for (const sc of now) if (!p.lit.has(sc)) { light(sc, true); reveal(notes.find(n => n.start === sc)); }
        p.lit = now;
        p.raf = requestAnimationFrame(draw);
    };
    schedule();
    draw();
    playBtn.textContent = '■';
    playBtn.classList.add('on');
}

function light(startChar, on) {
    const n = notes.find(x => x.start === startChar);
    if (n) n.nodes.forEach(e => e.classList.toggle('playing', on));
}

function stop() {
    if (!playing) return;
    const p = playing;
    playing = null;
    clearTimeout(p.timer);
    cancelAnimationFrame(p.raf);
    p.bus.gain.setTargetAtTime(0, ctx.currentTime, 0.02);
    setTimeout(() => p.bus.disconnect(), 300);
    paper.querySelectorAll('.playing').forEach(e => e.classList.remove('playing'));
    playBtn.textContent = '▶';
    playBtn.classList.remove('on');
}

// ---------- Touch and mouse on the score ----------
// Tap: select. Swipe right / left: longer / shorter.
// Touch: hold, then drag up / down for pitch. Mouse: drag up / down for pitch.
// A quick vertical drag with a finger still scrolls the page.

function hitTest(x, y) {
    let best = null, bestD = Infinity;
    for (const n of notes) for (const node of n.nodes) {
        const r = node.getBoundingClientRect();
        if (x < r.left - 14 || x > r.right + 14 || y < r.top - 24 || y > r.bottom + 24) continue;
        const d = Math.abs(x - (r.left + r.right) / 2) + 0.3 * Math.abs(y - (r.top + r.bottom) / 2);
        if (d < bestD) { bestD = d; best = n; }
    }
    return best;
}

let gesture = null;

wrap.addEventListener('pointerdown', e => {
    if (e.button !== 0) return;
    wrap.focus({ preventScroll: true });
    const n = hitTest(e.clientX, e.clientY);
    if (!n) { gesture = null; return; }
    gesture = {
        id: e.pointerId, touch: e.pointerType !== 'mouse', start: n.start,
        x0: e.clientX, y0: e.clientY, y: e.clientY, mode: 'pending', timer: 0,
    };
    wrap.setPointerCapture(e.pointerId);
    if (gesture.touch) gesture.timer = setTimeout(() => {
        if (gesture && gesture.mode === 'pending') startPitchDrag(gesture.y);
    }, HOLD_MS);
});

// Owning the touch from its start keeps the page from scrolling under a pitch drag
wrap.addEventListener('touchstart', e => { if (gesture && gesture.touch) e.preventDefault(); }, { passive: false });
wrap.addEventListener('contextmenu', e => e.preventDefault());

function startPitchDrag(y) {
    const g = gesture;
    g.mode = 'pitch';
    g.y = y;
    g.merge = 'drag' + performance.now();
    select(g.start);
    wrap.classList.add('dragging');
    if (navigator.vibrate) navigator.vibrate(12);
}

wrap.addEventListener('pointermove', e => {
    const g = gesture;
    if (!g || e.pointerId !== g.id) return;
    const dx = e.clientX - g.x0, dy = e.clientY - g.y0;
    if (g.mode === 'pending' && Math.hypot(dx, dy) > SLOP_PX) {
        clearTimeout(g.timer);
        if (Math.abs(dx) > Math.abs(dy)) g.mode = 'swipe';
        else if (g.touch) g.mode = 'scroll';
        else startPitchDrag(g.y0);
    }
    if (g.mode === 'swipe' && Math.abs(dx) >= SWIPE_PX && Math.abs(dx) > 1.5 * Math.abs(dy)) {
        g.mode = 'done';
        select(g.start, false);
        scaleDur(dx > 0);
    } else if (g.mode === 'scroll') {
        scrollBy(0, g.y - e.clientY);
        g.y = e.clientY;
    } else if (g.mode === 'pitch') {
        while (Math.abs(g.y - e.clientY) >= STEP_PX) {
            const dir = g.y > e.clientY ? 1 : -1;
            g.y -= dir * STEP_PX;
            pitchStep(dir, g.merge);
        }
    }
});

function endGesture(e) {
    const g = gesture;
    if (!g || e.pointerId !== g.id) return;
    clearTimeout(g.timer);
    if (g.mode === 'pending' && e.type === 'pointerup') select(g.start);
    wrap.classList.remove('dragging');
    gesture = null;
}

wrap.addEventListener('pointerup', endGesture);
wrap.addEventListener('pointercancel', endGesture);

// ---------- Keyboard ----------

const KEYS = {
    ArrowUp: 'up', ArrowDown: 'down', ArrowRight: 'longer', ArrowLeft: 'shorter',
    '.': 'dot', '^': 'sharp', '_': 'flat', '=': 'natural', r: 'rest', R: 'rest',
    n: 'insert', N: 'insert', '+': 'insert', '|': 'bar', Backspace: 'delete', Delete: 'delete',
};

document.addEventListener('keydown', e => {
    const t = e.target;
    if (t.matches('textarea, input')) return;
    if (t.matches('button, a, summary, label') && (e.key === ' ' || e.key === 'Enter')) return;
    if (e.ctrlKey || e.metaKey) {
        const k = e.key.toLowerCase();
        if (k === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); }
        else if (k === 'y') { e.preventDefault(); redo(); }
        return;
    }
    if (e.altKey) return;
    let name = KEYS[e.key];
    if (e.shiftKey && e.key === 'ArrowUp') name = 'sharp';
    if (e.shiftKey && e.key === 'ArrowDown') name = 'flat';
    if (e.key === 'Tab') name = e.shiftKey ? 'prev' : 'next';
    if (e.key === ' ') { e.preventDefault(); return play(); }
    if (e.key === 'Escape') return select(-1, false);
    if (!name) return;
    e.preventDefault();
    act(name);
});

// ---------- Buttons, text, files ----------

document.querySelectorAll('.tools .btn').forEach(b => b.addEventListener('click', () => act(b.dataset.act)));
playBtn.addEventListener('click', play);
$('undo').addEventListener('click', undo);
$('redo').addEventListener('click', redo);

let typing = 0;
ta.addEventListener('input', () => {
    clearTimeout(typing);
    typing = setTimeout(() => {
        if (ta.value === abc) return;
        pushHistory('text');
        abc = ta.value;
        changed({ fromText: true });
    }, 250);
});

function fileName(ext) {
    const m = abc.match(/^T:\s*(.+)$/m);
    const base = (m ? m[1] : 'score').trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    return (base || 'score') + ext;
}

function download(data, type, ext) {
    const url = URL.createObjectURL(new Blob([data], { type }));
    const a = Object.assign(document.createElement('a'), { href: url, download: fileName(ext) });
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

$('copy').addEventListener('click', () => {
    const done = () => toast('ABC copied');
    if (navigator.clipboard) navigator.clipboard.writeText(abc).then(done, () => { ta.select(); document.execCommand('copy'); done(); });
    else { ta.select(); document.execCommand('copy'); done(); }
});
$('save-abc').addEventListener('click', () => download(abc, 'text/vnd.abc', '.abc'));
$('save-midi').addEventListener('click', () => {
    const midi = ABCJS.synth.getMidiFile(abc, { midiOutputType: 'binary' })[0];
    if (midi) download(midi, 'audio/midi', '.mid');
});
$('open').addEventListener('change', e => {
    const f = e.target.files[0];
    if (!f) return;
    f.text().then(text => {
        pushHistory();
        abc = text;
        selStart = -1;
        changed();
        toast('Opened ' + f.name);
    });
    e.target.value = '';
});
$('reset').addEventListener('click', () => {
    pushHistory();
    abc = BLANK_ABC;
    selStart = -1;
    changed();
    toast('New score (Undo brings the old one back)');
});

let toastEl = null, toastTimer = 0;
function toast(msg) {
    if (!toastEl) toastEl = document.body.appendChild(Object.assign(document.createElement('div'), { className: 'toast' }));
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 1800);
}

$('hint').textContent = coarse
    ? 'Tap a note · swipe → longer, ← shorter · hold and drag ↕ for pitch'
    : 'Click a note · ↑↓ pitch · → longer, ← shorter · Tab next note · Space plays · drag a note ↕ for pitch';
wrap.tabIndex = 0;

let lastWidth = 0, resizing = 0;
addEventListener('resize', () => {
    clearTimeout(resizing);
    resizing = setTimeout(() => { if (wrap.clientWidth !== lastWidth) { lastWidth = wrap.clientWidth; render(); } }, 150);
});

ta.value = abc;
lastWidth = wrap.clientWidth;
render();

// For tests and the console
window.abcScore = { get abc() { return abc; }, get notes() { return notes; }, get sel() { return selStart; }, act, select, parseDur, fmtDur };
})();
