import { createContext, useState, useEffect } from "react";
import { db } from "../lib/store";
export const Account = createContext({});
export default function useAccount() {
  const [user, setUser] = useState(db ? undefined : null);
  const [access, setAccess] = useState(null);
  useEffect(() => {
    if (!db) return;
    const { data } = db.auth.onAuthStateChange((event, session) => {
      setUser(session?.user || null);
      if (!session) setAccess(null);
    });
    return () => data.subscription.unsubscribe();
  }, []);
  useEffect(() => {
    if (!user) return;
    let active = true;
    db.from("members")
      .select("role")
      .eq("uid", user.id)
      .maybeSingle()
      .then(({ data }) => {
        if (active) setAccess({ id: user.id, role: data?.role });
      });
    return () => {
      active = false;
    };
  }, [user?.id]);
  return {
    user,
    admin: !!user && access?.id === user.id && access.role === "admin",
  };
}
