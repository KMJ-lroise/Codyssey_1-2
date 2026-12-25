// The server enforces access. This label explains its time window to the author.
export function visibility(item, now = Date.now()) {
  if (!["전체 공개", "초대 공개"].includes(item.access)) return "비공개";
  if (item.ends && Date.parse(item.ends) <= now)
    return "비공개 · 공개 기간 종료";
  if (item.starts && Date.parse(item.starts) > now)
    return "비공개 · " + item.access + " 예정";
  return item.access;
}
