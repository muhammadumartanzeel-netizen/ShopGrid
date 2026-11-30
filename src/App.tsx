import { useEffect, useState } from "react";
import {
  LayoutDashboard,
  ShoppingBag,
  Package,
  ArrowUpRight,
  Video,
  MessagesSquare,
  ChartNoAxesCombined,
  Settings,
  Store,
  ChevronsUpDown,
  Globe,
  Bell,
  ShieldCheck,
  ScanBarcode,
  Plus,
  Lightbulb,
  HardDrive,
  X,
  MoreVertical,
  Grid2X2,
  Mic,
  Download,
  CalendarDays,
  ReceiptText,
  Sun,
  Moon,
  Check,
  LockKeyhole,
} from "lucide-react";
import { projectId, publicAnonKey } from "../utils/supabase/info";
import "./index.css";
import { translate } from "./i18n";
import Receipts, { ReceiptPaper, saveReceipt } from "./Receipts";
import PinLock from "./PinLock";
import ShopGridIcon from "./app/App";
import { validateBackup } from "./backup";
import { supabase, useCloudStore } from "./cloud";
const icons: Record<string, any> = {
  Dashboard: LayoutDashboard,
  Sales: ShoppingBag,
  Inventory: Package,
  Expenses: ArrowUpRight,
  CCTV: Video,
  "Global chat": MessagesSquare,
  Reports: ChartNoAxesCombined,
  Receipts: ReceiptText,
  Settings,
};
function Icon({ name, size = 18 }: { name: string; size?: number }) {
  const Component = icons[name] || ScanBarcode;
  return <Component size={size} strokeWidth={1.65} />;
}
const initialProducts = [
  {
    id: 1,
    name: "Dalda Cooking Oil",
    detail: "1 litre pouch",
    category: "Cooking essentials",
    price: 560,
    stock: 8,
    barcode: "896400000001",
    color: "#f6e8cb",
    abbr: "Dalda",
  },
  {
    id: 2,
    name: "Tapal Danedar Tea",
    detail: "190 g pack",
    category: "Beverages",
    price: 480,
    stock: 5,
    barcode: "896400000002",
    color: "#f5dadd",
    abbr: "TAPAL",
  },
  {
    id: 3,
    name: "Shan Biryani Masala",
    detail: "50 g box",
    category: "Spices",
    price: 120,
    stock: 4,
    barcode: "896400000003",
    color: "#f7e3c8",
    abbr: "Shan",
  },
  {
    id: 4,
    name: "National Sugar",
    detail: "1 kg bag",
    category: "Grocery",
    price: 165,
    stock: 42,
    barcode: "896400000004",
    color: "#e2e9f2",
    abbr: "Sugar",
  },
  {
    id: 5,
    name: "Milkpak Full Cream",
    detail: "1 litre carton",
    category: "Dairy",
    price: 300,
    stock: 36,
    barcode: "896400000005",
    color: "#dce9dd",
    abbr: "Milkpak",
  },
];
type Product = (typeof initialProducts)[number];
const money = (n: number) => new Intl.NumberFormat("en-PK").format(n);
function App() {
  const [lockRequest, setLockRequest] = useState(0);
  const [preferences, setPreferences] = useState<{
    theme: "light" | "dark";
    language: "en" | "ur";
  }>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("shopgrid-preferences") || "{}");
      return {
        theme: saved.theme === "dark" ? "dark" : "light",
        language: saved.language === "ur" ? "ur" : "en",
      };
    } catch {
      return { theme: "light", language: "en" };
    }
  });
  const t = (value: string | undefined | null) => translate(value, preferences.language);
  useEffect(() => {
    localStorage.setItem("shopgrid-preferences", JSON.stringify(preferences));
    document.documentElement.dataset.theme = preferences.theme;
    document.documentElement.lang = preferences.language;
    document.documentElement.dir = preferences.language === "ur" ? "rtl" : "ltr";
    document.documentElement.style.colorScheme = preferences.theme;
  }, [preferences]);
  const [tab, setTab] = useState("Dashboard"),
    [products, setProducts] = useState<Product[]>(initialProducts),
    [sales, setSales] = useState<any[]>([]),
    [expenses, setExpenses] = useState<any[]>([]),
    [modal, setModal] = useState(""),
    [toast, setToast] = useState(""),
    [search, setSearch] = useState(""),
    [cart, setCart] = useState<Record<number, number>>({}),
    [cash, setCash] = useState(""),
    [discount, setDiscount] = useState(""),
    [period, setPeriod] = useState("This week"),
    [messages, setMessages] = useState<any[]>([]),
    [text, setText] = useState(""),
    [session, setSession] = useState<any>(null),
    [cloudReady, setCloudReady] = useState(false),
    [sync, setSync] = useState(false),
    [receipt, setReceipt] = useState<any>(null),
    [stream, setStream] = useState<MediaStream | null>(null),
    [recorder, setRecorder] = useState<MediaRecorder | null>(null),
    [folder, setFolder] = useState<any>(null),
    [profile, setProfile] = useState(() => {
      try {
        return (
          JSON.parse(localStorage.getItem("shopgrid-profile") || "null") || {
            name: "Khan General Store",
            location: "Peshawar, Khyber Pakhtunkhwa",
          }
        );
      } catch {
        return { name: "Khan General Store", location: "Peshawar, Khyber Pakhtunkhwa" };
      }
    });
  const notify = (s: string) => {
    setToast(s);
    setTimeout(() => setToast(""), 4000);
  };
  const api = async (path: string, method = "GET", data?: any) => {
    const r = await fetch(
      `https://${projectId}.supabase.co/functions/v1/make-server-0258b305${path}`,
      {
        method,
        headers: {
          Authorization: `Bearer ${session?.access_token || publicAnonKey}`,
          "Content-Type": "application/json",
        },
        body: data ? JSON.stringify(data) : undefined,
      },
    );
    const j = await r.json();
    if (!r.ok) throw Error(j.error || "Connection failed");
    return j;
  };
  useEffect(() => {
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, current) => setSession(current));
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    return () => subscription.unsubscribe();
  }, []);
  const cloud = useCloudStore(
    session,
    { products, sales, expenses, profile },
    (d) => {
      setProducts(d.products);
      setSales(d.sales);
      setExpenses(d.expenses);
      setProfile(d.profile);
      setCart({});
    },
    {
      products: initialProducts,
      sales: [],
      expenses: [],
      profile: { name: "Khan General Store", location: "Peshawar, Khyber Pakhtunkhwa" },
    },
  );
  useEffect(() => setSync(cloud.status === "Cloud synced"), [cloud.status]);
  useEffect(() => {
    if (tab !== "Global chat" || !session) return;
    const load = () =>
      api("/messages")
        .then(setMessages)
        .catch(() => {});
    load();
    const timer = setInterval(load, 5000);
    return () => clearInterval(timer);
  }, [tab, session]);
  useEffect(
    () => () => {
      stream?.getTracks().forEach((t) => t.stop());
    },
    [stream],
  );
  const total = Object.entries(cart).reduce(
    (s, [id, q]) => s + (products.find((p) => p.id === +id)?.price || 0) * q,
    0,
  );
  const add = (p: Product) => {
    if ((cart[p.id] || 0) >= p.stock) return notify("Not enough stock");
    setCart({ ...cart, [p.id]: (cart[p.id] || 0) + 1 });
  };
  const download = (data: string, name: string, type = "text/csv") => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([data], { type }));
    a.download = name;
    a.click();
    URL.revokeObjectURL(a.href);
  };
  const camera = async () => {
    try {
      setStream(await navigator.mediaDevices.getUserMedia({ video: true, audio: false }));
    } catch {
      notify("Camera access unavailable. Check camera permissions.");
    }
  };
  const checkout = () => {
    if (!total) return;
    const deduction = Math.min(total, Math.max(0, Number(discount) || 0));
    const due = total - deduction;
    const tendered = cash === "" ? due : Number(cash);
    if (!Number.isFinite(tendered) || tendered < due)
      return notify("Cash received is less than the total.");
    const sale = {
      id: `SG-${Date.now().toString(36).toUpperCase()}-${crypto.randomUUID().slice(0, 4).toUpperCase()}`,
      amount: due,
      subtotal: total,
      discount: deduction,
      tax: 0,
      tendered,
      change: tendered - due,
      store: { ...profile },
      cashier: session?.user?.user_metadata?.name || "Store owner",
      items: Object.entries(cart).map(([id, q]) => ({
        ...products.find((p) => p.id === +id),
        qty: q,
      })),
      time: new Date().toISOString(),
      method: "Cash",
    };
    setSales([sale, ...sales]);
    setProducts(products.map((p) => ({ ...p, stock: p.stock - (cart[p.id] || 0) })));
    setReceipt(sale);
    setCart({});
    setCash("");
    setDiscount("");
    setModal("Receipt");
    notify("Sale completed. Inventory updated.");
  };
  async function send(kind = "text", content = text) {
    if (!content.trim()) return;
    try {
      await api("/messages", "POST", { kind, content });
      setText("");
      setMessages(await api("/messages"));
    } catch (e: any) {
      notify(e.message);
    }
  }
  async function media(file: File) {
    if (file.size > 8 * 1024 * 1024) return notify("Please choose a file under 8 MB");
    const reader = new FileReader();
    reader.onload = () =>
      send(
        file.type.startsWith("image") ? "image" : file.type.startsWith("video") ? "video" : "audio",
        reader.result as string,
      );
    reader.readAsDataURL(file);
  }
  return (
    <div className="app">
      <aside className="sidebar">
        <a className="brand" onClick={() => setTab("Dashboard")}>
          <span className="brand-mark">
            <ShopGridIcon />
          </span>
          ShopGrid<span className="brand-dot">.</span>
        </a>
        <button className="store-switch" onClick={() => setTab("Settings")}>
          <span className="store-icon">
            <Store size={19} />
          </span>
          <span>
            <b>{profile.name}</b>
            <small>{t("Peshawar, KPK")}</small>
          </span>
          <span className="chevrons">
            <ChevronsUpDown size={12} />
          </span>
        </button>
        <div className="nav-label">{t("WORKSPACE")}</div>
        <nav>
          {Object.keys(icons)
            .filter((n) => n !== "Settings")
            .map((n, i) => (
              <button
                key={n}
                className={tab === n ? "active" : ""}
                onClick={() => {
                  setTab(n);
                  setSearch("");
                }}
              >
                <span className="nav-icon">
                  <Icon name={n} />
                </span>
                {t(n)}
                {n === "Inventory" && <em>5</em>}
                {n === "Global chat" && <span className="new-dot" />}
              </button>
            ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="local-note">
            <span className="shield">
              <ShieldCheck size={22} />
            </span>
            <b>{t("Your shop. Your data.")}</b>
            <p>
              {" "}
              {t("Built to keep your business")} <br /> {t("moving, even offline.")}{" "}
            </p>
            <span className="offline-dot" /> {t("Offline-ready")}{" "}
          </div>
          <button
            className={"settings " + (tab === "Settings" ? "active" : "")}
            onClick={() => setTab("Settings")}
          >
            <span>
              <Settings size={18} />
            </span>{" "}
            {t("Settings")}{" "}
          </button>
          <button className="profile" onClick={() => setModal("Account")}>
            <span className="avatar">AK</span>
            <span>
              <b>{t("Ahmed Khan")}</b>
              <small>{t("Store owner")}</small>
            </span>
            <span>⋮</span>
          </button>
        </div>
      </aside>
      <div className="workspace">
        <header>
          <div className="breadcrumb">
            {" "}
            {t("Workspace")} <span>/</span> <b>{t(tab)}</b>
          </div>
          <div className="header-actions">
            <button
              className="header-lock"
              type="button"
              title={t("Lock app")}
              aria-label={t("Lock app")}
              onClick={() => setLockRequest((n) => n + 1)}
            >
              <LockKeyhole size={17} strokeWidth={1.7} />
              <span>{t("Lock")}</span>
            </button>
            <span className="connected">
              <i />
              {t(sync ? "Cloud synced" : "Offline-ready")}
            </span>
            <button
              className="language"
              onClick={() => setTab("Settings")}
              aria-label={t("Language")}
            >
              <Globe size={13} /> {preferences.language === "ur" ? "اردو" : "English"}⌄
            </button>
            <button
              className="bell"
              onClick={() => {
                setModal("Notifications");
              }}
            >
              <Bell size={18} />
              <i />
            </button>
            <span className="avatar small">AK</span>
          </div>
        </header>
        <main>
          {(cloud.status !== "Cloud synced" || !session) && (
            <div className="sync-notice">
              <span>{t(cloud.status)}</span>
              <span>
                {t(
                  session
                    ? "Keep a local backup until Cloud synced is shown."
                    : "Sign in to sync your store across devices.",
                )}
              </span>
              <button onClick={() => setModal("Account")}>
                {t(session ? "Account" : "Sign in")}
              </button>
            </div>
          )}
          {cloud.loading && <div className="sync-loading">{t("Loading your store…")}</div>}

          <div className="page-heading">
            <div>
              <div className="eyebrow">{t("YOUR STORE AT A GLANCE")}</div>
              <h1>
                {t(
                  tab === "Dashboard"
                    ? "A good day for business."
                    : tab === "Sales"
                      ? "Make every sale count."
                      : tab === "Inventory"
                        ? "Everything on your shelves."
                        : tab === "Expenses"
                          ? "Keep your spending in check."
                          : tab === "CCTV"
                            ? "An extra pair of eyes."
                            : tab === "Global chat"
                              ? "Your local business community."
                              : tab === "Reports"
                                ? "The bigger picture."
                                : tab === "Receipts"
                                  ? "A record of every sale."
                                  : "Make ShopGrid yours.",
                )}
              </h1>
              <p>
                {t(
                  tab === "Dashboard"
                    ? "Assalam-o-Alaikum, Ahmed. Here’s what’s happening at your store today."
                    : {
                        Sales: "Scan, sell, and keep the queue moving.",
                        Inventory: "Manage your products, prices, and stock in one place.",
                        Expenses: "A clear record of every rupee spent.",
                        CCTV: "Monitor your counter and save recordings to storage you control.",
                        "Global chat": "Connect with shopkeepers across Khyber Pakhtunkhwa.",
                        Reports: "Turn your everyday records into useful insights.",
                        Receipts: "Every receipt, organized and ready when you need it.",
                        Settings: "Your store details, cloud connection, and data.",
                      }[tab],
                )}
              </p>
            </div>
            <div className="heading-actions">
              <button className="btn" onClick={() => setModal("Date range")}>
                <CalendarDays size={13} /> <span>{t("May 18, 2025")}</span>⌄
              </button>
              <button
                className="btn primary"
                onClick={() => {
                  setTab("Sales");
                  setSearch("");
                }}
              >
                <Plus size={14} /> <span>{t("New sale")}</span>
              </button>
            </div>
          </div>
          {tab === "Dashboard" && (
            <>
              <div className="stats">
                {[
                  {
                    title: "Today’s sales",
                    value: money(24580 + sales.reduce((s, x) => s + x.amount, 0)),
                    delta: "+12.8%",
                    sub: "vs. yesterday",
                    icon: "↗",
                    line: "M0 31 L12 25 L25 29 L36 17 L48 24 L60 14 L72 18 L85 5 L99 9 L112 0",
                    color: "#4c8062",
                  },
                  {
                    title: "Transactions",
                    value: String(48 + sales.length),
                    delta: "+8.2%",
                    sub: "vs. yesterday",
                    icon: "▤",
                    line: "M0 30 L15 30 L26 18 L37 22 L50 13 L63 19 L75 9 L87 16 L101 4 L112 7",
                    color: "#748cba",
                  },
                  {
                    title: "Today’s expenses",
                    value: money(4250 + expenses.reduce((s, x) => s + x.amount, 0)),
                    delta: "−5.4%",
                    sub: "vs. yesterday",
                    icon: "↗",
                    line: "M0 6 L13 13 L26 9 L38 24 L50 18 L62 21 L76 30 L88 24 L100 31 L112 28",
                    color: "#c99968",
                  },
                  {
                    title: "Low-stock products",
                    value: String(products.filter((p) => p.stock < 10).length),
                    delta: "Needs attention",
                    sub: "Restock to keep selling",
                    icon: "◇",
                    color: "#bf8a4a",
                  },
                ].map((s, i) => (
                  <div className="stat card" key={s.title}>
                    <div className="stat-top">
                      {t(s.title)}
                      <span className={"stat-icon tone" + i}>
                        <Icon
                          name={i === 0 ? "Expenses" : i === 1 ? "Sales" : "Inventory"}
                          size={17}
                        />
                      </span>
                    </div>
                    <div className="stat-value">
                      {i === 0 || i === 2 ? <small>{t("Rs.")}</small> : null}
                      {s.value}
                      {i === 3 && <span className="unit">{t("products")}</span>}
                    </div>
                    <div className="stat-footer">
                      <span>
                        <b className={i === 3 ? "warning-text" : ""}>{t(s.delta)}</b>
                        <small>{t(s.sub)}</small>
                      </span>
                      {s.line && (
                        <svg width="102" height="38" viewBox="0 0 115 40">
                          <path d={s.line} stroke={s.color} strokeWidth="2" fill="none" />
                        </svg>
                      )}
                    </div>
                  </div>
                ))}
              </div>
              <div className="middle-grid">
                <section className="card chart-card">
                  <div className="section-heading">
                    <div>
                      <h2>{t("Sales overview")}</h2>
                      <p>{t("A little progress, every day.")}</p>
                    </div>
                    <select value={period} onChange={(e) => setPeriod(e.target.value)}>
                      <option value="This week">{t("This week")}</option>
                      <option value="Last week">{t("Last week")}</option>
                      <option value="This month">{t("This month")}</option>
                    </select>
                  </div>
                  <div className="chart-summary">
                    <strong>
                      {" "}
                      {t("Rs.")}{" "}
                      {period === "This week"
                        ? "148,250"
                        : period === "Last week"
                          ? "131,420"
                          : "582,640"}
                    </strong>
                    <span className="growth">↗ 12.8%</span>
                    <span>{t("vs. previous period")}</span>
                    <div className="legend">
                      <i /> {t("Sales")} <i /> {t("Expenses")}{" "}
                    </div>
                  </div>
                  <div className="chart">
                    <div className="y-labels">
                      <span>{t("30k")}</span>
                      <span>{t("20k")}</span>
                      <span>{t("10k")}</span>
                      <span>0</span>
                    </div>
                    <svg viewBox="0 0 760 190" preserveAspectRatio="none">
                      <defs>
                        <linearGradient id="fill" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0" stopColor="#568d68" stopOpacity=".18" />
                          <stop offset="1" stopColor="#568d68" stopOpacity="0" />
                        </linearGradient>
                      </defs>
                      {[15, 65, 115, 165].map((y) => (
                        <line
                          key={y}
                          x1="0"
                          y1={y}
                          x2="760"
                          y2={y}
                          stroke="#eceeeb"
                          strokeDasharray="4 4"
                        />
                      ))}
                      <path
                        d="M0 128 C55 128 68 75 122 81 S210 128 252 106 S339 28 380 48 S461 94 505 73 S583 111 633 69 S713 21 760 30 L760 180 L0 180Z"
                        fill="url(#fill)"
                      />
                      <path
                        d={
                          period === "Last week"
                            ? "M0 140 Q120 40 252 115 T505 80 T760 55"
                            : "M0 128 C55 128 68 75 122 81 S210 128 252 106 S339 28 380 48 S461 94 505 73 S583 111 633 69 S713 21 760 30"
                        }
                        fill="none"
                        stroke="#4f7c5d"
                        strokeWidth="3"
                      />
                      <path
                        d="M0 157 C70 155 75 142 122 147 S210 139 252 150 S329 123 380 137 S465 139 505 130 S590 147 633 137 S712 141 760 125"
                        fill="none"
                        stroke="#caa478"
                        strokeWidth="2"
                        strokeDasharray="5 5"
                      />
                    </svg>
                  </div>
                  <div className="x-labels">
                    {[
                      "Mon, 12",
                      "Tue, 13",
                      "Wed, 14",
                      "Thu, 15",
                      "Fri, 16",
                      "Sat, 17",
                      "Sun, 18",
                    ].map((d) => (
                      <span key={d}>{d}</span>
                    ))}
                  </div>
                </section>
                <section className="card quick-card">
                  <h2>{t("Let’s get things done")}</h2>
                  <p>{t("Your everyday tools, one tap away.")}</p>
                  <div className="quick-grid">
                    {[
                      ["▥", "Scan & sell", "Sales"],
                      ["◇", "Add product", "Inventory"],
                      ["↗", "Add expense", "Expenses"],
                      ["▣", "View cameras", "CCTV"],
                    ].map(([icon, label, target]) => (
                      <button
                        key={label}
                        onClick={() => {
                          setTab(target);
                          if (label === "Add product" || label === "Add expense") setModal(label);
                          if (label === "Scan & sell") setModal("Scan barcode");
                        }}
                      >
                        <span>
                          <Icon name={label === "Scan & sell" ? "Scan" : target} size={23} />
                        </span>
                        <b>{t(label)}</b>
                      </button>
                    ))}
                  </div>
                  <div className="tip">
                    <span>
                      <Lightbulb size={20} />
                    </span>
                    <div>
                      <b>{t("A small tip for a better day")}</b>
                      <p>
                        {" "}
                        {t("Keep your stock updated. A full shelf")} <br />{" "}
                        {t("is a happy customer.")}{" "}
                      </p>
                    </div>
                  </div>
                </section>
              </div>
              <div className="bottom-grid">
                <section className="card">
                  <div className="section-heading">
                    <div className="inline-title">
                      <h2>{t("Recent transactions")}</h2>
                      <span className="count">{t("48 today")}</span>
                    </div>
                    <button className="text-button" onClick={() => setTab("Reports")}>
                      {" "}
                      {t("View all")} <span>↗</span>
                    </button>
                  </div>
                  <div className="table-wrap">
                    <table>
                      <thead>
                        <tr>
                          <th>{t("RECEIPT")}</th>
                          <th>{t("TIME")}</th>
                          <th>{t("ITEMS")}</th>
                          <th>{t("AMOUNT")}</th>
                          <th>{t("PAYMENT")}</th>
                          <th />
                        </tr>
                      </thead>
                      <tbody>
                        {[
                          ...sales.map((s) => ({
                            id: s.id,
                            time: new Date(s.time).toLocaleTimeString("en-PK", {
                              hour: "2-digit",
                              minute: "2-digit",
                            }),
                            items: s.items.length,
                            amount: s.amount,
                          })),
                          { id: "SG-1042", time: "12:42 PM", items: 5, amount: 1850 },
                          { id: "SG-1041", time: "12:36 PM", items: 3, amount: 740 },
                          { id: "SG-1040", time: "12:28 PM", items: 8, amount: 3260 },
                          { id: "SG-1039", time: "12:15 PM", items: 2, amount: 450 },
                        ]
                          .slice(0, 4)
                          .map((s) => (
                            <tr key={s.id}>
                              <td className="receipt-id">#{s.id}</td>
                              <td>{s.time}</td>
                              <td>
                                {s.items} {t("items")}
                              </td>
                              <td className="amount">
                                {t("Rs.")} {money(s.amount)}
                              </td>
                              <td>
                                <span className="cash">{t("Cash")}</span>
                              </td>
                              <td>
                                <button
                                  className="dots"
                                  onClick={() => {
                                    const saved = sales.find((sale) => sale.id === s.id);
                                    if (!saved)
                                      return notify(
                                        "Sample receipt. Complete a sale to create a real receipt.",
                                      );
                                    setReceipt(saved);
                                    setModal("Receipt");
                                  }}
                                >
                                  <MoreVertical size={15} />
                                </button>
                              </td>
                            </tr>
                          ))}
                      </tbody>
                    </table>
                  </div>
                </section>
                <section className="card stock-card">
                  <div className="section-heading">
                    <div className="inline-title">
                      <h2>{t("Running low")}</h2>
                      <span className="count amber">
                        {products.filter((p) => p.stock < 10).length}
                      </span>
                    </div>
                    <button className="text-button" onClick={() => setTab("Inventory")}>
                      {" "}
                      {t("View inventory ↗")}{" "}
                    </button>
                  </div>
                  {products
                    .filter((p) => p.stock < 10)
                    .slice(0, 3)
                    .map((p) => (
                      <div className="stock-row" key={p.id}>
                        <div className="product-art" style={{ background: p.color }}>
                          <span>{p.abbr}</span>
                        </div>
                        <div>
                          <b>{p.name}</b>
                          <small>{p.detail}</small>
                        </div>
                        <span className="stock-badge">
                          {p.stock} {t("left")}
                        </span>
                      </div>
                    ))}
                  <div className="stock-foot">
                    <span className="amber-dot" /> {t("A quick restock keeps business going.")}{" "}
                  </div>
                </section>
              </div>
              <div className="dashboard-footer">
                <span>
                  <i /> {t("Sample overview · New sales saved on this device")}{" "}
                </span>
                <span>{t("Made for your business. Built for your peace of mind.")}</span>
              </div>
            </>
          )}
          {(tab === "Inventory" || tab === "Sales") && (
            <>
              <div className="toolbar">
                <input
                  placeholder={t("Search products or scan a barcode…")}
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    const p = products.find((p) => p.barcode === e.target.value);
                    if (p && tab === "Sales") {
                      add(p);
                      setSearch("");
                      notify(`${p.name} added`);
                    }
                  }}
                />
                <button className="btn" onClick={() => setModal("Scan barcode")}>
                  <ScanBarcode size={15} /> {t("Scan barcode")}{" "}
                </button>
                <button className="btn primary" onClick={() => setModal("Add product")}>
                  {" "}
                  {t("＋ Add product")}{" "}
                </button>
              </div>
              <div className={tab === "Sales" ? "sales-layout" : ""}>
                <div className="card">
                  <table>
                    <thead>
                      <tr>
                        <th>{t("PRODUCT")}</th>
                        <th>{t("CATEGORY")}</th>
                        <th>{t("PRICE")}</th>
                        <th>{t("STOCK")}</th>
                        <th />
                      </tr>
                    </thead>
                    <tbody>
                      {products
                        .filter((p) =>
                          (p.name + p.barcode).toLowerCase().includes(search.toLowerCase()),
                        )
                        .map((p) => (
                          <tr key={p.id}>
                            <td>
                              <div className="product-cell">
                                <div className="product-art" style={{ background: p.color }}>
                                  <span>{p.abbr}</span>
                                </div>
                                <div>
                                  <b>{p.name}</b>
                                  <small>
                                    {p.detail} · {p.barcode}
                                  </small>
                                </div>
                              </div>
                            </td>
                            <td>{t(p.category)}</td>
                            <td>
                              {t("Rs.")} {money(p.price)}
                            </td>
                            <td>
                              <span className={p.stock < 10 ? "stock-badge" : "cash"}>
                                {p.stock} {t("units")}{" "}
                              </span>
                            </td>
                            <td>
                              <button
                                className="btn"
                                onClick={() =>
                                  tab === "Sales"
                                    ? add(p)
                                    : (setReceipt(p), setModal("Update stock"))
                                }
                              >
                                {t(tab === "Sales" ? "＋ Add" : "Restock")}
                              </button>
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
                {tab === "Sales" && (
                  <section className="card bill">
                    <h2>
                      {" "}
                      {t("Current sale")}{" "}
                      <span className="count">
                        {Object.values(cart).reduce((s, q) => s + q, 0)} {t("items")}{" "}
                      </span>
                    </h2>
                    {!total && (
                      <p className="empty">
                        {" "}
                        {t("Scan a barcode or add products")} <br />{" "}
                        {t("to start a new sale.")}{" "}
                      </p>
                    )}
                    {Object.entries(cart).map(([id, q]) => (
                      <div className="bill-item" key={id}>
                        <span>{products.find((p) => p.id === +id)?.name}</span>
                        <div>
                          <button
                            onClick={() => {
                              const c = { ...cart };
                              if (q === 1) delete c[+id];
                              else c[+id]--;
                              setCart(c);
                            }}
                          >
                            −
                          </button>{" "}
                          {q}{" "}
                          <button onClick={() => add(products.find((p) => p.id === +id)!)}>
                            ＋
                          </button>
                        </div>
                      </div>
                    ))}
                    <label>
                      {t("Discount")} (PKR)
                      <input
                        type="number"
                        min="0"
                        max={total}
                        value={discount}
                        onChange={(e) => setDiscount(e.target.value)}
                      />
                    </label>
                    <label>
                      {t("Cash received")} (PKR)
                      <input
                        type="number"
                        min="0"
                        placeholder={String(Math.max(0, total - (+discount || 0)))}
                        value={cash}
                        onChange={(e) => setCash(e.target.value)}
                      />
                    </label>
                    <div className="bill-total">
                      <span>{t("Total")}</span>
                      <b>
                        {t("Rs.")} {money(Math.max(0, total - (+discount || 0)))}
                      </b>
                    </div>
                    <button disabled={!total} className="btn primary wide" onClick={checkout}>
                      {" "}
                      {t("Complete cash sale →")}{" "}
                    </button>
                  </section>
                )}
              </div>
            </>
          )}
          {tab === "Expenses" && (
            <section className="card padded">
              <div className="section-heading">
                <h2>{t("Expense ledger")}</h2>
                <button className="btn primary" onClick={() => setModal("Add expense")}>
                  {" "}
                  {t("＋ Add expense")}{" "}
                </button>
              </div>
              {!expenses.length ? (
                <p className="empty">
                  {" "}
                  {t("No expenses recorded yet. Add your first expense to start tracking.")}{" "}
                </p>
              ) : (
                <table>
                  <thead>
                    <tr>
                      <th>{t("DESCRIPTION")}</th>
                      <th>{t("CATEGORY")}</th>
                      <th>{t("DATE")}</th>
                      <th>{t("AMOUNT")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {expenses.map((e) => (
                      <tr key={e.id}>
                        <td>{e.name}</td>
                        <td>{e.category}</td>
                        <td>{new Date(e.date).toLocaleDateString()}</td>
                        <td>
                          {t("Rs.")} {money(e.amount)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </section>
          )}
          {tab === "CCTV" && (
            <div className="cctv-layout">
              <section className="card padded">
                <div className="section-heading">
                  <h2>{t("Counter camera")}</h2>
                  <span className="cash">
                    {t(recorder ? "Recording" : stream ? "Live" : "Not connected")}
                  </span>
                </div>
                <div className="camera-view">
                  {stream ? (
                    <video
                      autoPlay
                      muted
                      playsInline
                      ref={(v) => {
                        if (v) v.srcObject = stream;
                      }}
                    />
                  ) : (
                    <div>
                      <span>
                        <Video size={40} />
                      </span>
                      <h2>{t("Your counter, in view.")}</h2>
                      <p>{t("Connect your device camera to get started.")}</p>
                      <button className="btn primary" onClick={camera}>
                        {" "}
                        {t("Connect camera")}{" "}
                      </button>
                    </div>
                  )}
                </div>
                {stream && (
                  <button
                    className="btn primary"
                    onClick={() => {
                      if (recorder) {
                        recorder.stop();
                        setRecorder(null);
                        return;
                      }
                      if (!folder) return notify("Choose a storage destination first.");
                      if (typeof MediaRecorder === "undefined")
                        return notify(
                          "Video recording is unavailable on this device. iOS 14.3 or newer is required for browser recording.",
                        );
                      const r = new MediaRecorder(stream);
                      const parts: BlobPart[] = [];
                      r.ondataavailable = (e) => parts.push(e.data);
                      r.onstop = async () => {
                        const blob = new Blob(parts, { type: r.mimeType });
                        const file = await folder.getFileHandle(`shopgrid-${Date.now()}.webm`, {
                          create: true,
                        });
                        const w = await file.createWritable();
                        await w.write(blob);
                        await w.close();
                        notify("Recording saved to your selected folder");
                      };
                      r.start();
                      setRecorder(r);
                    }}
                  >
                    {t(recorder ? "Stop & save recording" : "Start recording")}
                  </button>
                )}
              </section>
              <section className="card padded">
                <h2>{t("Recording storage")}</h2>
                <p className="muted">
                  {" "}
                  {t(
                    "Recordings stay with you. Choose a local folder, external drive, or a mounted network folder.",
                  )}{" "}
                </p>
                <div className="storage-box">
                  <HardDrive size={30} />
                  <b>{folder?.name || "No storage selected"}</b>
                  <small>{t("Choose a destination before recording")}</small>
                </div>
                <button
                  className="btn wide"
                  onClick={async () => {
                    try {
                      if (!(window as any).showDirectoryPicker)
                        return notify("Folder access requires a supported Chromium browser.");
                      setFolder(await (window as any).showDirectoryPicker({ mode: "readwrite" }));
                    } catch {
                      notify("Folder selection cancelled");
                    }
                  }}
                >
                  {" "}
                  {t("Choose storage folder")}{" "}
                </button>
                <p className="muted">
                  {" "}
                  {t(
                    "Your browser will ask for camera and folder permissions. IP/RTSP cameras require a compatible browser stream or bridge.",
                  )}{" "}
                </p>
              </section>
            </div>
          )}
          {tab === "Global chat" && (
            <section className="card chat">
              <div className="section-heading">
                <div>
                  <h2>{t("KPK Shopkeepers")}</h2>
                  <p>{t("A community for local businesses · Public channel")}</p>
                </div>
                <span className="cash">{t("Community")}</span>
              </div>
              {!session ? (
                <div className="empty">
                  <h2>{t("Better business, together.")}</h2>
                  <p>
                    {" "}
                    {t(
                      "Sign in to exchange text, images, videos, and voice notes with registered shopkeepers.",
                    )}{" "}
                  </p>
                  <button className="btn primary" onClick={() => setModal("Account")}>
                    {" "}
                    {t("Sign in or register")}{" "}
                  </button>
                </div>
              ) : (
                <>
                  <div className="messages">
                    {!messages.length && (
                      <p className="empty">{t("Start a conversation with your community.")}</p>
                    )}
                    {messages.map((m) => (
                      <div className="message" key={m.id}>
                        <b>{m.name}</b>
                        <small>{new Date(m.time).toLocaleTimeString()}</small>
                        {m.kind === "text" ? (
                          <p>{m.content}</p>
                        ) : m.kind === "image" ? (
                          <img src={m.content} />
                        ) : m.kind === "video" ? (
                          <video controls src={m.content} />
                        ) : (
                          <audio controls src={m.content} />
                        )}
                      </div>
                    ))}
                  </div>
                  <div className="composer">
                    <label className="btn">
                      ＋
                      <input
                        hidden
                        type="file"
                        accept="image/*,video/*,audio/*"
                        onChange={(e) => e.target.files?.[0] && media(e.target.files[0])}
                      />
                    </label>
                    <input
                      placeholder={t("Share something with the community…")}
                      value={text}
                      onChange={(e) => setText(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && send()}
                    />
                    <button
                      className="btn"
                      onClick={async () => {
                        try {
                          if (typeof MediaRecorder === "undefined")
                            return notify(
                              "Voice recording is unavailable on this device. You can still send text and attach media files.",
                            );
                          const s = await navigator.mediaDevices.getUserMedia({ audio: true });
                          const r = new MediaRecorder(s);
                          const parts: BlobPart[] = [];
                          r.ondataavailable = (e) => parts.push(e.data);
                          r.onstop = () => {
                            media(new File(parts, "voice.webm", { type: "audio/webm" }));
                            s.getTracks().forEach((t) => t.stop());
                            setRecorder(null);
                          };
                          r.start();
                          setRecorder(r);
                          notify("Recording voice note. Tap Stop to send.");
                        } catch {
                          notify("Microphone permission required");
                        }
                      }}
                      disabled={!!recorder}
                    >
                      {" "}
                      {t("Mic")}{" "}
                    </button>
                    {recorder && (
                      <button className="btn" onClick={() => recorder.stop()}>
                        {" "}
                        {t("Stop")}{" "}
                      </button>
                    )}
                    <button className="btn primary" onClick={() => send()}>
                      {" "}
                      {t("Send →")}{" "}
                    </button>
                  </div>
                </>
              )}
            </section>
          )}
          {tab === "Receipts" && (
            <Receipts
              sales={sales}
              profile={profile}
              t={t}
              open={(sale) => {
                setReceipt(sale);
                setModal("Receipt");
              }}
            />
          )}
          {tab === "Reports" && (
            <section className="card padded">
              <div className="section-heading">
                <h2>{t("Your recorded sales")}</h2>
                <button
                  className="btn"
                  onClick={() =>
                    download(
                      "Receipt,Date,Amount\n" +
                        sales.map((s) => `${s.id},${s.time},${s.amount}`).join("\n"),
                      "shopgrid-sales.csv",
                    )
                  }
                >
                  {" "}
                  {t("↓ Export CSV")}{" "}
                </button>
              </div>
              <div className="report-total">
                {" "}
                {t("Rs.")} {money(sales.reduce((s, x) => s + x.amount, 0))}
                <p>
                  {sales.length} {t("completed sales on this device")}
                </p>
              </div>
              {sales.map((s) => (
                <div className="bill-item" key={s.id}>
                  <b>{s.id}</b>
                  <span>{new Date(s.time).toLocaleString()}</span>
                  <b>
                    {t("Rs.")} {money(s.amount)}
                  </b>
                </div>
              ))}
              <p className="muted">
                {" "}
                {t(
                  "Dashboard sample history is for illustration. Only completed sales appear in this report.",
                )}{" "}
              </p>
            </section>
          )}
          {
            <div
              className="settings-grid"
              style={{ display: tab === "Settings" ? undefined : "none" }}
            >
              <PinLock
                owner={session?.user?.id || "guest"}
                t={t}
                lockRequest={lockRequest}
                onSetupPin={() => {
                  setTab("Settings");
                  notify("Set a PIN in App lock before locking the app.");
                }}
              />

              <section className="card preference-card">
                <div className="preference-heading">
                  <span className="preference-icon">
                    <Settings size={22} />
                  </span>
                  <div>
                    <div className="eyebrow">{t("Appearance & language")}</div>
                    <h2>{t("Make yourself at home")}</h2>
                    <p>{t("A workspace that feels right, from morning to closing time.")}</p>
                  </div>
                  <span className="autosave">
                    <Check size={13} /> {t("Saved automatically on this device")}
                  </span>
                </div>
                <div className="preference-options">
                  <div className="preference-control">
                    <h3>
                      <Sun size={17} /> {t("Appearance")}
                    </h3>
                    <p>{t("Choose a look that’s easy on your eyes.")}</p>
                    <div className="theme-options" role="group" aria-label={t("Appearance")}>
                      {(["light", "dark"] as const).map((theme) => (
                        <button
                          type="button"
                          key={theme}
                          className={
                            "theme-choice " + (preferences.theme === theme ? "selected" : "")
                          }
                          aria-pressed={preferences.theme === theme}
                          onClick={() => setPreferences({ ...preferences, theme })}
                        >
                          <div className={"theme-preview preview-" + theme}>
                            <span />
                            <div>
                              <i />
                              <i />
                              <i />
                            </div>
                          </div>
                          <span>
                            {theme === "light" ? <Sun size={15} /> : <Moon size={15} />}{" "}
                            {t(theme === "light" ? "Light" : "Dark")}
                            <span className="choice-check">
                              {preferences.theme === theme && <Check size={11} />}
                            </span>
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="preference-control">
                    <h3>
                      <Globe size={17} /> {t("Language")}
                    </h3>
                    <p>{t("Work in the language you’re comfortable with.")}</p>
                    <div className="language-options" role="group" aria-label={t("Language")}>
                      <button
                        type="button"
                        className={preferences.language === "en" ? "selected" : ""}
                        aria-pressed={preferences.language === "en"}
                        onClick={() => setPreferences({ ...preferences, language: "en" })}
                      >
                        <span className="language-letter">{t("Aa")}</span>
                        <span>
                          <b lang="en">English</b>
                          <small>انگریزی</small>
                        </span>
                        <span className="choice-check">
                          {preferences.language === "en" && <Check size={11} />}
                        </span>
                      </button>
                      <button
                        type="button"
                        className={preferences.language === "ur" ? "selected" : ""}
                        aria-pressed={preferences.language === "ur"}
                        onClick={() => setPreferences({ ...preferences, language: "ur" })}
                      >
                        <span className="language-letter" lang="ur">
                          ا ب
                        </span>
                        <span>
                          <b lang="ur">اردو</b>
                          <small lang="en">Urdu</small>
                        </span>
                        <span className="choice-check">
                          {preferences.language === "ur" && <Check size={11} />}
                        </span>
                      </button>
                    </div>
                    <p className="language-hint">
                      {t("English or Urdu, with a layout that adapts to you.")}
                    </p>
                  </div>
                </div>
              </section>
              <section className="card padded">
                <h2>{t("Store profile")}</h2>
                <label>
                  {" "}
                  {t("Store name")}{" "}
                  <input
                    value={profile.name}
                    onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                  />
                </label>
                <label>
                  {" "}
                  {t("Location")}{" "}
                  <input
                    value={profile.location}
                    onChange={(e) => setProfile({ ...profile, location: e.target.value })}
                  />
                </label>
                <label>
                  {t("Store phone (optional)")}
                  <input
                    type="tel"
                    value={profile.phone || ""}
                    onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
                  />
                </label>
                <label>
                  {" "}
                  {t("Currency")} <input value={t("PKR — Pakistani Rupee")} readOnly />
                </label>
                <button
                  className="btn primary"
                  onClick={() => {
                    localStorage.setItem("shopgrid-profile", JSON.stringify(profile));
                    notify("Store details saved on this device");
                  }}
                >
                  {" "}
                  {t("Save details")}{" "}
                </button>
              </section>
              <section className="card padded">
                <h2>{t("Cloud & data")}</h2>
                <p className="muted">
                  {" "}
                  {t(
                    "Sales and inventory work locally. Sign in to save your store records to your connected Supabase project.",
                  )}{" "}
                </p>
                <button className="btn primary" onClick={() => setModal("Account")}>
                  {t(session ? "Manage account" : "Connect your account")}
                </button>
                <hr />
                <h2>{t("Your data belongs to you")}</h2>
                <p className="muted">{t("Keep a backup somewhere safe.")}</p>
                <p className="muted">
                  {t(
                    "Includes all products, sales, receipts, expenses, store details, and appearance settings. Camera recordings stay in their selected folders; shared chat and account credentials are not part of a store restore.",
                  )}
                </p>
                <button
                  className="btn"
                  onClick={() =>
                    download(
                      JSON.stringify(
                        {
                          format: "shopgrid-backup",
                          version: 2,
                          exportedAt: new Date().toISOString(),
                          data: { products, sales, expenses, profile, preferences },
                        },
                        null,
                        2,
                      ),
                      `shopgrid-backup-${new Date().toISOString().slice(0, 10)}.json`,
                      "application/json",
                    )
                  }
                >
                  {" "}
                  {t("↓ Download backup")}{" "}
                </button>
                <label className="btn">
                  {" "}
                  {t("Restore backup")}{" "}
                  <input
                    hidden
                    type="file"
                    accept="application/json"
                    onChange={async (e) => {
                      try {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        if (
                          !window.confirm(
                            t(
                              "Restore this backup? Current store records will be replaced. Export a backup first.",
                            ),
                          )
                        )
                          return;
                        const d = validateBackup(JSON.parse(await file.text()));
                        setProducts(d.products);
                        setSales(d.sales);
                        setExpenses(d.expenses);
                        if (d.profile) setProfile(d.profile);
                        if (d.preferences)
                          setPreferences({
                            theme: d.preferences.theme === "dark" ? "dark" : "light",
                            language: d.preferences.language === "ur" ? "ur" : "en",
                          });
                        notify("Backup restored");
                      } catch {
                        notify("Invalid backup file");
                      }
                    }}
                  />
                </label>
              </section>
            </div>
          }
        </main>
      </div>
      {toast && <div className="toast">{t(toast)}</div>}
      {modal && (
        <div
          className="modal-backdrop"
          onClick={() => {
            setModal("");
            stream?.getTracks().forEach((t) => t.stop());
            setStream(null);
          }}
        >
          <section className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="section-heading">
              <h2>{t(modal)}</h2>
              <button className="dots" onClick={() => setModal("")}>
                <X size={18} />
              </button>
            </div>
            {(modal === "Add product" || modal === "Add expense" || modal === "Update stock") && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const d = Object.fromEntries(new FormData(e.currentTarget));
                  if (modal === "Add product")
                    setProducts([
                      ...products,
                      {
                        id: Date.now(),
                        name: String(d.name),
                        detail: String(d.detail),
                        category: String(d.category),
                        price: +d.price,
                        stock: +d.stock,
                        barcode: String(d.barcode),
                        color: "#e5eadf",
                        abbr: String(d.name).slice(0, 7),
                      },
                    ]);
                  else if (modal === "Add expense")
                    setExpenses([
                      {
                        id: Date.now(),
                        name: d.name,
                        category: d.category,
                        amount: +d.amount,
                        date: new Date().toISOString(),
                      },
                      ...expenses,
                    ]);
                  else
                    setProducts(
                      products.map((p) =>
                        p.id === receipt.id ? { ...p, stock: p.stock + +d.stock } : p,
                      ),
                    );
                  setModal("");
                  notify("Saved successfully");
                }}
              >
                {(modal === "Add product"
                  ? ["name", "detail", "category", "price", "stock", "barcode"]
                  : modal === "Add expense"
                    ? ["name", "category", "amount"]
                    : ["stock"]
                ).map((f) => (
                  <label key={f}>
                    {t(f === "stock" && modal === "Update stock" ? "Units received" : f)}
                    <input
                      name={f}
                      required={f !== "barcode" && f !== "detail"}
                      type={["price", "stock", "amount"].includes(f) ? "number" : "text"}
                      min="0"
                      step={f === "stock" ? "1" : "any"}
                    />
                  </label>
                ))}
                <button className="btn primary wide">{t("Save")}</button>
              </form>
            )}
            {modal === "Account" &&
              (session ? (
                <>
                  <p>
                    {t("Signed in as")} {session.user.email}
                  </p>
                  <button
                    className="btn"
                    onClick={async () => {
                      await supabase.auth.signOut();
                      setSession(null);
                      localStorage.removeItem("shopgrid-session");
                      setSync(false);
                      setModal("");
                    }}
                  >
                    {" "}
                    {t("Sign out")}{" "}
                  </button>
                </>
              ) : (
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const d = Object.fromEntries(new FormData(e.currentTarget));
                    const action = (e.nativeEvent as SubmitEvent).submitter?.getAttribute("value");
                    try {
                      const result =
                        action === "register"
                          ? await supabase.auth.signUp({
                              email: String(d.email),
                              password: String(d.password),
                              options: { data: { name: d.name } },
                            })
                          : await supabase.auth.signInWithPassword({
                              email: String(d.email),
                              password: String(d.password),
                            });
                      if (result.error) throw result.error;
                      if (result.data.session) {
                        setSession(result.data.session);
                        setModal("");
                        notify("Welcome to ShopGrid");
                      } else notify("Check your email to confirm your account.");
                    } catch (e: any) {
                      notify(e.message);
                    }
                  }}
                >
                  <label>
                    {" "}
                    {t("Display name")} <input name="name" placeholder={t("Ahmed Khan")} />
                  </label>
                  <label>
                    {" "}
                    {t("Email")} <input name="email" type="email" required />
                  </label>
                  <label>
                    {" "}
                    {t("Password")} <input name="password" type="password" minLength={8} required />
                  </label>
                  <button className="btn primary" value="signin">
                    {" "}
                    {t("Sign in")}{" "}
                  </button>{" "}
                  <button className="btn" value="register">
                    {" "}
                    {t("Create account")}{" "}
                  </button>
                </form>
              ))}
            {modal === "Receipt" && receipt && (
              <div className="receipt-preview">
                <ReceiptPaper sale={receipt} profile={profile} t={t} />
                <div className="receipt-actions no-print">
                  <button className="btn primary" onClick={() => window.print()}>
                    {t("Print / Save PDF")}
                  </button>
                  <button className="btn" onClick={() => saveReceipt(receipt)}>
                    {t("Download receipt")}
                  </button>
                </div>
              </div>
            )}
            {modal === "Scan barcode" && (
              <>
                <p className="muted">
                  {" "}
                  {t(
                    "Use a USB scanner or enter a barcode. Try 896400000001 for Dalda Cooking Oil.",
                  )}{" "}
                </p>
                <input
                  autoFocus
                  placeholder={t("Scan or enter barcode")}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      const p = products.find((p) => p.barcode === e.currentTarget.value);
                      if (p) {
                        add(p);
                        setTab("Sales");
                        setModal("");
                        notify(`${p.name} added to sale`);
                      } else notify("Barcode not found. Add this product to inventory.");
                    }
                  }}
                />
                <p className="muted">
                  {t("Camera scanning requires browser BarcodeDetector support.")}
                </p>
                <button
                  className="btn"
                  onClick={async () => {
                    if (!(window as any).BarcodeDetector)
                      return notify(
                        "Camera barcode detection is not supported in this browser. Use barcode entry or a USB scanner.",
                      );
                    await camera();
                  }}
                >
                  {" "}
                  {t("Use camera")}{" "}
                </button>
                {stream && (
                  <video
                    autoPlay
                    muted
                    playsInline
                    ref={(v) => {
                      if (!v) return;
                      v.srcObject = stream;
                      const detector = new (window as any).BarcodeDetector();
                      v.onloadeddata = () => {
                        const timer = setInterval(async () => {
                          if (!v.isConnected) {
                            clearInterval(timer);
                            return;
                          }
                          try {
                            const codes = await detector.detect(v);
                            if (codes.length) {
                              clearInterval(timer);
                              const p = products.find((p) => p.barcode === codes[0].rawValue);
                              if (p) {
                                add(p);
                                setTab("Sales");
                                setModal("");
                              } else notify("Product not found");
                              stream.getTracks().forEach((t) => t.stop());
                              setStream(null);
                            }
                          } catch {}
                        }, 600);
                      };
                    }}
                  />
                )}
              </>
            )}
            {modal === "Notifications" && (
              <>
                <p>
                  {products.filter((p) => p.stock < 10).length} {t("products are running low.")}
                </p>
                <button
                  className="btn primary"
                  onClick={() => {
                    setTab("Inventory");
                    setModal("");
                  }}
                >
                  {" "}
                  {t("Review inventory")}{" "}
                </button>
              </>
            )}
            {modal === "Date range" && (
              <>
                <p className="muted">
                  {" "}
                  {t(
                    "The overview shows sample data for May 12–18, 2025. Your live sales are available in Reports.",
                  )}{" "}
                </p>
                <button
                  className="btn primary"
                  onClick={() => {
                    setTab("Reports");
                    setModal("");
                  }}
                >
                  {" "}
                  {t("View live reports")}{" "}
                </button>
              </>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
export default App;
