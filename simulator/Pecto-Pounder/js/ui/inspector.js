function renderInspector() {
    const n = $('inspect'), l = find(selected);
    n.replaceChildren();
    
    if (!l) {
        n.append(el('div', 'placeholder', 'Select a card to inspect'), el('div', 'hint', 'Import a deck for each player to get started.'));
        return;
    }
    
    const c = l.c, d = cardData(c);
    if (c.down) {
        const back = el('img', 'bigart back-art');
        back.src = ASSETS.back;
        n.append(back, el('div', 'detailname', 'Face-down card'));
    } else {
        n.append(picture(c, true) || el('div', 'placeholder', 'Artwork unavailable'), el('div', 'detailname', cardName(c)), (() => { const row = el('div', 'inspector-stats'); row.append(statIcon('lvl', d.lvl), forceBadge(c), el('small', '', `Printed FORCE ${d.force} · ${d.types.join(" / ") || 'No type'}`)); return row; })());
        if (d.keywords.length > 0) n.append(el("b", "", d.keywords.join(" · ")));
        if (d.text) n.append(el('div', 'rules', d.text));
        if (d.activation) {
            const activationType = d.activation.match(/^\s*(SKILL|REUSE|SPELL|ASSIST)\b/i)?.[1].toLowerCase() || "other";
            n.append(el("div", "activation " + activationType, d.activation));
        }
    }

    const a = el('div', 'actions');
    if (l.zone === 'board') {
        a.append(button(c.used ? 'Ready' : 'Use', () => toggle(c.id)), button('Flip', () => change('Card flipped', () => c.down = !c.down)), button('FORCE −', () => modify(c.id, 'force', -1)), button('FORCE +', () => modify(c.id, 'force', 1)), button('Reset FORCE', () => change('FORCE reset', () => c.force = Number(d.force) || 0)), button('Counter −', () => modify(c.id, 'marks', -1)), button('Counter +', () => modify(c.id, 'marks', 1)), button('Attack', () => startArrow('attack')), button('Activate', () => startArrow('activation')));
        if (forceKind(c) === 'noforce') {
            for (const b of a.querySelectorAll('button')) {
                if (b.textContent.includes('FORCE'))
                    b.disabled = true;
            }
        }
    }

    if (l.zone === 'hand') a.append(button('Set face down', () => placeDialog(c.id, true)), button('Place', () => placeDialog(c.id, false)));
    for (const [z, label, i] of [['hand', 'Hand', 0], ['discard', 'Discard', 0], ['void', 'Void', 0], ['deck', 'Deck top', 0], ['deck', 'Deck bottom', 1]])
        a.append(button(label, () => move(c.id, l.p, z, i)));
    n.append(a, el('div', 'hint', `P${l.p + 1} · ${locLabel(l.zone, l.i)}${c.marks ? ' · ' + c.marks + ' counter(s)' : ''}`));
}
