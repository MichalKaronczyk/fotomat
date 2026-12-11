/* Przekazanie zdjęcia ze strony głównej do kreatora.

   Plik idzie przez IndexedDB, a nie przez adres URL czy sessionStorage:
   zostaje na urządzeniu, nie ma limitu kilku megabajtów i znika zaraz po odebraniu.
   Kreator kasuje wpis natychmiast po wczytaniu. */

const HANDOFF_DB = 'arkusz';
const HANDOFF_STORE = 'photo';
const HANDOFF_KEY = 'pending';

function handoffOpen() {
  return new Promise((resolve, reject) => {
    if (!window.indexedDB) { reject(new Error('brak IndexedDB')); return; }
    const req = indexedDB.open(HANDOFF_DB, 1);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(HANDOFF_STORE)) {
        req.result.createObjectStore(HANDOFF_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function handoffTx(db, mode, fn) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(HANDOFF_STORE, mode);
    const req = fn(tx.objectStore(HANDOFF_STORE));
    tx.oncomplete = () => { db.close(); resolve(req ? req.result : undefined); };
    tx.onerror = () => { db.close(); reject(tx.error); };
  });
}

async function handoffPut(file) {
  const db = await handoffOpen();
  return handoffTx(db, 'readwrite', (store) =>
    store.put({ blob: file, name: file.name, type: file.type }, HANDOFF_KEY));
}

/* Odbiera i od razu kasuje — zdjęcie nie zostaje w bazie po przeładowaniu kreatora. */
async function handoffTake() {
  let db;
  try {
    db = await handoffOpen();
  } catch (e) {
    return null;
  }
  const entry = await handoffTx(db, 'readonly', (store) => store.get(HANDOFF_KEY));
  if (!entry) return null;

  try {
    const db2 = await handoffOpen();
    await handoffTx(db2, 'readwrite', (store) => store.delete(HANDOFF_KEY));
  } catch (e) {
    /* nie udało się posprzątać — nic krytycznego, wpis nadpisze się przy następnym przekazaniu */
  }

  return new File([entry.blob], entry.name || 'zdjecie.jpg', { type: entry.type || 'image/jpeg' });
}
