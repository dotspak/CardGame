function record(t) { state.log.unshift(t); state.log = state.log.slice(0, 150); }

function change(t, fn) {
    const before = clone(state);
    try {
        fn();
        if (t)
            record(t);
        undo.push(before);
        if (undo.length > 100)
            undo.shift();
        redo = [];
        render();
    }
    catch (e) {
        state = before;
        note(e.message);
        render();
    }
}

function rewind(from, to) {
    if (!from.length)
        return;
    to.push(clone(state));
    state = from.pop();
    selected = null;
    mode = null;
    sources = [];
    render();
}
