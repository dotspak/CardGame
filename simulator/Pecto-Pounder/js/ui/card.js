// Artwork filenames come from the JSON database. Optional folder overrides still work.
function pathFor(c) {
    const data = cardData(c);
    if (!data.art)
        return '';
    return art.get(data.art.toLowerCase()) || './assets/art/' + data.art.split('/').map(encodeURIComponent).join('/');
}
function picture(c, large = false) {
    const src = pathFor(c);
    if (!src)
        return null;
    const im = el('img', large ? 'bigart' : '');
    im.src = src;
    im.alt = '';
    im.onerror = () => {
        if (large)
            im.replaceWith(el('div', 'placeholder', 'Artwork unavailable'));
        else
            im.remove();
    };
    return im;
}
function statIcon(kind, value) {
    const n = el('span', 'stat-icon ' + kind, String(value));
    n.title = kind.toUpperCase() + ' ' + value;
    return n;
}
// Click the FORCE badge without selecting, attacking, dragging or rotating the card.
function forceBadge(c, interactive = true) {
    const kind = forceKind(c);
    const n = statIcon('force', c.force);
    n.classList.add(kind + '-badge');
    if (kind === 'noforce') {
        n.textContent = '';
        n.title = 'No FORCE — cannot gain or lose FORCE';
    }
    else {
        n.title = (kind === 'passive' ? 'Passive FORCE ' : 'FORCE ') + c.force;
    }
    if (!interactive)
        return n;
    const l = find(c.id);
    if (l?.zone !== 'board')
        return n;
    if (kind !== 'noforce') {
        n.classList.add('force-adjustable');
        n.title += ' · Left-click +1 / right-click −1';
    }
    n.draggable = false;
    n.onpointerdown = e => e.stopPropagation();
    n.ondragstart = e => { e.preventDefault(); e.stopPropagation(); };
    n.onclick = e => { e.stopPropagation(); if (kind !== 'noforce')
        modify(c.id, 'force', 1); };
    n.oncontextmenu = e => { e.preventDefault(); e.stopPropagation(); if (kind !== 'noforce')
        modify(c.id, 'force', -1); };
    n.ondblclick = e => e.stopPropagation();
    return n;
}
function tile(c, { interactive = true, hidden = false } = {}) {
    const d = cardData(c), down = c.down || hidden;
    let n = el('div', 'card' + (down ? ' down' : '') + (c.used ? ' used' : '') + (selected === c.id ? ' selected' : '') + (sources.includes(c.id) ? ' source' : ''));
    if (interactive) {
        bindCardMouse(n, c);
    }
    if (down) {
        n.title = 'Face-down card';
        return n;
    }
    const im = picture(c);
    if (im)
        n.append(im);
    const stats = el('div', 'stats');
    stats.append(statIcon('lvl', d.lvl), forceBadge(c, interactive));
    n.append(stats, el('div', 'symbol', '◇'), el('div', 'name', cardName(c)));
    if (c.used || c.marks)
        n.append(el('span', 'state', (c.used ? 'USED ' : '') + (c.marks ? '•' + c.marks : '')));
    n.title = `${cardName(c)} — LVL ${d.lvl}, FORCE ${c.force}`;
    return n;
}
