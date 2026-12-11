"use client";

import type { ReactNode } from "react";
import { useSession } from "@/hooks/useSession";
import Footer from "./Footer";
import GuestNotice from "./GuestNotice";
import Welcome from "./Welcome";

export default function AuthGate({ children }: { children: ReactNode }) {
  const { ready, session, noticeSeen } = useSession();
  if (!ready) return null;
  if (!session) return <Welcome />;
  return (
    <>
      {session.kind === "guest" && !noticeSeen && <GuestNotice />}
      {children}
      <Footer />
    </>
  );
}
