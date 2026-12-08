function measureHandWidth() { const probe = el('div'); probe.style.cssText = 'position:absolute;visibility:hidden;width:var(--handw)'; document.body.append(probe); const width = probe.getBoundingClientRect().width; probe.remove(); return width; }
function handView(p) {
    const n = el('div', 'hand drop' + (p === 1 ? ' p2hand' : '')), q = state.players[p], fan = el('div', 'fan');
    n.append(el('div', 'handlabel', `P${p + 1} HAND\n${q.hand.length} cards`));
    const count = q.hand.length, w = measureHandWidth(), available = Math.max(w, document.getElementById('table').clientWidth - 100), step = count > 1 ? Math.max(0, Math.min(w * .79, (available - w) / (count - 1))) : w;
    for (let i = 0; i < count; i++) {
        const c = q.hand[i], card = tile(c), t = count > 1 ? (i - (count - 1) / 2) / Math.max(1, (count - 1) / 2) : 0, sign = p === 1 ? -1 : 1;
        card.style.setProperty('--angle', `${t * Math.min(15, (count - 1) * 3) * sign}deg`);
        card.style.setProperty('--lift', `${t * t * 5 * sign}px`);
        card.style.setProperty('--overlap', `${step - w}px`);
        card.style.setProperty('--order', i + 1);
        fan.append(card);
    }
    n.append(fan);
    drop(n, p, 'hand', 0);
    return n;
}
