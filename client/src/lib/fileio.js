/**
 * Local-only file handling. Diagrams and documents are written to / read from the user's PC.
 * Chrome / Edge: File System Access API (real "Save" to the same file).
 * Other browsers: download / file picker fallback.
 * Nothing here talks to the server.
 */

export const DIAGRAM_EXT = '.archflow.json';
const RECENT_KEY = 'archflow.recent';
const supportsFS = () => typeof window !== 'undefined' && 'showSaveFilePicker' in window;

// ---- tiny IndexedDB helper to remember file handles (Chrome/Edge) ----
function idb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open('archflow', 1);
    req.onupgradeneeded = () => req.result.createObjectStore('handles');
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
async function idbPut(key, val) {
  try { const db = await idb(); db.transaction('handles', 'readwrite').objectStore('handles').put(val, key); } catch { /* ignore */ }
}
async function idbGet(key) {
  try {
    const db = await idb();
    return await new Promise((res) => {
      const r = db.transaction('handles').objectStore('handles').get(key);
      r.onsuccess = () => res(r.result); r.onerror = () => res(null);
    });
  } catch { return null; }
}

let currentHandle = null;
export const clearCurrentHandle = () => { currentHandle = null; };
export const hasCurrentHandle = () => !!currentHandle;

export function safeFileName(name) {
  return (name || 'diagram').replace(/[^\p{L}\p{N} ._-]+/gu, '').trim().replace(/\s+/g, ' ') || 'diagram';
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

function rememberRecent(entry) {
  const list = getRecent().filter((r) => r.key !== entry.key);
  list.unshift(entry);
  localStorage.setItem(RECENT_KEY, JSON.stringify(list.slice(0, 12)));
}
export function getRecent() {
  try { return JSON.parse(localStorage.getItem(RECENT_KEY) || '[]'); } catch { return []; }
}
export function forgetRecent(key) {
  localStorage.setItem(RECENT_KEY, JSON.stringify(getRecent().filter((r) => r.key !== key)));
}

/** Save diagram JSON. saveAs=true always asks for a location. Returns the file name used, or null if cancelled. */
export async function saveDiagramFile(fileObj, { saveAs = false } = {}) {
  const text = JSON.stringify(fileObj, null, 2);
  const suggested = safeFileName(fileObj.meta?.name) + DIAGRAM_EXT;
  const info = { name: fileObj.meta?.name, type: fileObj.meta?.type, elements: fileObj.nodes?.length || 0, savedAt: new Date().toISOString() };

  if (supportsFS()) {
    try {
      if (!currentHandle || saveAs) {
        currentHandle = await window.showSaveFilePicker({
          suggestedName: suggested,
          types: [{ description: 'ArchFlow diagram', accept: { 'application/json': ['.json'] } }],
        });
      }
      const w = await currentHandle.createWritable();
      await w.write(text); await w.close();
      const key = `h:${currentHandle.name}:${fileObj.meta?.id}`;
      await idbPut(key, currentHandle);
      rememberRecent({ key, fileName: currentHandle.name, handle: true, ...info });
      return currentHandle.name;
    } catch (e) {
      if (e.name === 'AbortError') return null;
      throw e;
    }
  }
  downloadBlob(new Blob([text], { type: 'application/json' }), suggested);
  rememberRecent({ key: `d:${suggested}`, fileName: suggested, handle: false, ...info });
  return suggested;
}

async function readFile(file) {
  const text = await file.text();
  let data;
  try { data = JSON.parse(text); } catch { throw new Error('The file is not valid JSON.'); }
  return data;
}

/** Ask the user to pick a diagram file. Returns { data, fileName } or null. */
export async function openDiagramFile() {
  if ('showOpenFilePicker' in window) {
    try {
      const [h] = await window.showOpenFilePicker({ types: [{ description: 'ArchFlow diagram', accept: { 'application/json': ['.json'] } }] });
      const data = await readFile(await h.getFile());
      currentHandle = h;
      const key = `h:${h.name}:${data.meta?.id}`;
      await idbPut(key, h);
      rememberRecent({ key, fileName: h.name, handle: true, name: data.meta?.name, type: data.meta?.type, elements: data.nodes?.length || 0, savedAt: new Date().toISOString() });
      return { data, fileName: h.name };
    } catch (e) {
      if (e.name === 'AbortError') return null;
      throw e;
    }
  }
  return new Promise((resolve, reject) => {
    const input = document.createElement('input');
    input.type = 'file'; input.accept = '.json,application/json';
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) return resolve(null);
      try {
        currentHandle = null;
        resolve({ data: await readFile(file), fileName: file.name });
      } catch (e) { reject(e); }
    };
    input.click();
  });
}

/** Re-open a recent file through its remembered handle (Chrome / Edge). */
export async function openRecent(entry) {
  if (!entry.handle) return openDiagramFile();
  const h = await idbGet(entry.key);
  if (!h) throw new Error('This file can no longer be found. Please use Open.');
  if ((await h.queryPermission?.({ mode: 'readwrite' })) !== 'granted') {
    const p = await h.requestPermission?.({ mode: 'readwrite' });
    if (p !== 'granted') throw new Error('Permission to open the file was not granted.');
  }
  const data = await readFile(await h.getFile());
  currentHandle = h;
  return { data, fileName: h.name };
}

/** Save any text / blob to the local PC (documentation, exports). */
export async function saveLocalFile(content, filename, mime = 'text/plain') {
  const blob = content instanceof Blob ? content : new Blob([content], { type: mime });
  if (supportsFS()) {
    try {
      const ext = filename.slice(filename.lastIndexOf('.'));
      const h = await window.showSaveFilePicker({ suggestedName: filename, types: [{ description: ext.toUpperCase().slice(1) + ' file', accept: { [mime]: [ext] } }] });
      const w = await h.createWritable(); await w.write(blob); await w.close();
      return h.name;
    } catch (e) {
      if (e.name === 'AbortError') return null;
      throw e;
    }
  }
  downloadBlob(blob, filename);
  return filename;
}

export async function dataUrlToBlob(dataUrl) {
  return (await fetch(dataUrl)).blob();
}
