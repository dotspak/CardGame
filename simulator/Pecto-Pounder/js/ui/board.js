function pile(p, z, label) {
    const q = state.players[p], n = button('', () => browse(p, z), 'pile drop ' + z), artBox = el('div', 'pile-art' + (q[z].length ? ' filled' : ''));
    if (z === 'discard' && q[z].length) {
        const c = q[z][q[z].length - 1], im = picture(c);
        if (im && !c.down)
            artBox.append(im);
        else
            artBox.textContent = '↘';
    }
    else if (z === 'void')
        artBox.textContent = '◉';
    else if (!q[z].length)
        artBox.textContent = '—';
    const caption = el('div', 'pile-caption');
    caption.append(el('small', '', label), el('b', '', q[z].length));
    n.append(artBox, caption);
    drop(n, p, z, z === 'deck' ? 0 : 1);
    return n;
}
// ===== PLAYER BOARD AND HAND =====
function playerView(p) {
    const q = state.players[p], n = el('div', 'player p' + (p + 1)), left = el('div', 'controls'), name = el('div', 'playername' + (state.active === p ? ' turnmark' : ''), `PLAYER ${p + 1}${state.active === p ? ' • TURN' : ''}`), lifeRow = el('div', 'life');
    lifeRow.id = 'life' + p;
    lifeRow.append(button('−', () => life(p, -1)), el('strong', '', q.life), button('+', () => life(p, 1)));
    lifeRow.onclick = e => {
        if (mode && e.target.tagName !== 'BUTTON')
            endArrow('life' + p);
    };
    left.append(name, lifeRow, button('Import deck', () => importDialog(p)), button('Draw 1', () => draw(p, 1)), button('Draw / Mill…', () => numberDialog(p)), button('SEEK…', () => {
        const n = countPrompt('SEEK how many cards?', 3);
        if (n)
            seek(p, n);
    }));
    const board = el('div', 'board'), order = p === 1 ? [5, 4, 3, 2, 1, 0] : [0, 1, 2, 3, 4, 5];
    for (const i of order) {
        const c = q.board[i], slot = el('div', 'slot ' + (i < 3 ? 'front' : 'back') + (c ? '' : ' empty'));
        slot.dataset.slot = `${p}-${i}`;
        if (c)
            slot.append(tile(c));
        else {
            slot.textContent = `${i < 3 ? 'FRONT' : 'BACK'} ${i % 3 + 1}`;
            slot.onclick = () => {
                if (selected && !mode)
                    move(selected, p, 'board', i);
            };
        }
        drop(slot, p, 'board', i);
        board.append(slot);
    }
    const piles = el('div', 'piles');
    const tools = el('div', 'pile-tools');
    tools.append(button('Shuffle', () => change(`P${p + 1} shuffles`, () => shuffle(q.deck))), button('Search deck', () => browse(p, 'deck')), button('Ready all', () => change(`P${p + 1} readies all`, () => q.board.forEach(c => {
        if (c)
            c.used = false;
    }))));
    const split = el('div', 'split-pile');
    split.append(pile(p, 'discard', 'DISCARD'), pile(p, 'void', 'VOID'));
    piles.append(pile(p, 'deck', 'DECK'), split);
    left.append(tools);
    n.append(left, board, piles);
    return n;
}
