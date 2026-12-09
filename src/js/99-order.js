/* 放映顺序 */
const ORDER = ['cover', 'curve', 'double', 'climb', 'way', 'origin', 'crowd', 'lights'];
SCENES.sort((a, b) => ORDER.indexOf(a.id) - ORDER.indexOf(b.id));
