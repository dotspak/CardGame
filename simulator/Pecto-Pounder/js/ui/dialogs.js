function openModal(title) {
    const m = $('modal');
    if (m.open)
        m.close();
    m.replaceChildren(el('h2', '', title));
    m.showModal();
    return m;
}

function close() {
    $('modal').close();
}

function footer(modal, ...buttons) {
    const bar = el('div', 'bar');
    bar.append(...buttons, button('Close', close));
    modal.append(bar);
}

// Shared controls for pile browsing and SEEK.
function dialogSelect(options) {
    const select = el('select');
    for (const [value, label] of options) {
        const option = el('option', '', label);
        option.value = value;
        select.append(option);
    }
    return select;
}

function dialogCardEntry(card) {
    const entry = el('div', 'entry');
    entry.append(tile(card, { interactive: false }), el('small', '', cardName(card)));
    return entry;
}

function importDialog(p) {
    const m = openModal(`Import Player ${p + 1} deck`);
    const ta = el('textarea');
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

    const randomButton = button('Random 30-card deck', () => { ta.value = generateRandomDecklist(30); });

    footer(m, randomButton, button('Import + shuffle', () => {
        const { cardIDs, bad } = parseDeck(ta.value);
        if (bad.length || !cardIDs.length) {
            msg.textContent = bad.length ? 'Unrecognized or invalid lines: ' + bad.join(' | ') : 'No cards found.';
            return;
        }
        if (cardIDs.length > 500) {
            msg.textContent = 'Maximum 500 cards for sandbox performance.';
            return;
        }
        if (state.players[p].original.length && !confirm('Replace this player’s current deck and board?'))
            return;
        change(`P${p + 1} imports ${cardIDs.length} cards`, () => {
            const q = player();
            q.original = cardIDs.slice();
            q.deck = cardIDs.map(make);
            shuffle(q.deck);
            state.players[p] = q;
            state.arrows = [];
            selected = null;
            mode = null;
            sources = [];
        });
        close();
    }, 'primary'));
}

function numberDialog(p) {
    const m = openModal(`Player ${p + 1} · Deck actions`);
    const n = el('input');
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
    const m = openModal(down ? 'Set face down' : 'Place card');
    const q = state.players[l.p];
    const g = el('div', 'grid');
    for (let i = 0; i < 6; i++) {
        const b = button(locLabel('board', i), () => {
            move(id, l.p, 'board', i, down);
            close();
        });
        b.disabled = l.zone === 'board' ? l.i === i : !!q.board[i];
        g.append(b);
    }
    m.append(g);
    footer(m);
}

