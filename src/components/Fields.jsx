import { useEffect, useState } from "react";
import { store } from "../lib/store";
export function Field({
  label,
  value,
  onChange,
  type = "text",
  options,
  ...props
}) {
  const Tag = options ? "select" : type === "memo" ? "textarea" : "input";
  return (
    <label>
      {label}
      <Tag
        {...props}
        type={type}
        value={value ?? ""}
        onChange={(e) => onChange(e.target.value)}
      >
        {options?.map((v) => (
          <option key={v}>{v}</option>
        ))}
      </Tag>
    </label>
  );
}
export function useMedia(path) {
  const [url, update] = useState("");
  useEffect(() => {
    let active = true,
      temp;
    update("");
    store
      .resolve(path)
      .then((v) => {
        temp = v;
        if (active) update(v);
        else release();
      })
      .catch(() => {});
    function release() {
      if (temp?.startsWith("blob:")) URL.revokeObjectURL(temp);
    }
    return () => {
      active = false;
      release();
    };
  }, [path]);
  return url;
}
export function Cover({ item }) {
  const url = useMedia(item.cover);
  const [failed, fail] = useState("");
  return url && failed !== url ? (
    <img
      draggable={false}
      onError={() => fail(url)}
      src={url}
      alt={item.title}
    />
  ) : (
    <div className={"default " + item.kind}>
      <b>{item.category}</b>
    </div>
  );
}
export function Notice({ text, error, retry }) {
  return (
    <div
      role={error ? "alert" : "status"}
      className={error ? "error" : "notice"}
    >
      {error || text}
      {retry && <button onClick={retry}>다시 시도</button>}
    </div>
  );
}
export function FileLink({ file }) {
  const src = useMedia(file.path);
  return src ? (
    <a href={src} download={file.name} target="_blank" rel="noreferrer">
      {file.name}
    </a>
  ) : null;
}
