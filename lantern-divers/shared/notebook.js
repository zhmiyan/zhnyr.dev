// Only one tab can use a guest journal at a time, but others can be waiting
// on shore. Keep the same Set objects the HUD and chart hold across admissions.
export function notebook(store, key, catalog, ids, restore) {
  let last;
  function refresh() {
    let raw, data;
    try {
      raw = store.getItem(key);
      // On a full/read-only disk the in-memory copy may be newer than this.
      if (raw === last) return;
      data = raw == null ? { ids: [] } : JSON.parse(raw);
    } catch {
      return;
    }
    if (!Array.isArray(data?.ids)) return;
    last = raw;
    ids.clear();
    for (const item of catalog)
      if (data.ids.includes(item.id)) ids.add(item.id);
    restore(data);
  }
  function save(fields) {
    try {
      const raw = JSON.stringify({ ids: [...ids], ...fields });
      store.setItem(key, raw);
      last = raw;
    } catch {
      // Storage is optional. Keep playing with this tab's copy.
    }
  }
  refresh();
  return { refresh, save };
}
