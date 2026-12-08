function openModal(title) {
    const m = $('modal');
    if (m.open)
        m.close();
    m.replaceChildren(el('h2', '', title));
    m.showModal();
    return m;
}
function close() { $('modal').close(); }
function footer(m, ...buttons) { const b = el('div', 'bar'); b.append(...buttons, button('Close', close)); m.append(b); }
function importDialog(p) {
    const m = openModal(`Import Player ${p + 1} deck`), ta = el('textarea');
    ta.placeholder = '2 Monolith\n2 Abstract Mirror\n…';
    const file = el('input');
    file.type = 'file';
    file.accept = '.txt,text/plain';
    file.onchange = async () => {
        if (file.files[0])
            ta.value = await file.files[0].text();
    };
    const msg = el('div', 'notice');
    m.append(el('p', 'muted', 'Paste a decklist or choose a TXT file. Import replaces this player’s board and piles.'), file, ta, msg);
    footer(m, button('Import + shuffle', () => {
        const { names, bad } = parseDeck(ta.value);
        if (bad.length || !names.length) {
            msg.textContent = bad.length ? 'Unrecognized or invalid lines: ' + bad.join(' | ') : 'No cards found.';
            return;
        }
        if (names.length > 500) {
            msg.textContent = 'Maximum 500 cards for sandbox performance.';
            return;
        }
        if (state.players[p].original.length && !confirm('Replace this player’s current deck and board?'))
            return;
        change(`P${p + 1} imports ${names.length} cards`, () => { const q = player(); q.original = names; q.deck = names.map(make); shuffle(q.deck); state.players[p] = q; state.arrows = []; selected = null; mode = null; sources = []; });
        close();
    }, 'primary'));
}
function numberDialog(p) {
    const m = openModal(`Player ${p + 1} · Deck actions`), n = el('input');
    n.type = 'number';
    n.min = 1;
    n.max = 999;
    n.value = 2;
    m.append(el('label', '', 'Number of cards '), n);
    const act = z => {
        const k = Number(n.value);
        if (!Number.isSafeInteger(k) || k < 1 || k > 999)
            return;
        draw(p, k, z);
        close();
    };
    footer(m, button('Draw', () => act('hand'), 'primary'), button('MILL to discard', () => act('discard')), button('Void top', () => act('void')));
}
function placeDialog(id, down) {
    const l = find(id);
    if (!l)
        return;
    const m = openModal(down ? 'Set face down' : 'Place card'), q = state.players[l.p], g = el('div', 'grid');
    for (let i = 0; i < 6; i++) {
        const b = button(locLabel('board', i), () => { move(id, l.p, 'board', i, down); close(); });
        b.disabled = !!q.board[i];
        g.append(b);
    }
    m.append(g);
    footer(m);
}
function browse(p, z) {
    const q = state.players[p], m = openModal(`P${p + 1} · ${z.toUpperCase()} (${q[z].length})`), filter = el('input');
    filter.placeholder = 'Filter card names';
    const g = el('div', 'grid');
    const fill = () => {
        g.replaceChildren();
        for (const c of q[z].filter(c => c.name.toLowerCase().includes(filter.value.toLowerCase()))) {
            const en = el('div', 'entry');
            en.append(tile(c, { interactive: false }), el('small', '', c.name));
            const select = el('select');
            for (const [v, t] of [['hand', 'To hand'], ['discard', 'To discard'], ['void', 'To void'], ['top', 'To deck top'], ['bottom', 'To deck bottom']]) {
                const o = el('option', '', t);
                o.value = v;
                select.append(o);
            }
            en.append(select, button('Move', () => { const v = select.value; move(c.id, p, v === 'top' || v === 'bottom' ? 'deck' : v, v === 'bottom' ? 1 : 0); browse(p, z); }), button('Inspect', () => { selected = c.id; close(); render(); }));
            g.append(en);
        }
    };
    filter.oninput = fill;
    m.append(filter, g);
    fill();
    footer(m, z === 'deck' ? button('Shuffle deck', () => { change(`P${p + 1} shuffles`, () => shuffle(q.deck)); browse(p, z); }) : el('span'));
}
function seek(p, n) {
    const q = state.players[p], look = q.deck.slice(0, n), m = openModal(`P${p + 1} · SEEK ${n} (${look.length} available)`), g = el('div', 'grid'), choices = [];
    m.append(el('p', 'muted', 'Choose a destination for every revealed card. Remaining cards can go to the bottom, discard, void, or stay on top. Order follows the displayed left-to-right sequence.'));
    for (const c of look) {
        const en = el('div', 'entry');
        en.append(tile(c, { interactive: false }), el('small', '', c.name));
        const s = el('select');
        for (const [v, t] of [['bottom', 'Deck bottom'], ['hand', 'Add to hand'], ['discard', 'Discard'], ['void', 'Void'], ['top', 'Keep on top']]) {
            const o = el('option', '', t);
            o.value = v;
            s.append(o);
        }
        choices.push(s);
        en.append(s);
        g.append(en);
    }
    m.append(g);
    footer(m, button('Resolve SEEK', () => {
        change(`P${p + 1} SEEKs ${look.length}`, () => {
            const top = [], bottom = [];
            q.deck.splice(0, look.length);
            look.forEach((c, i) => {
                const v = choices[i].value;
                if (v === 'top')
                    top.push(c);
                else if (v === 'bottom')
                    bottom.push(c);
                else
                    q[v].push(c);
            });
            q.deck.unshift(...top);
            q.deck.push(...bottom);
        });
        close();
    }, 'primary'));
}
function settings() {
    const m = openModal('Sandbox settings'), g = el('div', 'settings');
    for (const [k, t] of [['life', 'Starting life'], ['opening', 'Opening hand'], ['draw', 'Draw per turn']]) {
        const label = el('label', '', t), i = el('input');
        i.type = 'number';
        i.min = 0;
        i.max = 99;
        i.value = cfg[k];
        i.onchange = () => cfg[k] = Math.max(0, Math.min(99, Math.floor(Number(i.value) || 0)));
        label.append(i);
        g.append(label);
    }
    for (const [k, t] of [['skipFirst', 'Skip first turn draw'], ['ready', 'Ready on pass'], ['capHeal', 'Cap healing at starting life']]) {
        const label = el('label', '', t), i = el('input');
        i.type = 'checkbox';
        i.checked = cfg[k];
        i.onchange = () => cfg[k] = i.checked;
        label.prepend(i);
        g.append(label);
    }
    m.append(g, el('p', 'hint', 'Starting life and opening hand apply when you start a new match. All other settings apply immediately.'));
    footer(m, button('Start / restart with imported decks', newMatch, 'primary'));
}
function showShortcuts() {
    const m = openModal('Keyboard shortcuts');
    const g = el('div', 'shortcut-grid');
    for (const [key, label] of SHORTCUTS) {
        g.append(el('kbd', '', key), el('span', '', label));
    }
    m.append(el('p', 'hint', 'Deck and life shortcuts target the active player. Card shortcuts target the selected card.'), g);
    footer(m);
}
