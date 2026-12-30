import { useEffect, useState } from "react";

import { fetchSession } from "../api/session";
import type { SessionResult } from "../api/session";

export function useSession() {
  const [session, setSession] = useState<SessionResult | "loading">("loading");

  useEffect(() => {
    void fetchSession().then(setSession);
  }, []);

  return session;
}
