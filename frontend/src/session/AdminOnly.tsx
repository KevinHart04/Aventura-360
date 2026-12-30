import type { ReactNode } from "react";

import { NoPermission } from "./NoPermission";
import { RequireSession } from "./RequireSession";

interface AdminOnlyProps {
  children: ReactNode;
}

// NOTE: esto solo decide qué se muestra, el permiso real lo controla el backend
export function AdminOnly({ children }: AdminOnlyProps) {
  return (
    <RequireSession>
      {(user) => (user.is_staff ? children : <NoPermission />)}
    </RequireSession>
  );
}
