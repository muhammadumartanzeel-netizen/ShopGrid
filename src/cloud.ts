import { createClient } from "@supabase/supabase-js";
import { projectId, publicAnonKey } from "../utils/supabase/info";
import { useEffect, useRef, useState } from "react";
export const supabase = createClient(`https://${projectId}.supabase.co`, publicAnonKey);
const base = `https://${projectId}.supabase.co/functions/v1/make-server-0258b305`;
export function useCloudStore(session: any, data: any, apply: (d: any) => void, defaults: any) {
  const [status, setStatus] = useState("Local only"),
    [loading, setLoading] = useState(true);
  const latest = useRef(data),
    applyRef = useRef(apply);
  latest.current = data;
  applyRef.current = apply;
  const owner = session?.user?.id || "guest";
  useEffect(() => {
    let cancelled = false,
      busy = false,
      conflict = false,
      ready = false;
    let baseline = "",
      revision: number | null = null;
    const key = `shopgrid-data:${owner}`;
    const saveLocal = (d: any) => {
      localStorage.setItem(key, JSON.stringify(d));
      if (owner !== "guest" && JSON.stringify(d) !== baseline)
        localStorage.setItem(key + ":pending", "1");
    };
    const request = async (method: string, body?: any) => {
      const {
        data: { session: auth },
      } = await supabase.auth.getSession();
      if (!auth) throw Error("Sign in again");
      const r = await fetch(base + "/store", {
        method,
        headers: {
          Authorization: `Bearer ${auth.access_token}`,
          "Content-Type": "application/json",
        },
        body: body ? JSON.stringify(body) : undefined,
      });
      const j = await r.json();
      if (!r.ok)
        throw Error(
          r.status === 409
            ? "Sync conflict"
            : r.status === 404
              ? "Backend not deployed"
              : "Cloud unavailable",
        );
      return j;
    };
    const setData = (d: any) => {
      if (cancelled) return;
      const { _revision, ...clean } = d;
      baseline = JSON.stringify(clean);
      latest.current = clean;
      applyRef.current(clean);
      saveLocal(clean);
    };
    async function start() {
      setLoading(true);
      let cached;
      try {
        cached = JSON.parse(
          localStorage.getItem(key) ||
            (owner === "guest" ? localStorage.getItem("shopgrid-data") || "null" : "null"),
        );
      } catch {}
      const pending = localStorage.getItem(key + ":pending") === "1";
      const local = cached || defaults;
      setData({ ...defaults, ...local });
      if (owner === "guest") {
        ready = true;
        setStatus("Local only");
        setLoading(false);
        return;
      }
      setStatus("Connecting");
      try {
        const remote = await request("GET");
        if (cancelled) return;
        if (remote) {
          if (pending && cached) {
            conflict = true;
            setStatus("Sync conflict");
            setLoading(false);
            return;
          }
          revision = remote._revision || 0;
          setData({ ...defaults, ...remote });
        } else {
          revision = null;
          baseline = "";
        }
        ready = true;
        setStatus("Cloud synced");
      } catch (e: any) {
        if (!cancelled) setStatus(e.message);
      }
      if (!cancelled) setLoading(false);
    }
    async function tick() {
      if (cancelled || busy) return;
      busy = true;
      try {
        const snapshot = JSON.stringify(latest.current);
        saveLocal(latest.current);
        if (owner === "guest" || conflict) return;
        if (!ready) {
          const remote = await request("GET");
          if (cancelled) return;
          if (remote) {
            revision = remote._revision || 0;
            if (snapshot !== baseline) {
              conflict = true;
              setStatus("Sync conflict");
              return;
            }
            setData({ ...defaults, ...remote });
          } else {
            revision = null;
            baseline = "";
          }
          ready = true;
        }
        if (snapshot !== baseline) {
          const result = await request("PUT", { ...latest.current, _revision: revision });
          if (cancelled) return;
          revision = result._revision;
          baseline = snapshot;
          localStorage.removeItem(key + ":pending");
          setStatus("Cloud synced");
        } else {
          const remote = await request("GET");
          if (cancelled) return;
          if (remote && (remote._revision || 0) !== revision) {
            if (JSON.stringify(latest.current) !== baseline) {
              conflict = true;
              setStatus("Sync conflict");
              return;
            }
            revision = remote._revision || 0;
            setData({ ...defaults, ...remote });
          }
          setStatus("Cloud synced");
        }
      } catch (e: any) {
        if (!cancelled) {
          setStatus(e.message);
          if (e.message === "Sync conflict") conflict = true;
        }
      } finally {
        busy = false;
      }
    }
    start();
    const timer = setInterval(tick, 5000);
    window.addEventListener("online", tick);
    const flush = () => saveLocal(latest.current);
    window.addEventListener("pagehide", flush);
    return () => {
      cancelled = true;
      clearInterval(timer);
      window.removeEventListener("online", tick);
      window.removeEventListener("pagehide", flush);
    };
  }, [owner]);
  useEffect(() => {
    if (!loading) localStorage.setItem(`shopgrid-data:${owner}`, JSON.stringify(data));
  }, [JSON.stringify(data), loading, owner]);
  return { status, loading };
}
