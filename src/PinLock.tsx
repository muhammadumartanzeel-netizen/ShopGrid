import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { LockKeyhole, ShieldCheck } from "lucide-react";
type Config = { salt: string; hash: string };
async function digest(pin: string, salt: string) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(pin), "PBKDF2", false, [
    "deriveBits",
  ]);
  const result = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt: new TextEncoder().encode(salt), iterations: 210000, hash: "SHA-256" },
    key,
    256,
  );
  return Array.from(new Uint8Array(result), (b) => b.toString(16).padStart(2, "0")).join("");
}
export default function PinLock({
  owner,
  t,
  lockRequest,
  onSetupPin,
}: {
  owner: string;
  t: (s: string) => string;
  lockRequest: number;
  onSetupPin: () => void;
}) {
  const key = `shopgrid-pin:${owner}`;
  const [config, setConfig] = useState<Config | null>(null),
    [locked, setLocked] = useState(false),
    [pin, setPin] = useState(""),
    [confirm, setConfirm] = useState(""),
    [old, setOld] = useState(""),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [attempts, setAttempts] = useState(0),
    [blockedUntil, setBlockedUntil] = useState(0);
  useEffect(() => {
    if (!lockRequest) return;
    if (!config) {
      onSetupPin();
      return;
    }
    setPin("");
    setError("");
    setLocked(true);
  }, [lockRequest]);
  useEffect(() => {
    try {
      const c = JSON.parse(localStorage.getItem(key) || "null");
      setConfig(c);
      setLocked(!!c);
    } catch {
      setConfig(null);
    }
    setPin("");
    setConfirm("");
    setOld("");
    setError("");
    setAttempts(0);
    setBlockedUntil(0);
  }, [key]);
  useEffect(() => {
    if (!config) return;
    let timer: ReturnType<typeof setTimeout>;
    const reset = () => {
      clearTimeout(timer);
      timer = setTimeout(() => setLocked(true), 5 * 60 * 1000);
    };
    reset();
    const hidden = () => {
      if (document.hidden) setLocked(true);
    };
    window.addEventListener("pointerdown", reset);
    window.addEventListener("keydown", reset);
    document.addEventListener("visibilitychange", hidden);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("pointerdown", reset);
      window.removeEventListener("keydown", reset);
      document.removeEventListener("visibilitychange", hidden);
    };
  }, [config]);
  async function verify(value: string) {
    return !!config && (await digest(value, config.salt)) === config.hash;
  }
  async function unlock(e: React.FormEvent) {
    e.preventDefault();
    if (Date.now() < blockedUntil) {
      setError(t("Too many attempts. Wait 30 seconds."));
      return;
    }
    setBusy(true);
    try {
      if (await verify(pin)) {
        setLocked(false);
        setPin("");
        setError("");
        setAttempts(0);
      } else {
        setError(t("Incorrect PIN"));
        setPin("");
        setAttempts(attempts + 1);
        if (attempts >= 4) {
          setBlockedUntil(Date.now() + 30000);
          setAttempts(0);
        }
      }
    } finally {
      setBusy(false);
    }
  }
  const field = (value: string, set: (s: string) => void) => (
    <input
      type="password"
      inputMode="numeric"
      pattern="[0-9]{4,6}"
      minLength={4}
      maxLength={6}
      autoComplete="off"
      value={value}
      onChange={(e) => set(e.target.value.replace(/\D/g, ""))}
      required
    />
  );
  return (
    <>
      <section className="card padded">
        <div className="section-heading">
          <h2>
            <ShieldCheck size={17} /> {t("App lock")}
          </h2>
          <span className="cash">{t(config ? "Enabled" : "Not set")}</span>
        </div>
        <p className="muted">
          {t(
            "Protect this device with a 4–6 digit PIN. Locks after 5 minutes of inactivity or when you switch away.",
          )}
        </p>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            setError("");
            try {
              if (config && !(await verify(old))) {
                setError(t("Incorrect PIN"));
                return;
              }
              if (pin !== confirm) {
                setError(t("PINs do not match"));
                return;
              }
              const salt = crypto.randomUUID();
              const c = { salt, hash: await digest(pin, salt) };
              localStorage.setItem(key, JSON.stringify(c));
              setConfig(c);
              setPin("");
              setConfirm("");
              setOld("");
            } finally {
              setBusy(false);
            }
          }}
        >
          {config && (
            <label>
              {t("Current PIN")}
              {field(old, setOld)}
            </label>
          )}
          <label>
            {t("New PIN")}
            {field(pin, setPin)}
          </label>
          <label>
            {t("Confirm PIN")}
            {field(confirm, setConfirm)}
          </label>
          <button className="btn primary" disabled={busy}>
            {t(config ? "Change PIN" : "Set PIN")}
          </button>
          {config && (
            <>
              <button
                type="button"
                className="btn"
                onClick={() => {
                  setPin("");
                  setError("");
                  setLocked(true);
                }}
              >
                <LockKeyhole size={14} />
                {t("Lock now")}
              </button>
              <button
                type="button"
                className="btn"
                disabled={busy}
                onClick={async () => {
                  if (!(await verify(old))) {
                    setError(t("Enter your current PIN to remove the lock."));
                    return;
                  }
                  localStorage.removeItem(key);
                  setConfig(null);
                  setOld("");
                  setError("");
                }}
              >
                {t("Remove PIN")}
              </button>
            </>
          )}
        </form>
        {error && !locked && (
          <p role="alert" className="form-error">
            {error}
          </p>
        )}
        <p className="muted">
          {t(
            "Device-only privacy lock, not data encryption. PINs are not included in backups or synced. Keep your PIN safe.",
          )}
        </p>
      </section>
      {locked &&
        createPortal(
          <div className="lock-screen">
            <form className="lock-panel card padded" onSubmit={unlock}>
              <span className="preference-icon">
                <LockKeyhole size={25} />
              </span>
              <h2>{t("Your store is locked")}</h2>
              <p className="muted">{t("Enter your PIN to return to ShopGrid.")}</p>
              {field(pin, setPin)}
              {error && (
                <p className="form-error" role="alert">
                  {error}
                </p>
              )}
              <button disabled={busy} className="btn primary wide">
                {t("Unlock")}
              </button>
              <p className="muted">{t("This PIN protects access on this device only.")}</p>
            </form>
          </div>,
          document.body,
        )}
    </>
  );
}
