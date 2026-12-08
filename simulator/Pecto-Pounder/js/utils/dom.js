const $ = id => document.getElementById(id), el = (tag, cls, txt) => {
    const n = document.createElement(tag);
    if (cls)
        n.className = cls;
    if (txt != null)
        n.textContent = txt;
    return n;
}, clone = x => JSON.parse(JSON.stringify(x));
function button(t, fn, cls = '') { const b = el('button', cls, t); b.onclick = fn; return b; }
function note(t) { $('notice').textContent = t; }
function countPrompt(title, def = 1) {
    const x = prompt(title, String(def));
    if (x === null)
        return 0;
    const n = Number(x);
    if (!Number.isSafeInteger(n) || n < 1 || n > 999) {
        note('Enter a whole number from 1 to 999.');
        return 0;
    }
    return n;
}
