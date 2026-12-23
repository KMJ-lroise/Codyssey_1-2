export function proof(value, email, project) {
  const raw = value.trim();
  if (/^\d{6,10}$/.test(raw))
    return { type: "email", email: email.trim(), token: raw };
  try {
    const u = new URL(raw);
    const type = u.searchParams.get("type"),
      token_hash = u.searchParams.get("token");
    if (
      u.origin === new URL(project).origin &&
      u.protocol === "https:" &&
      !u.username &&
      !u.password &&
      u.pathname === "/auth/v1/verify" &&
      ["signup", "magiclink", "email"].includes(type) &&
      token_hash &&
      /^[A-Za-z0-9_-]{20,256}$/.test(token_hash)
    )
      return { type, token_hash };
  } catch {}
  return null;
}
