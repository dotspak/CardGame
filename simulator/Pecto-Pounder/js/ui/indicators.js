function startArrow(type) {
    const l = find(selected);
    if (!l || l.zone !== 'board') {
        note('Select a board card first.');
        return;
    }
    mode = type;
    sources = [selected];
    note(type === 'attack' ? 'Attack: click enemy target or life total. Shift-click friendly cards to combine.' : 'Activation: click a target, or click Mark only.');
    render();
}
function endArrow(to) {
    if (!mode || !sources.length)
        return;
    const type = mode, from = [...sources];
    change(`${type === 'attack' ? 'Attack' : 'Activation'} indicated (${from.length} source${from.length > 1 ? 's' : ''})`, () => {
        for (const id of from)
            state.arrows.push({ from: id, to: to ?? id, type });
        mode = null;
        sources = [];
    });
    note('Indicator only — resolve effects and combat manually.');
}
function choose(id, e) {
    if (mode) {
        const l = find(id), s = find(sources[0]);
        if (e?.shiftKey && l?.p === s?.p && l.zone === 'board') {
            if (!sources.includes(id))
                sources.push(id);
            render();
            return;
        }
        endArrow(id);
        return;
    }
    selected = id;
    render();
}
function drawArrows() {
    const svg = $('arrows'), r = $('table').getBoundingClientRect();
    svg.setAttribute('viewBox', `0 0 ${r.width} ${r.height}`);
    svg.replaceChildren();
    const ns = 'http://www.w3.org/2000/svg', s = (tag, attrs) => {
        const n = document.createElementNS(ns, tag);
        for (const [k, v] of Object.entries(attrs))
            n.setAttribute(k, v);
        return n;
    };
    for (const a of state.arrows) {
        const f = document.querySelector(`.table [data-card="${a.from}"]`), t = typeof a.to === 'string' ? $(a.to) : document.querySelector(`.table [data-card="${a.to}"]`);
        if (!f || !t)
            continue;
        const x = f.getBoundingClientRect(), y = t.getBoundingClientRect(), x1 = x.left + x.width / 2 - r.left, y1 = x.top + x.height / 2 - r.top, x2 = y.left + y.width / 2 - r.left, y2 = y.top + y.height / 2 - r.top, col = a.type === 'attack' ? '#ff817f' : '#83c6ff';
        if (f === t) {
            svg.append(s('circle', { cx: x1, cy: y1, r: Math.min(x.width, y.height) * .45, fill: 'none', stroke: col, 'stroke-width': 3, 'stroke-dasharray': '6 4' }));
            continue;
        }
        const ang = Math.atan2(y2 - y1, x2 - x1), ex = x2 - Math.cos(ang) * 15, ey = y2 - Math.sin(ang) * 15;
        svg.append(s('line', { x1, y1, x2: ex, y2: ey, stroke: '#0a0e15', 'stroke-width': 8, opacity: .65 }), s('line', { x1, y1, x2: ex, y2: ey, stroke: col, 'stroke-width': 3, 'stroke-dasharray': a.type === 'activation' ? '7 4' : 'none' }), s('polygon', { points: `${ex},${ey} ${ex - 15 * Math.cos(ang - .5)},${ey - 15 * Math.sin(ang - .5)} ${ex - 15 * Math.cos(ang + .5)},${ey - 15 * Math.sin(ang + .5)}`, fill: col }));
    }
}
