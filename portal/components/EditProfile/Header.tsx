"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import SiteHeader from "@/components/Shared/SiteHeader";

export default function Header() {
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const router = useRouter();

  useEffect(() => {
    if (!isLoggingOut) return;
    const timeout = setTimeout(() => {
      router.push("/apply#existing");
    }, 1400);
    return () => clearTimeout(timeout);
  }, [isLoggingOut, router]);

  return (
    <>
      <SiteHeader />
      <div className="max-w-7xl mx-auto px-4 md:px-6 lg:px-8 py-3 flex items-center justify-end">
        <button
          type="button"
          onClick={() => setIsLoggingOut(true)}
          className="text-sm font-semibold text-[var(--brand-blue)] hover:text-[var(--brand-blue-dark)]"
        >
          Logout
        </button>
      </div>

      {isLoggingOut &&
        createPortal(
          <div className="fixed bottom-6 right-6 bg-white border border-gray-200 shadow-lg rounded-lg px-4 py-3 flex items-center gap-3 text-sm text-gray-700 z-[1000]">
            <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></span>
            <div>
              <p className="font-semibold text-gray-900">Logging out...</p>
              <p className="text-gray-500">Redirecting to Existing Voter login</p>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
