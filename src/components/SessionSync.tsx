"use client";

import { useSession, signOut } from "next-auth/react";
import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";

/**
 * SessionSync handles cases where a user logs in as someone else 
 * in a different tab. It ensures all tabs stay in sync.
 */
export default function SessionSync() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const lastUserId = useRef<string | null>(null);

  useEffect(() => {
    // We use BroadcastChannel to talk between tabs
    const channel = new BroadcastChannel("projex_auth_channel");

    if (status === "authenticated" && session?.user?.id) {
      if (lastUserId.current && lastUserId.current !== session.user.id) {
        // Fallback: If session changed locally without a broadcast
        window.location.reload();
      }
      lastUserId.current = session.user.id;
      
      // Broadcast that this tab is now this user
      channel.postMessage({ type: "SESSION_UPDATE", userId: session.user.id });
    }

    channel.onmessage = (event) => {
      if (event.data.type === "SESSION_UPDATE") {
        const newUserId = event.data.userId;
        if (session?.user?.id && newUserId !== session.user.id) {
          console.log("[SESSION] User changed in another tab. Refreshing...");
          // If we detect a different user in another tab, we MUST refresh to stay secure
          window.location.reload();
        }
      }
      if (event.data.type === "SIGN_OUT") {
        signOut({ callbackUrl: "/login", redirect: true });
      }
    };

    return () => channel.close();
  }, [session, status, router]);

  return null;
}
