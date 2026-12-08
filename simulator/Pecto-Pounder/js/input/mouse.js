function bindCardMouse(n, c) {
    n.dataset.card = c.id;
    n.draggable = true;
    n.tabIndex = 0;
    n.onclick = e => { e.stopPropagation(); choose(c.id, e); };
    n.onkeydown = e => {
        if (e.key === 'Enter') {
            e.stopPropagation();
            choose(c.id, e);
        }
    };
    n.oncontextmenu = e => { e.preventDefault(); toggle(c.id); };
    n.ondblclick = e => { e.stopPropagation(); toggle(c.id); };
    bindDrag(n, c);
}
