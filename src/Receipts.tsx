import { Download, Printer, ReceiptText, Search } from "lucide-react";
import { useState } from "react";

type Props = { sales: any[]; profile: any; t: (s: string) => string; open: (sale: any) => void };
const rs = (n: number) =>
  new Intl.NumberFormat("en-PK", { minimumFractionDigits: 2 }).format(n || 0);

export function ReceiptPaper({ sale, profile, t }: { sale: any; profile: any; t: Props["t"] }) {
  const store = sale.store || profile;
  const items = Array.isArray(sale.items) ? sale.items : [];
  return (
    <article className="receipt-paper" id="print-receipt" dir="ltr">
      <div className="receipt-logo">
        <ReceiptText size={28} strokeWidth={1.3} />
      </div>
      <h2>{store.name}</h2>
      <p>{store.location}</p>
      {store.phone && <p>{store.phone}</p>}
      <div className="receipt-rule" />
      <p className="receipt-caption">{t("SALES RECEIPT")}</p>
      <dl>
        <div>
          <dt>{t("Receipt")}</dt>
          <dd>{sale.id}</dd>
        </div>
        <div>
          <dt>{t("Date")}</dt>
          <dd>{new Date(sale.time).toLocaleDateString("en-PK")}</dd>
        </div>
        <div>
          <dt>{t("Time")}</dt>
          <dd>{new Date(sale.time).toLocaleTimeString("en-PK")}</dd>
        </div>
        <div>
          <dt>{t("Cashier")}</dt>
          <dd>{sale.cashier || t("Store owner")}</dd>
        </div>
      </dl>
      <div className="receipt-rule" />
      <table>
        <thead>
          <tr>
            <th>{t("Item / Qty × Price")}</th>
            <th>{t("Amount")}</th>
          </tr>
        </thead>
        <tbody>
          {items.map((item: any, i: number) => (
            <tr key={i}>
              <td>
                {item.name}
                <small>
                  {item.qty} × {rs(item.price)}
                </small>
              </td>
              <td>{rs(item.qty * item.price)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {!items.length && <p>{t("Item details are unavailable for this older record.")}</p>}
      <div className="receipt-rule" />
      <dl>
        <div>
          <dt>{t("Subtotal")}</dt>
          <dd>{rs(sale.subtotal ?? sale.amount)}</dd>
        </div>
        <div>
          <dt>{t("Discount")}</dt>
          <dd>−{rs(sale.discount || 0)}</dd>
        </div>
        <div>
          <dt>{t("Tax")}</dt>
          <dd>{rs(sale.tax || 0)}</dd>
        </div>
        <div className="receipt-grand">
          <dt>{t("Total")} PKR</dt>
          <dd>{rs(sale.amount)}</dd>
        </div>
      </dl>
      <div className="receipt-rule" />
      <dl>
        <div>
          <dt>{t("Payment")}</dt>
          <dd>{t(sale.method || "Cash")}</dd>
        </div>
        <div>
          <dt>{t("Cash received")}</dt>
          <dd>{rs(sale.tendered ?? sale.amount)}</dd>
        </div>
        <div>
          <dt>{t("Change")}</dt>
          <dd>{rs(sale.change || 0)}</dd>
        </div>
      </dl>
      <div className="receipt-rule" />
      <p>{t("Thank you for shopping with us!")}</p>
      <p>{t("Please keep this receipt for your records.")}</p>
      <div className="receipt-bars" aria-hidden="true" />
      <p className="receipt-reference">{sale.id}</p>
      <p className="receipt-powered">ShopGrid · {t("Your shop. Your data.")}</p>
    </article>
  );
}

export function saveReceipt(sale: any) {
  const store = sale.store || {};
  const text = [
    store.name,
    store.location,
    store.phone,
    "=".repeat(42),
    "SALES RECEIPT",
    sale.id,
    new Date(sale.time).toLocaleString("en-PK"),
    `Cashier: ${sale.cashier || "Store owner"}`,
    "-".repeat(42),
    ...(sale.items || []).map(
      (p: any) => `${p.name}\n  ${p.qty} x Rs. ${rs(p.price)} = Rs. ${rs(p.qty * p.price)}`,
    ),
    "-".repeat(42),
    `Subtotal: Rs. ${rs(sale.subtotal ?? sale.amount)}`,
    `Discount: Rs. ${rs(sale.discount)}`,
    `Tax: Rs. ${rs(sale.tax)}`,
    `TOTAL: PKR ${rs(sale.amount)}`,
    `Payment: ${sale.method || "Cash"}`,
    `Received: Rs. ${rs(sale.tendered ?? sale.amount)}`,
    `Change: Rs. ${rs(sale.change)}`,
    "=".repeat(42),
    "Thank you for shopping with us!",
    "ShopGrid",
  ]
    .filter(Boolean)
    .join("\n");
  const url = URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `${sale.id}.txt`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function Receipts({ sales, profile, t, open }: Props) {
  const [query, setQuery] = useState("");
  const filtered = sales.filter((s) =>
    (
      s.id +
      " " +
      new Date(s.time).toLocaleDateString("en-PK") +
      " " +
      s.items?.map((p: any) => p.name).join(" ")
    )
      .toLowerCase()
      .includes(query.toLowerCase()),
  );
  return (
    <>
      <div className="receipt-banner">
        <span className="preference-icon">
          <ReceiptText size={23} />
        </span>
        <div>
          <h2>{t("Every sale, safely recorded.")}</h2>
          <p>
            {t(
              "Receipts are saved automatically with your sales. Print or download a copy anytime.",
            )}
          </p>
        </div>
        <span className="count">
          {sales.length} {t("Receipts")}
        </span>
      </div>
      <div className="toolbar">
        <input
          aria-label={t("Search receipts")}
          placeholder={t("Search receipt number, date, or product…")}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </div>
      <section className="card">
        <div className="section-heading">
          <h2>{t("Receipt archive")}</h2>
          <span className="count">PKR</span>
        </div>
        {!filtered.length ? (
          <div className="empty">
            <ReceiptText size={35} />
            <h2>{t("Your receipts will appear here.")}</h2>
            <p>{t("Complete a sale to create your first receipt.")}</p>
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  {["Receipt", "Date", "Items", "Total", "Payment", "Actions"].map((h) => (
                    <th key={h}>{t(h)}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map((s) => (
                  <tr key={s.id}>
                    <td className="receipt-id">{s.id}</td>
                    <td>{new Date(s.time).toLocaleString("en-PK")}</td>
                    <td>{s.items?.length || 0}</td>
                    <td className="amount">Rs. {rs(s.amount)}</td>
                    <td>
                      <span className="cash">{t(s.method || "Cash")}</span>
                    </td>
                    <td>
                      <div className="receipt-actions">
                        <button className="btn" onClick={() => open(s)}>
                          <Printer size={13} />
                          {t("View / print")}
                        </button>
                        <button
                          className="btn"
                          aria-label={t("Download receipt")}
                          onClick={() => saveReceipt(s)}
                        >
                          <Download size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
      <p className="muted">
        {t(
          "Only compact transaction records are synced. Receipt files are generated on demand, keeping storage light.",
        )}
      </p>
    </>
  );
}
