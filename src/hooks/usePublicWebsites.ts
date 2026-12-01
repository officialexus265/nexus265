"use client";

import { useState, useEffect } from "react";
import { Website } from "@/types";
import { getPublicWebsites } from "@/data/websites";

export function usePublicWebsites(limit = 12) {
  const [websites, setWebsites] = useState<Website[]>(() => getPublicWebsites().slice(0, limit));
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    const fromLocal = (): Website[] | null => {
      try {
        const raw = localStorage.getItem("devhub_websites");
        if (raw) {
          const list = JSON.parse(raw) as Website[];
          return list.slice(0, limit);
        }
      } catch {}
      return null;
    };

    fetch("/api/websites?public=1")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (cancelled) return;
        if (Array.isArray(data) && data.length > 0) {
          setWebsites(data.slice(0, limit));
        } else {
          const local = fromLocal();
          if (local && local.length > 0) setWebsites(local);
        }
      })
      .catch(() => {
        if (cancelled) return;
        const local = fromLocal();
        if (local && local.length > 0) setWebsites(local);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [limit]);

  return { websites, loading };
}
