import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { api } from './api';

export type CartItem = { key: string; kind: 'product' | 'deal'; id: string; name: string; variant?: string; extras: string[]; unitPrice: number; qty: number; image?: string };
const Ctx = createContext<any>(null);
export const useStore = () => useContext(Ctx);

export function Store({ children }: { children: ReactNode }) {
  const [cart, setCart] = useState<CartItem[]>(() => { try { return JSON.parse(localStorage.getItem('mh_cart') || '[]'); } catch { return []; } });
  const [settings, setSettings] = useState<any>({ name: "MH Food's", phone: '03058894159', whatsapp: '923058894159', address: 'Chowk Pakpattan, Pakpattan Road, Sahiwal', hours: '10:00 AM to 1:30 AM', deliveryCharge: 0, freeDeliveryOver: 0, social: {} });
  const [toast, setToast] = useState('');
  useEffect(() => { localStorage.setItem('mh_cart', JSON.stringify(cart)); }, [cart]);
  useEffect(() => { api('/settings').then(s => s && setSettings(s)).catch(() => {}); }, []);
  const notify = (m: string) => { setToast(m); setTimeout(() => setToast(''), 2200); };
  const add = (i: Omit<CartItem, 'key'>) => {
    const key = [i.kind, i.id, i.variant, i.extras.join('+')].join('|');
    setCart(c => c.some(x => x.key === key) ? c.map(x => x.key === key ? { ...x, qty: x.qty + i.qty } : x) : [...c, { ...i, key }]);
    notify(`${i.name} added to cart`);
  };
  const setQty = (key: string, qty: number) => setCart(c => qty < 1 ? c.filter(x => x.key !== key) : c.map(x => x.key === key ? { ...x, qty } : x));
  const clear = () => setCart([]);
  const subtotal = cart.reduce((t, i) => t + i.unitPrice * i.qty, 0);
  const count = cart.reduce((t, i) => t + i.qty, 0);
  const deliveryFor = (type: string) => type === 'delivery' && !(settings.freeDeliveryOver > 0 && subtotal >= settings.freeDeliveryOver) ? settings.deliveryCharge || 0 : 0;
  return <Ctx.Provider value={{ cart, add, setQty, clear, subtotal, count, settings, deliveryFor }}>{children}{toast && <div className="toast" role="status">{toast}</div>}</Ctx.Provider>;
}
