// How every panel writes money and small numbers, so that the same thing costs the same in each of them.
// Estimates, so no false precision: to the nearest £5, and from £1,000 up to the nearest £50
export const round = n => Math.abs(n) >= 1000 ? Math.round(n / 50) * 50 : Math.round(n / 5) * 5;
export const gbp = n => { const r = round(n); return (r < 0 ? '−£' : '£') + Math.abs(r).toLocaleString('en-GB'); };
// 'no stoves', 'one stove', 'two stoves'
export const few = (n, one, many = one + 's') => `${['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'][n] ?? n} ${n === 1 ? one : many}`;
export const cap = s => s[0].toUpperCase() + s.slice(1);
export const link = (text, url) => `<a href="${url}" target="_blank" rel="noopener">${text}</a>`;
