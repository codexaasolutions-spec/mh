import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api, pkr, waLink, waOrderText } from '../api';
import { useStore } from '../store';
import { Photo, WaIcon } from './parts';

export default function Cart() {
  const { cart, setQty, subtotal, clear, deliveryFor, settings } = useStore();
  const [type, setType] = useState('delivery'); const [f, setF] = useState({ name: '', phone: '', address: '', notes: '' });
  const [busy, setBusy] = useState(false); const [err, setErr] = useState(''); const [done, setDone] = useState<any>(null);
  const delivery = deliveryFor(type); const total = subtotal + delivery;
  const submit = async (e: any) => {
    e.preventDefault(); setBusy(true); setErr('');
    try {
      const o = await api('/orders', { method: 'POST', body: { customer: { name: f.name, phone: f.phone, address: f.address }, notes: f.notes, type, payment: type === 'delivery' ? 'cod' : 'cop',
        items: cart.map((i: any) => ({ kind: i.kind, id: i.id, variant: i.variant, extras: i.extras, qty: i.qty })) } });
      setDone(o); clear();
    } catch (x: any) { setErr(x.message); } finally { setBusy(false); }
  };
  if (done) return <div className="wrap sec narrow"><div className="panel receipt"><p className="kicker">Thank you</p><h1>Order placed</h1>
    <p className="muted">Your order number</p><p className="status">{done.orderNumber}</p>
    <p>{done.customer.name} · {done.customer.phone}</p><p>{done.type === 'delivery' ? `Delivery to ${done.customer.address}` : 'Pickup at the restaurant'} · {done.payment === 'cod' ? 'Cash on Delivery' : 'Cash on Pickup'}</p>
    <ul className="sumlist">{done.items.map((i: any, k: number) => <li key={k}><span>{i.qty} × {i.name}{i.variant ? ` (${i.variant})` : ''}</span><b>{pkr(i.unitPrice * i.qty)}</b></li>)}</ul>
    <dl className="totals"><dt>Subtotal</dt><dd>{pkr(done.subtotal)}</dd><dt>Delivery</dt><dd>{pkr(done.deliveryCharge)}</dd><dt className="grand">Total</dt><dd className="grand">{pkr(done.total)}</dd></dl>
    <Link className="btn" to={`/track?order=${done.orderNumber}`}>Track this order</Link><p className="muted small">Keep your order number and phone number to check status.</p></div></div>;
  if (!cart.length) return <div className="wrap sec narrow center"><div className="panel empty-cart"><img src="/logo.png" alt="" width="88" height="88" /><h1>Your cart is empty</h1><p className="muted">Pick something delicious from the menu.</p>
    <p className="cta center"><Link className="btn" to="/menu">Browse menu</Link> <Link className="btn ghost dark" to="/deals">View deals</Link></p></div></div>;
  return <div className="wrap sec"><h1 className="pagetitle">Cart &amp; checkout</h1><div className="checkout">
    <div className="panel lines"><h2 className="panel-title">Your order <span className="muted">({cart.reduce((t: number, i: any) => t + i.qty, 0)})</span></h2>
      {cart.map((i: any) => <div className="line" key={i.key}>
        <div className="thumb"><Photo src={i.image} alt={i.name} label="" /></div>
        <div className="grow"><b>{i.name}</b>{(i.variant || i.extras.length > 0) && <small className="muted">{[i.variant, i.extras.length ? '+' + i.extras.join(', ') : ''].filter(Boolean).join(' · ')}</small>}<span className="muted small">{pkr(i.unitPrice)} each</span>
          <button className="link" onClick={() => setQty(i.key, 0)}>Remove</button></div>
        <div className="lineend"><b className="lt">{pkr(i.unitPrice * i.qty)}</b>
          <div className="qty sm"><button onClick={() => setQty(i.key, i.qty - 1)} aria-label={`Less ${i.name}`}>−</button><span>{i.qty}</span><button onClick={() => setQty(i.key, i.qty + 1)} aria-label={`More ${i.name}`}>+</button></div></div>
      </div>)}
      <Link to="/menu" className="morelink">+ Add more items</Link></div>
    <form onSubmit={submit} className="form panel sticky-side"><h2 className="panel-title">Checkout</h2>
      <div className="seg"><label className={type === 'delivery' ? 'on' : ''}><input type="radio" checked={type === 'delivery'} onChange={() => setType('delivery')} />Delivery</label><label className={type === 'pickup' ? 'on' : ''}><input type="radio" checked={type === 'pickup'} onChange={() => setType('pickup')} />Pickup</label></div>
      <label>Name<input required minLength={2} value={f.name} onChange={e => setF({ ...f, name: e.target.value })} autoComplete="name" /></label>
      <label>Phone<input required inputMode="tel" pattern="[0-9+\-\s]{10,16}" value={f.phone} onChange={e => setF({ ...f, phone: e.target.value })} autoComplete="tel" /></label>
      {type === 'delivery' && <label>Delivery address<textarea required minLength={5} value={f.address} onChange={e => setF({ ...f, address: e.target.value })} /></label>}
      <label>Order instructions (optional)<textarea value={f.notes} onChange={e => setF({ ...f, notes: e.target.value })} /></label>
      <p className="muted small">Payment: {type === 'delivery' ? 'Cash on Delivery' : 'Cash on Pickup'}</p>
      <dl className="totals"><dt>Subtotal</dt><dd>{pkr(subtotal)}</dd><dt>Delivery</dt><dd>{pkr(delivery)}</dd><dt className="grand">Total</dt><dd className="grand">{pkr(total)}</dd></dl>
      {err && <p className="error" role="alert">{err}</p>}<button className="btn" disabled={busy}>{busy ? 'Placing order…' : `Place order · ${pkr(total)}`}</button>
      <p className="or"><span>or</span></p>
      <a className="btn wa-btn" target="_blank" rel="noreferrer" href={waLink(settings.whatsapp, waOrderText(cart.map((i: any) => ({ qty: i.qty, name: i.name, variant: i.variant, extras: i.extras, unitPrice: i.unitPrice })),
        [type === 'delivery' ? 'Delivery' : 'Pickup', f.name && `Name: ${f.name}`, f.phone && `Phone: ${f.phone}`, type === 'delivery' && f.address && `Address: ${f.address}`, f.notes && `Notes: ${f.notes}`].filter(Boolean).join('\n')))}>
        <WaIcon size={20} />Send order on WhatsApp</a>
    </form></div></div>;
}
