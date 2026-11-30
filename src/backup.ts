export function validateBackup(input: any) {
  const d = input?.format === "shopgrid-backup" ? input.data : input;
  if (!d || !Array.isArray(d.products) || !Array.isArray(d.sales) || !Array.isArray(d.expenses))
    throw Error("Invalid backup file");
  const finite = (n: any) => typeof n === "number" && Number.isFinite(n) && n >= 0;
  if (
    !d.products.every(
      (p: any) =>
        p &&
        typeof p.id === "number" &&
        typeof p.name === "string" &&
        finite(p.price) &&
        Number.isInteger(p.stock) &&
        p.stock >= 0,
    )
  )
    throw Error("Invalid product data");
  if (
    !d.sales.every(
      (s: any) =>
        s &&
        typeof s.id === "string" &&
        finite(s.amount) &&
        !isNaN(Date.parse(s.time)) &&
        Array.isArray(s.items) &&
        s.items.every(
          (p: any) =>
            p &&
            typeof p.name === "string" &&
            finite(p.price) &&
            Number.isInteger(p.qty) &&
            p.qty > 0,
        ),
    )
  )
    throw Error("Invalid receipt data");
  if (!d.expenses.every((e: any) => e && typeof e.name === "string" && finite(e.amount)))
    throw Error("Invalid expense data");
  if (
    d.profile &&
    (!(typeof d.profile.name === "string") || typeof d.profile.location !== "string")
  )
    throw Error("Invalid store profile");
  return d;
}
