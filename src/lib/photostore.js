// Fortschrittsfotos bleiben nur auf diesem Handy (IndexedDB), getrennt nach Person
const DB = 'feni-fotos';
const STORE = 'fotos';

function openDb() {
  return new Promise((resolve, reject) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => { if (!r.result.objectStoreNames.contains(STORE)) r.result.createObjectStore(STORE, { keyPath: 'id' }); };
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
}
async function run(mode, fn) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const t = db.transaction(STORE, mode);
    const req = fn(t.objectStore(STORE));
    t.oncomplete = () => { db.close(); resolve(req ? req.result : undefined); };
    t.onerror = () => { db.close(); reject(t.error); };
    t.onabort = () => { db.close(); reject(t.error); };
  });
}
export async function listPhotos(uid) {
  const all = await run('readonly', (st) => st.getAll());
  return (all || []).filter((p) => p.uid === uid).sort((a, b) => b.at - a.at);
}
export function addPhoto(uid, blob, at = Date.now()) {
  const item = { id: `${at}-${Math.random().toString(36).slice(2, 8)}`, uid, at, blob };
  return run('readwrite', (st) => st.put(item)).then(() => item);
}
export function deletePhoto(id) { return run('readwrite', (st) => st.delete(id)); }

// Foto verkleinern (längste Seite 1280 px), damit es wenig Platz braucht
export function shrinkPhoto(file, max = 1280) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
      const c = document.createElement('canvas');
      c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
      const ctx = c.getContext('2d'); ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      c.toBlob((b) => { c.width = 0; c.height = 0; if (b) resolve(b); else reject(new Error('Foto konnte nicht umgewandelt werden')); }, 'image/jpeg', 0.82);
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Foto lässt sich nicht öffnen')); };
    img.src = url;
  });
}
