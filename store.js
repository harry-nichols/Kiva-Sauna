// What this browser keeps for the site. A private window or a full disk can refuse, and a damaged entry reads as nothing.
export const read = key => { try { return JSON.parse(localStorage.getItem(key)); } catch (e) { return null; } };
export const write = (key, value) => { try { if (value == null) localStorage.removeItem(key); else localStorage.setItem(key, JSON.stringify(value)); } catch (e) {} };
// Runs fn with the new value when another tab or window of the site, in this browser, has changed it
export const onOtherTab = (key, fn) => addEventListener('storage', e => { if (e.key === key) fn(read(key)); });
