import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { unregisterPush } from "../../../services/pushService";
import { useAuthStore } from "../store/authStore.js";

export default function useLogout() {
  const [busy, setBusy] = useState(false);
  const queryClient = useQueryClient();
  const storeLogout = useAuthStore((s) => s.logout);

  const handleLogout = (e) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    unregisterPush();
    setTimeout(() => {
      queryClient.clear();
      // Previously this only cleared sessionStorage directly, so the
      // refresh token stayed valid server-side after every "Logout"
      // click (and the cached "permissions" blob was never cleared
      // either) - storeLogout() is the one place that already does
      // both correctly (POSTs /auth/logout to revoke it, then clears
      // every sessionStorage key including permissions). It also does
      // its own window.location.replace("/"), so nothing further is
      // needed here.
      storeLogout();
    }, 600);
  };

  return { busy, handleLogout };
}
