const SHORTCUTS = [
    ['A', 'Attack indicator'], ['E', 'Activation indicator'], ['R', 'Ready / Use'], ['F', 'Flip selected board card'],
    ['P', 'Place selected card'], ['Shift+P', 'Set selected card face down'], ['+ / −', 'Increase / decrease FORCE'], ['Left / right click FORCE icon', 'Increase / decrease board card FORCE'],
    ['D', 'Draw 1'], ['Shift+D', 'Draw multiple'], ['S', 'SEEK'], ['M', 'MILL to discard'], ['H', 'Shuffle deck'], ['B', 'Browse deck'],
    ['X', 'Discard selected card'], ['V', 'Void selected card'], ['W', 'Return selected card to hand'],
    ['T', 'Move selected card to deck top'], ['Shift+T', 'Move selected card to deck bottom'],
    ['L / Shift+L', 'Active player life +1 / −1'], ['Space', 'Pass turn'], ['C', 'Clear indicators'], ['Q', 'Mark only'],
    ['Esc', 'Cancel selection'], ['Ctrl+Z / Ctrl+Shift+Z', 'Undo / redo'], ['?', 'Show shortcuts']
];
$('shortcutsBtn').onclick = showShortcuts;
document.addEventListener('keydown', e => {
    if ($('modal').open || ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName) || e.target.isContentEditable || e.repeat)
        return;
    const k = e.key.toLowerCase();
    if (e.ctrlKey || e.metaKey) {
        if (k === 'z') {
            e.preventDefault();
            rewind(e.shiftKey ? redo : undo, e.shiftKey ? undo : redo);
        }
        else if (k === 'y') {
            e.preventDefault();
            rewind(redo, undo);
        }
        return;
    }
    if (e.altKey)
        return;
    const p = state.active, l = find(selected);
    const send = (z, i = 0) => {
        if (l)
            move(l.c.id, l.p, z, i);
    };
    const count = (title, fn, def = 1) => {
        const n = countPrompt(title, def);
        if (n)
            fn(n);
    };
    const actions = {
        a: () => startArrow('attack'), e: () => startArrow('activation'), r: () => toggle(selected),
        f: () => {
            if (l?.zone === 'board')
                change('Card flipped', () => l.c.down = !l.c.down);
        },
        p: () => {
            if (l)
                placeDialog(l.c.id, e.shiftKey);
        }, '+': () => {
            if (l?.zone === 'board')
                modify(selected, 'force', 1);
        }, '=': () => {
            if (l?.zone === 'board')
                modify(selected, 'force', 1);
        }, '-': () => {
            if (l?.zone === 'board')
                modify(selected, 'force', -1);
        },
        d: () => e.shiftKey ? count('Draw how many?', n => draw(p, n), 2) : draw(p, 1),
        s: () => count('SEEK how many?', n => seek(p, n), 3), m: () => count('MILL how many?', n => draw(p, n, 'discard')),
        h: () => change(`P${p + 1} shuffles`, () => shuffle(state.players[p].deck)), b: () => browse(p, 'deck'),
        x: () => send('discard'), v: () => send('void'), w: () => send('hand'), t: () => send('deck', e.shiftKey ? 1 : 0),
        l: () => life(p, e.shiftKey ? -1 : 1), ' ': () => pass(), c: () => change('Indicators cleared', () => state.arrows = []), q: () => endArrow(null),
        escape: () => { mode = null; sources = []; selected = null; render(); }, '?': showShortcuts
    };
    if (actions[k]) {
        e.preventDefault();
        actions[k]();
    }
});
