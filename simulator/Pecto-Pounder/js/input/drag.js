function bindDrag(n, c) {
    n.ondragstart = e => {
        dragId = c.id;
        e.dataTransfer.setData('text/plain', String(c.id));
        e.dataTransfer.effectAllowed = 'move';
    };
    n.ondragend = () => dragId = null;
}
function drop(n, p, z, i) {
    n.ondragover = e => { e.preventDefault(); e.dataTransfer.dropEffect = 'move'; };
    n.ondrop = e => {
        e.preventDefault();
        e.stopPropagation();
        const id = Number(e.dataTransfer.getData('text/plain')) || dragId;
        if (id)
            move(id, p, z, i);
        dragId = null;
    };
}
