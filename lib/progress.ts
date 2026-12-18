import type { Session } from "./session";
type Snapshot = {
  s: Session;
  index: number;
  backup: boolean;
  source: { text: string; file: File | null };
};
function database() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open("notatutor-progress", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("lesson");
    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);
  });
}
export async function restore() {
  const db = await database();
  return new Promise<Snapshot | undefined>((resolve, reject) => {
    const request = db
      .transaction("lesson")
      .objectStore("lesson")
      .get("current");
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
    db.close();
  });
}
export async function persist(value?: Snapshot) {
  const db = await database();
  return new Promise<void>((resolve, reject) => {
    const tx = db.transaction("lesson", "readwrite"),
      store = tx.objectStore("lesson");
    tx.oncomplete = () => resolve();
    tx.onabort = () => reject(tx.error);
    if (value) store.put(value, "current");
    else store.delete("current");
    db.close();
  });
}
