export function photoStore(value?: Blob | null): Promise<Blob | undefined> {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open("qiqi-english", 1);
    open.onupgradeneeded = () => open.result.createObjectStore("buddy");
    open.onerror = () => reject(open.error);
    let blocked = false;
    open.onblocked = () => {
      blocked = true;
      reject(new Error("Database busy"));
    };
    open.onsuccess = () => {
      const db = open.result;
      try {
        if (blocked) return;
        const tx = db.transaction(
          "buddy",
          value === undefined ? "readonly" : "readwrite",
        );
        const store = tx.objectStore("buddy");
        const read = value === undefined ? store.get("photo") : undefined;
        if (value === null) store.delete("photo");
        else if (value) store.put(value, "photo");
        tx.oncomplete = () =>
          resolve(
            read?.result instanceof Blob ? read.result : value || undefined,
          );
        tx.onabort = () => reject(tx.error);
      } catch (e) {
        reject(e);
      } finally {
        db.close();
      }
    };
  });
}
