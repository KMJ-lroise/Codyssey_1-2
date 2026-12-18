import { useState, useEffect } from "react";
import { store } from "../lib/store";
export default function useRecords(kind, uid, id) {
  const [state, update] = useState({ loading: true });
  const [count, setCount] = useState(0);
  useEffect(() => {
    let active = true;
    update({ loading: true });
    store
      .list(kind, uid, id)
      .then((rows) => {
        if (active)
          update({
            rows: rows
              .filter((r) => !kind || r.kind === kind)
              .sort((a, b) => b.date.localeCompare(a.date)),
          });
      })
      .catch(() => {
        if (active)
          update({
            error:
              "기록을 불러오지 못했습니다. 연결과 저장 권한을 확인해 주세요.",
          });
      });
    return () => {
      active = false;
    };
  }, [kind, uid, id, count]);
  return { ...state, reload: () => setCount((n) => n + 1) };
}
