import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api, pkr, STATUS } from '../api';

export default function Track() {
  const [sp] = useSearchParams(); const [n, setN] = useState(sp.get('order') || ''); const [ph, setPh] = useState(''); const [o, setO] = useState<any>(null); const [err, setErr] = useState('');
  const go = async (e: any) => { e.preventDefault(); setErr(''); setO(null); try { setO(await api(`/orders/track?orderNumber=${encodeURIComponent(n)}&phone=${encodeURIComponent(ph)}`)); } catch (x: any) { setErr(x.message); } };
  return <div className="wrap sec narrow"><p className="kicker">Order status</p><h1>Track your order</h1>
    <form onSubmit={go} className="form panel"><label>Order number<input value={n} onChange={e => setN(e.target.value)} required /></label><label>Phone number used on the order<input value={ph} onChange={e => setPh(e.target.value)} inputMode="tel" required /></label><button className="btn">Check status</button></form>
    {err && <p className="error">{err}</p>}
    {o && <div className="panel"><p>Order <b>{o.orderNumber}</b></p><p className="status">{STATUS[o.status]}</p><p>{o.items.map((i: any) => `${i.qty} × ${i.name}`).join(', ')}</p><p>Total {pkr(o.total)}</p></div>}</div>;
}
