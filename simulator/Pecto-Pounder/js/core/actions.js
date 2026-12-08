function move(id, p, z, i = 0, down = null) {
    const l = find(id);
    if (!l)
        return;
    const target = state.players[p][z];
    if (l.p === p && l.zone === z && l.i === i && z === 'board')
        return;
    if (z === 'board' && target[i]) {
        note('That zone is occupied. Move its card first.');
        return;
    }
    change(`${l.c.down ? 'Face-down card' : l.c.name} → P${p + 1} ${locLabel(z, i)}`, () => {
        const c = remove(l);
        if (z === 'board') {
            if (l.zone !== 'board') {
                c.used = false;
                c.force = Number(cardData(c).force) || 0;
                c.marks = 0;
            }
            if (down !== null)
                c.down = down;
            target[i] = c;
        }
        else {
            c.used = false;
            c.down = false;
            c.force = Number(cardData(c).force) || 0;
            c.marks = 0;
            if (z === 'deck' && i === 0)
                target.unshift(c);
            else
                target.push(c);
        }
        state.arrows = state.arrows.filter(a => a.from !== id && a.to !== id);
        selected = z === 'board' || z === 'hand' ? id : null;
    });
}
function shuffle(a) {
    for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
    }
}
function drawRaw(p, n, z = 'hand') { const q = state.players[p]; let a = q.deck.splice(0, n); q[z].push(...a); return a.length; }
function draw(p, n, z = 'hand') {
    n = Math.max(0, Math.floor(n));
    if (!n)
        return;
    const actual = Math.min(n, state.players[p].deck.length);
    change(`P${p + 1} ${z === 'hand' ? 'draws' : 'mills'} ${actual}${actual < n ? ' (deck empty)' : ''}`, () => drawRaw(p, n, z));
}
function life(p, d) {
    change(`P${p + 1} life ${d > 0 ? '+' : ''}${d}`, () => {
        const q = state.players[p];
        q.life += d;
        if (d > 0 && cfg.capHeal)
            q.life = Math.min(q.life, cfg.life);
    });
}
function toggle(id) {
    const l = find(id);
    if (!l || l.zone !== 'board')
        return;
    change(`${l.c.name} → ${l.c.used ? 'Ready' : 'Used'}`, () => l.c.used = !l.c.used);
}
function modify(id, k, d) {
    const l = find(id);
    if (!l)
        return;
    if (k === 'force' && forceKind(l.c) === 'noforce') {
        note('This card has no FORCE.');
        return;
    }
    if (Math.max(0, l.c[k] + d) === l.c[k])
        return;
    change(`${l.c.name}: ${k} ${d > 0 ? '+' : ''}${d}`, () => { l.c[k] = Math.max(0, l.c[k] + d); });
}
