export function pathsOf(record) {
  const paths = [record.cover, record.finalFile];
  for (const note of record.entries || []) {
    paths.push(note.video);
    for (const file of note.files || []) paths.push(file.path);
  }
  return new Set(paths.filter((p) => typeof p === "string" && p));
}
export function removable(record, remaining, uid, remote) {
  const paths = pathsOf(record);
  for (const other of remaining)
    for (const path of pathsOf(other)) paths.delete(path);
  const prefix = remote ? uid + "/" : "file-";
  return [...paths].filter(
    (p) =>
      p.startsWith(prefix) &&
      /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(
        p.slice(prefix.length),
      ),
  );
}