// Pile browser: search, shuffle, and reveal random cards without replacement.
function browse(p, z) {
    const getPile = () => state.players[p][z];
    const modal = openModal(`P${p + 1} · ${z.toUpperCase()} (${getPile().length})`);
    const filter = el('input');
    filter.placeholder = 'Filter card names';

    const amount = el('input');
    amount.type = 'number';
    amount.min = 1;
    amount.max = 999;
    amount.value = 1;
    amount.setAttribute('aria-label', 'Number of random cards');
    amount.style.width = '5rem';

    const controls = el('div', 'bar');
    const status = el('p', 'muted');
    const grid = el('div', 'grid');

    // null means show the entire pile. A Set tracks individual copies by ID.
    let randomIDs = null;

    function refresh() {
        const pile = getPile();
        const query = filter.value.trim().toLowerCase();
        const visible = pile.filter(card =>
            (randomIDs === null || randomIDs.has(card.id)) &&
            cardName(card).toLowerCase().includes(query)
        );

        modal.querySelector('h2').textContent =
            `P${p + 1} · ${z.toUpperCase()} (${pile.length})`;
        status.textContent = randomIDs === null
            ? `Showing ${visible.length} of ${pile.length} cards`
            : `Random reveal: ${visible.length} shown · ${pile.filter(card => randomIDs.has(card.id)).length} remaining`;

        grid.replaceChildren();
        for (const card of visible) {
            grid.append(createEntry(card));
        }
        if (!visible.length) {
            grid.append(el('p', 'muted', 'No cards to display.'));
        }
    }

    function createEntry(card) {
        const entry = dialogCardEntry(card);
        const destination = dialogSelect([
            ['hand', 'To hand'],
            ['discard', 'To discard'],
            ['void', 'To void'],
            ['top', 'To deck top'],
            ['bottom', 'To deck bottom']
        ]);

        const moveButton = button('Move', () => {
            const value = destination.value;
            const zone = value === 'top' || value === 'bottom' ? 'deck' : value;
            const position = value === 'bottom' ? 1 : 0;
            move(card.id, p, zone, position);
            refresh();
        });

        const inspectButton = button('Inspect', () => {
            selected = card.id;
            close();
            render();
        });

        entry.append(destination, moveButton, inspectButton);
        return entry;
    }

    function revealRandom() {
        const count = Number(amount.value);
        if (!Number.isSafeInteger(count) || count < 1 || count > 999) {
            status.textContent = 'Enter a whole number from 1 to 999.';
            return;
        }

        // Shuffle a copy, never the actual pile. Select from the whole pile,
        // not just cards matching the name filter.
        const sample = [...getPile()];
        shuffle(sample);
        randomIDs = new Set(sample.slice(0, count).map(card => card.id));
        filter.value = '';
        refresh();
    }

    function showAll() {
        randomIDs = null;
        filter.value = '';
        refresh();
    }

    function shuffleCurrentPile() {
        if (getPile().length < 2) return;
        change(`P${p + 1} shuffles their ${z}`, () => shuffle(getPile()));
        showAll();
    }

    filter.oninput = refresh;
    controls.append(
        amount,
        button('Random', revealRandom),
        button('Show All', showAll),
        button(`Shuffle ${z}`, shuffleCurrentPile)
    );
    modal.append(filter, controls, status, grid);
    footer(modal);
    refresh();
}

function seek(p, n) {
    const q = state.players[p];
    const look = q.deck.slice(0, n);
    const m = openModal(`P${p + 1} · SEEK ${n} (${look.length} available)`);
    const g = el('div', 'grid');
    const choices = [];
    m.append(el('p', 'muted', 'Choose a destination for every revealed card. Remaining cards can go to the bottom, discard, void, or stay on top. Order follows the displayed left-to-right sequence.'));
    for (const c of look) {
        const en = dialogCardEntry(c);
        const s = dialogSelect([
            ['bottom', 'Deck bottom'],
            ['hand', 'Add to hand'],
            ['discard', 'Discard'],
            ['void', 'Void'],
            ['top', 'Keep on top']
        ]);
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
    const m = openModal('Sandbox settings');
    const g = el('div', 'settings');
    for (const [k, t] of [['life', 'Starting life'], ['opening', 'Opening hand'], ['draw', 'Draw per turn']]) {
        const label = el('label', '', t);
        const i = el('input');
        i.type = 'number';
        i.min = 0;
        i.max = 99;
        i.value = cfg[k];
        i.onchange = () => cfg[k] = Math.max(0, Math.min(99, Math.floor(Number(i.value) || 0)));
        label.append(i);
        g.append(label);
    }
    for (const [k, t] of [['skipFirst', 'Skip first turn draw'], ['ready', 'Ready on pass'], ['capHeal', 'Cap healing at starting life']]) {
        const label = el('label', '', t);
        const i = el('input');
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

function generateRandomDecklist(amount = 30) {
    const pool = Object.values(database);

    if (!pool.length) return '';

    const counts = new Map();

    for (let i = 0; i < amount; i++) {
        const card = pool[Math.floor(Math.random() * pool.length)];

        counts.set(card.name, (counts.get(card.name) || 0) + 1);
    }

    return [...counts]
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([name, count]) => `${count} ${name}`)
        .join('\n');
}