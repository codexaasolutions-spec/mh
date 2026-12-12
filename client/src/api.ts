const BASE = import.meta.env.VITE_API_URL || '';
export const img = (u?: string) => (u && (u.startsWith('/uploads') || u.startsWith('/api/media')) ? BASE + u : u || '');
export const tokenStore = { get: () => localStorage.getItem('mh_admin') || '', set: (t: string) => localStorage.setItem('mh_admin', t), clear: () => localStorage.removeItem('mh_admin') };
export async function api<T = any>(path: string, opts: { method?: string; body?: any; auth?: boolean; form?: FormData } = {}): Promise<T> {
  const headers: any = {};
  if (opts.body) headers['Content-Type'] = 'application/json';
  if (opts.auth) headers.Authorization = 'Bearer ' + tokenStore.get();
  const r = await fetch(BASE + '/api' + path, { method: opts.method || 'GET', headers, body: opts.form || (opts.body ? JSON.stringify(opts.body) : undefined) });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) { if (r.status === 401 && opts.auth) tokenStore.clear(); throw new Error(data.error || 'Request failed'); }
  return data;
}
export const pkr = (n: number) => 'Rs. ' + Math.round(n).toLocaleString('en-PK');
export const salePrice = (p: number, d = 0) => Math.round(p * (1 - (d || 0) / 100));
/** lowest price + whether a size choice exists; null when the owner hasn't set a price yet */
export function startPrice(p: any): { price: number | null; from: boolean } {
  if (p.variants?.length) { const v = p.variants.map((x: any) => x.price).filter((x: any) => x != null); return { price: v.length ? Math.min(...v) : null, from: p.variants.length > 1 }; }
  return { price: p.basePrice ?? null, from: false };
}
export const STATUS: Record<string, string> = { pending: 'Pending', confirmed: 'Confirmed', preparing: 'Preparing', ready: 'Ready', out_for_delivery: 'Out for Delivery', delivered: 'Delivered', cancelled: 'Cancelled' };

// ---------- WhatsApp ordering ----------
/** wa.me link with a pre-filled message. `num` is the shop's WhatsApp number from settings (e.g. 923058894159). */
export const waLink = (num: string, text: string) => `https://wa.me/${String(num || '').replace(/\D/g, '')}?text=${encodeURIComponent(text)}`;
const waHead = 'Assalam o Alaikum MH Food’s! I would like to order:';
const waTail = '\n\nName:\nDelivery address:\n(Please confirm my order.)';
export type WaLine = { qty: number; name: string; variant?: string; extras?: string[]; unitPrice?: number | null };
export function waOrderText(lines: WaLine[], note?: string) {
  const body = lines.map(l => `• ${l.qty} × ${l.name}${l.variant ? ` (${l.variant})` : ''}${l.extras?.length ? ` + ${l.extras.join(', ')}` : ''}${l.unitPrice != null ? ` — ${pkr(l.unitPrice * l.qty)}` : ''}`).join('\n');
  const total = lines.every(l => l.unitPrice != null) ? `\n\nTotal: ${pkr(lines.reduce((t, l) => t + (l.unitPrice || 0) * l.qty, 0))}` : '';
  return `${waHead}\n\n${body}${total}${note ? `\n\n${note}` : ''}${waTail}`;
}
/** Message for a product tapped from a card: lists the real sizes and prices so the customer can just reply with a choice. */
export function waProductText(p: any) {
  const d = p.discountPercent || 0;
  if (p.variants?.length > 1) {
    const sizes = p.variants.map((v: any) => `${v.label}${v.price != null ? ` ${pkr(salePrice(v.price, d))}` : ''}`).join(' / ');
    return waOrderText([{ qty: 1, name: p.name, unitPrice: null }], `Size: ____ (${sizes})`);
  }
  const price = p.variants?.length ? p.variants[0].price : p.basePrice;
  return waOrderText([{ qty: 1, name: p.name, variant: p.variants?.[0]?.label, unitPrice: price != null ? salePrice(price, d) : null }]);
}
export const waDealText = (d: any) => waOrderText([{ qty: 1, name: d.name + (d.label ? ` (${d.label})` : ''), unitPrice: d.price }], `Includes: ${d.items.map((i: any) => `${i.qty} × ${i.name}`).join(', ')}`);
