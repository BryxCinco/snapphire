import { openDB, type DBSchema } from "idb";
import type { Album, Photo } from "./types";
interface Schema extends DBSchema {
  photos: { key: string; value: Photo };
  files: { key: string; value: Blob };
  thumbs: { key: string; value: Blob };
  albums: { key: string; value: Album };
  kv: { key: string; value: unknown };
}
export const db = openDB<Schema>("snapphire", 1, {
  upgrade(d) { d.createObjectStore("photos", { keyPath: "id" }); d.createObjectStore("albums", { keyPath: "id" }); d.createObjectStore("files"); d.createObjectStore("thumbs"); d.createObjectStore("kv"); },
});
export async function putPhoto(p: Photo, file: Blob, thumb: Blob) {
  const tx = (await db).transaction(["photos", "files", "thumbs"], "readwrite");
  await Promise.all([tx.objectStore("photos").put(p), tx.objectStore("files").put(file, p.id), tx.objectStore("thumbs").put(thumb, p.id), tx.done]);
}
export async function dropPhotos(ids: string[]) {
  const tx = (await db).transaction(["photos", "files", "thumbs"], "readwrite");
  for (const id of ids) { tx.objectStore("photos").delete(id); tx.objectStore("files").delete(id); tx.objectStore("thumbs").delete(id); }
  await tx.done;
}
export async function wipe() {
  const tx = (await db).transaction(["photos", "files", "thumbs", "albums", "kv"], "readwrite");
  for (const s of ["photos", "files", "thumbs", "albums", "kv"] as const) tx.objectStore(s).clear();
  await tx.done;
}
