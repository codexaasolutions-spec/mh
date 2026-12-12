import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, img, pkr, STATUS, tokenStore } from '../api';

const A = (p: string, method = 'GET', body?: any) => api(p, { method, body, auth: true });
const lines = (s: string, f: (a: string, b: string) => any) => s.split('\n').map(l => l.trim()).filter(Boolean).map(l => { const [a, b] = l.split(':'); return f(a.trim(), (b || '').trim()); });

/** Shrink big phone photos in the browser before upload (max 1600px, JPEG) to save database space. GIFs and small files are sent as-is. */
async function shrink(file: File): Promise<Blob> {
  if (file.type === 'image/gif' || file.size < 400 * 1024) return file;
  try {
    const bmp = await createImageBitmap(file); const k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height);
    const out: Blob | null = await new Promise(r => c.toBlob(r, file.type === 'image/png' ? 'image/png' : 'image/jpeg', 0.86));
    return out && out.size < file.size ? out : file;
  } catch { return file; }
}

function Images({ value, onChange }: { value: string[]; onChange: (v: string[]) => void }) {
  const [busy, setBusy] = useState(false); const [err, setErr] = useState(''); const [link, setLink] = useState('');
  const run = async (fn: () => Promise<{ url: string }>) => { setBusy(true); setErr(''); try { const r = await fn(); onChange([...value, r.url]); return true; } catch (x: any) { setErr(x.message); return false; } finally { setBusy(false); } };
  const up = async (e: any) => { const file: File = e.target.files?.[0]; if (!file) return; const blob = await shrink(file); const fd = new FormData(); fd.append('image', blob, file.name);
    await run(() => api('/admin/upload', { method: 'POST', form: fd, auth: true })); e.target.value = ''; };
  const fromLink = async () => { const url = link.trim(); if (!url) return; if (await run(() => api('/admin/upload-url', { method: 'POST', body: { url }, auth: true }))) setLink(''); };
  const move = (i: number, d: number) => { const v = [...value]; const j = i + d; if (j < 0 || j >= v.length) return; [v[i], v[j]] = [v[j], v[i]]; onChange(v); };
  return <div><div className="adminimgs">{value.map((u, i) => <figure key={u + i}><img src={img(u)} alt="" /><figcaption><button type="button" onClick={() => move(i, -1)}>←</button><button type="button" onClick={() => move(i, 1)}>→</button><button type="button" onClick={() => onChange(value.filter((_, k) => k !== i))}>Delete</button></figcaption></figure>)}</div>
    <div className="imgadd">
      <input type="file" accept="image/*" onChange={up} disabled={busy} aria-label="Upload a photo" />
      <span className="muted">or</span>
      <input type="url" placeholder="Paste image link (https://…)" value={link} onChange={e => setLink(e.target.value)} disabled={busy}
        onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); fromLink(); } }} aria-label="Image link" />
      <button type="button" className="btn sm" onClick={fromLink} disabled={busy || !link.trim()}>Add from link</button>
    </div>
    {busy && <p className="muted">Saving photo…</p>}{err && <p className="error">{err}</p>}<p className="muted">First image is the main photo. Photos are saved in your database, so they stay after every deploy.</p></div>;
}

export default function Admin() {
  const [authed, setAuthed] = useState(!!tokenStore.get()); const [tab, setTab] = useState('overview');
  if (!authed) return <Login onOk={() => setAuthed(true)} />;
  const tabs = ['overview', 'products', 'deals', 'categories', 'orders', 'settings'];
  return <div className="admin"><aside><img src="/logo.png" alt="" width="56" height="56" /><nav>{tabs.map(t => <button key={t} className={tab === t ? 'on' : ''} onClick={() => setTab(t)}>{t[0].toUpperCase() + t.slice(1)}</button>)}</nav>
    <Link to="/">View site</Link><button className="link" onClick={() => { tokenStore.clear(); setAuthed(false); }}>Sign out</button></aside>
    <section>{tab === 'overview' && <Overview />}{tab === 'products' && <Products />}{tab === 'deals' && <Deals />}{tab === 'categories' && <Categories />}{tab === 'orders' && <Orders />}{tab === 'settings' && <Settings />}</section></div>;
}

function Login({ onOk }: { onOk: () => void }) {
  const [email, setE] = useState(''); const [password, setP] = useState(''); const [err, setErr] = useState('');
  return <form className="form panel login" onSubmit={async e => { e.preventDefault(); try { const r = await api('/auth/login', { method: 'POST', body: { email, password } }); tokenStore.set(r.token); onOk(); } catch (x: any) { setErr(x.message); } }}>
    <img src="/logo.png" alt="MH Food's" width="80" height="80" /><h1>Admin sign in</h1>
    <label>Email<input type="email" value={email} onChange={e => setE(e.target.value)} required /></label><label>Password<input type="password" value={password} onChange={e => setP(e.target.value)} required /></label>
    {err && <p className="error">{err}</p>}<button className="btn">Sign in</button></form>;
}

function useList(path: string) { const [d, setD] = useState<any[]>([]); const [err, setErr] = useState(''); const load = () => A(path).then(setD).catch(e => setErr(e.message)); useEffect(() => { load(); }, [path]); return { d, err, load }; }

function Overview() {
  const [s, setS] = useState<any>(null); useEffect(() => { A('/admin/stats').then(setS).catch(() => {}); }, []);
  if (!s) return <p>Loading…</p>;
  return <><h1>Overview</h1><div className="stats">{[['Total orders', s.totalOrders], ['Revenue (excl. cancelled)', pkr(s.revenue)], ['Pending', s.pending], ['Delivered', s.completed], ['Products', s.products], ['Available', s.available]].map(([k, v]) => <div key={k as string} className="panel"><small>{k}</small><b>{v}</b></div>)}</div>
    <h2>Best sellers</h2>{s.top.length ? <ul className="plain">{s.top.map((t: any) => <li key={t._id}>{t._id}: {t.qty} sold</li>)}</ul> : <p className="muted">No orders yet.</p>}
    <h2>Recent orders</h2>{s.recent.length ? <ul className="plain">{s.recent.map((o: any) => <li key={o._id}>{o.orderNumber} · {o.customer.name} · {pkr(o.total)} · {STATUS[o.status]}</li>)}</ul> : <p className="muted">No orders yet.</p>}</>;
}

function Products() {
  const { d, err, load } = useList('/admin/products'); const cats = useList('/admin/categories').d; const [edit, setEdit] = useState<any>(null); const [q, setQ] = useState('');
  const blank = { name: '', category: cats[0]?._id || '', description: '', ingredients: [], images: [], basePrice: null, variants: [], extras: [], discountPercent: 0, isAvailable: true, featured: false, popular: false };
  return <><div className="rowh"><h1>Products</h1><button className="btn sm" onClick={() => setEdit(blank)}>Add product</button></div>{err && <p className="error">{err}</p>}
    {edit ? <ProductForm key={edit._id || 'new'} init={edit} cats={cats} done={() => { setEdit(null); load(); }} /> : <>
      <input type="search" placeholder="Search products" value={q} onChange={e => setQ(e.target.value)} />
      <table><thead><tr><th>Name</th><th>Category</th><th>Price</th><th>Status</th><th></th></tr></thead><tbody>{d.filter(p => p.name.toLowerCase().includes(q.toLowerCase())).map(p => <tr key={p._id}>
        <td>{p.name}{p.needsReview && <small className="warn"> needs review</small>}</td><td>{p.category?.name}</td>
        <td>{p.variants?.length ? p.variants.map((v: any) => v.price ?? '—').join(' / ') : p.basePrice ?? <span className="warn">set price</span>}</td><td>{p.isAvailable ? 'Available' : 'Hidden/unavailable'}</td>
        <td><button className="link" onClick={() => setEdit({ ...p, category: p.category?._id })}>Edit</button> <button className="link" onClick={async () => { if (confirm(`Delete ${p.name}?`)) { await A('/admin/products/' + p._id, 'DELETE'); load(); } }}>Delete</button></td></tr>)}</tbody></table></>}</>;
}
function ProductForm({ init, cats, done }: any) {
  const [p, setP] = useState<any>(init); const [err, setErr] = useState('');
  const set = (k: string, v: any) => setP((x: any) => ({ ...x, [k]: v }));
  const [vt, setVt] = useState((init.variants || []).map((v: any) => `${v.label}: ${v.price ?? ''}`).join('\n')); const [et, setEt] = useState((init.extras || []).map((v: any) => `${v.name}: ${v.price}`).join('\n'));
  const save = async (e: any) => { e.preventDefault(); const body = { ...p, category: p.category || cats[0]?._id, basePrice: p.basePrice === '' || p.basePrice == null ? null : Number(p.basePrice), discountPercent: Number(p.discountPercent) || 0,
      variants: lines(vt, (a, b) => ({ label: a, price: b === '' ? null : Number(b) })), extras: lines(et, (a, b) => ({ name: a, price: Number(b) || 0 })),
      needsPriceConfig: false, needsReview: false };
    try { p._id ? await A('/admin/products/' + p._id, 'PUT', body) : await A('/admin/products', 'POST', body); done(); } catch (x: any) { setErr(x.message); } };
  return <form className="form panel" onSubmit={save}><label>Name<input required value={p.name} onChange={e => set('name', e.target.value)} /></label>
    <label>Category<select value={p.category} onChange={e => set('category', e.target.value)}>{cats.map((c: any) => <option key={c._id} value={c._id}>{c.name}</option>)}</select></label>
    <label>Description<textarea value={p.description} onChange={e => set('description', e.target.value)} /></label>
    <label>Ingredients (comma separated)<input value={(p.ingredients || []).join(', ')} onChange={e => set('ingredients', e.target.value.split(',').map(s => s.trim()).filter(Boolean))} /></label>
    <label>Single price (PKR). Leave empty if the item has sizes<input type="number" min="0" value={p.basePrice ?? ''} onChange={e => set('basePrice', e.target.value)} /></label>
    <label>Sizes, one per line as “Label: price”<textarea value={vt} onChange={e => setVt(e.target.value)} placeholder={'Small: 499\nLarge: 899'} /></label>
    <label>Extras, one per line as “Name: price”<textarea value={et} onChange={e => setEt(e.target.value)} placeholder="Extra cheese: 100" /></label>
    <label>Discount %<input type="number" min="0" max="100" value={p.discountPercent} onChange={e => set('discountPercent', e.target.value)} /></label>
    <label className="chk"><input type="checkbox" checked={p.isAvailable} onChange={e => set('isAvailable', e.target.checked)} />Available</label>
    <label className="chk"><input type="checkbox" checked={p.featured} onChange={e => set('featured', e.target.checked)} />Featured on homepage</label>
    <label className="chk"><input type="checkbox" checked={p.popular} onChange={e => set('popular', e.target.checked)} />Popular</label>
    <label className="chk"><input type="checkbox" checked={!!p.isNewArrival} onChange={e => set('isNewArrival', e.target.checked)} />New arrival</label>
    {p.note && <p className="warn">{p.note}</p>}<Images value={p.images || []} onChange={v => set('images', v)} />
    {err && <p className="error">{err}</p>}<div className="row"><button className="btn">Save product</button><button type="button" className="btn ghost" onClick={done}>Cancel</button></div></form>;
}

function Deals() {
  const { d, err, load } = useList('/admin/deals'); const [e, setE] = useState<any>(null);
  return <><div className="rowh"><h1>Deals</h1><button className="btn sm" onClick={() => setE({ name: '', label: '', description: '', price: 0, items: [], images: [], isAvailable: true })}>Add deal</button></div>{err && <p className="error">{err}</p>}
    {e ? <DealForm key={e._id || 'n'} init={e} done={() => { setE(null); load(); }} /> : <table><tbody>{d.map(x => <tr key={x._id}><td>{x.name} {x.label && `(${x.label})`}</td><td>{pkr(x.price)}</td><td>{x.isAvailable ? 'On' : 'Off'}</td>
      <td><button className="link" onClick={() => setE(x)}>Edit</button> <button className="link" onClick={async () => { if (confirm('Delete deal?')) { await A('/admin/deals/' + x._id, 'DELETE'); load(); } }}>Delete</button></td></tr>)}</tbody></table>}</>;
}
function DealForm({ init, done }: any) {
  const [p, setP] = useState<any>(init); const [it, setIt] = useState((init.items || []).map((i: any) => `${i.name}: ${i.qty}`).join('\n')); const [err, setErr] = useState('');
  const set = (k: string, v: any) => setP((x: any) => ({ ...x, [k]: v }));
  return <form className="form panel" onSubmit={async e => { e.preventDefault(); const body = { ...p, price: Number(p.price), items: lines(it, (a, b) => ({ name: a, qty: Number(b) || 1 })) }; try { p._id ? await A('/admin/deals/' + p._id, 'PUT', body) : await A('/admin/deals', 'POST', body); done(); } catch (x: any) { setErr(x.message); } }}>
    <label>Name<input required value={p.name} onChange={e => set('name', e.target.value)} /></label><label>Label (e.g. Birthday Deal)<input value={p.label} onChange={e => set('label', e.target.value)} /></label>
    <label>Price (PKR)<input type="number" min="0" required value={p.price} onChange={e => set('price', e.target.value)} /></label>
    <label>Included items, one per line as “Item: quantity”<textarea value={it} onChange={e => setIt(e.target.value)} /></label><label>Description<textarea value={p.description} onChange={e => set('description', e.target.value)} /></label>
    <label className="chk"><input type="checkbox" checked={p.isAvailable} onChange={e => set('isAvailable', e.target.checked)} />Available</label><Images value={p.images || []} onChange={v => set('images', v)} />
    {err && <p className="error">{err}</p>}<div className="row"><button className="btn">Save deal</button><button type="button" className="btn ghost" onClick={done}>Cancel</button></div></form>;
}

function Categories() {
  const { d, err, load } = useList('/admin/categories'); const [name, setName] = useState(''); const [e, setE] = useState(''); 
  return <><h1>Categories</h1>{(err || e) && <p className="error">{err || e}</p>}
    <form className="row" onSubmit={async ev => { ev.preventDefault(); await A('/admin/categories', 'POST', { name, order: d.length }); setName(''); load(); }}><input placeholder="New category name" value={name} onChange={ev => setName(ev.target.value)} required /><button className="btn sm">Add</button></form>
    <table><tbody>{d.map(c => <tr key={c._id}><td><input defaultValue={c.name} onBlur={async ev => { if (ev.target.value !== c.name) { await A('/admin/categories/' + c._id, 'PUT', { name: ev.target.value }); load(); } }} /></td>
      <td><input type="number" aria-label="Display order" defaultValue={c.order} style={{ width: 70 }} onBlur={async ev => { await A('/admin/categories/' + c._id, 'PUT', { order: Number(ev.target.value) }); load(); }} /></td>
      <td><Images value={c.image ? [c.image] : []} onChange={async v => { await A('/admin/categories/' + c._id, 'PUT', { image: v[v.length - 1] || '' }); load(); }} /></td>
      <td><button className="link" onClick={async () => { try { await A('/admin/categories/' + c._id, 'DELETE'); setE(''); load(); } catch (x: any) { setE(x.message); } }}>Delete</button></td></tr>)}</tbody></table></>;
}

function Orders() {
  const [status, setStatus] = useState(''); const [q, setQ] = useState(''); const [d, setD] = useState<any[]>([]); const [open, setOpen] = useState<string>('');
  const load = () => A(`/admin/orders?status=${status}&q=${encodeURIComponent(q)}`).then(setD).catch(() => {}); useEffect(() => { load(); }, [status, q]);
  return <><h1>Orders</h1><div className="row"><input type="search" placeholder="Order no., name or phone" value={q} onChange={e => setQ(e.target.value)} />
    <select value={status} onChange={e => setStatus(e.target.value)}><option value="">All statuses</option>{Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div>
    {d.length === 0 && <p className="muted">No orders found.</p>}
    {d.map(o => <div className="panel" key={o._id}><div className="rowh"><b>{o.orderNumber}</b><span>{new Date(o.createdAt).toLocaleString()}</span><span>{pkr(o.total)}</span>
      <select value={o.status} onChange={async e => { await A(`/admin/orders/${o._id}/status`, 'PUT', { status: e.target.value }); load(); }}>{Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
      <button className="link" onClick={() => setOpen(open === o._id ? '' : o._id)}>{open === o._id ? 'Hide' : 'Details'}</button></div>
      {open === o._id && <div><p>{o.customer.name} · <a href={`tel:${o.customer.phone}`}>{o.customer.phone}</a></p><p>{o.type === 'delivery' ? `Delivery: ${o.customer.address}` : 'Pickup'} · {o.payment === 'cod' ? 'Cash on Delivery' : 'Cash on Pickup'}</p>
        {o.notes && <p>Notes: {o.notes}</p>}<ul className="plain">{o.items.map((i: any, k: number) => <li key={k}>{i.qty} × {i.name}{i.variant ? ` (${i.variant})` : ''}{i.extras?.length ? ` +${i.extras.join(', ')}` : ''} — {pkr(i.unitPrice * i.qty)}</li>)}</ul>
        <p>Subtotal {pkr(o.subtotal)} · Delivery {pkr(o.deliveryCharge)} · <b>Total {pkr(o.total)}</b></p></div>}</div>)}</>;
}

function Settings() {
  const [s, setS] = useState<any>(null); const [msg, setMsg] = useState(''); useEffect(() => { api('/settings').then(setS); }, []);
  if (!s) return <p>Loading…</p>; const set = (k: string, v: any) => setS({ ...s, [k]: v });
  const F = (k: string, label: string, type = 'text') => <label>{label}<input type={type} value={s[k] ?? ''} onChange={e => set(k, type === 'number' ? Number(e.target.value) : e.target.value)} /></label>;
  return <form className="form panel" onSubmit={async e => { e.preventDefault(); try { setS(await A('/admin/settings', 'PUT', s)); setMsg('Saved'); } catch (x: any) { setMsg(x.message); } }}><h1>Website settings</h1>
    {F('name', 'Restaurant name')}{F('phone', 'Contact number')}{F('whatsapp', 'WhatsApp number (international, e.g. 923001234567)')}{F('complaintsPhone', 'Complaints number')}{F('address', 'Address')}{F('hours', 'Opening hours')}
    {F('deliveryCharge', 'Delivery charge (PKR)', 'number')}{F('freeDeliveryOver', 'Free delivery over (PKR, 0 = never)', 'number')}{F('heroTitle', 'Homepage title')}
    <label>Homepage text<textarea value={s.heroText || ''} onChange={e => set('heroText', e.target.value)} /></label>{F('promo', 'Promotional text')}{F('mapEmbedUrl', 'Google Maps embed URL')}
    {(['facebook', 'instagram', 'tiktok'] as const).map(k => <label key={k}>{k} link<input value={s.social?.[k] || ''} onChange={e => set('social', { ...s.social, [k]: e.target.value })} /></label>)}
    <label>Logo<Images value={s.logo ? [s.logo] : []} onChange={v => set('logo', v[v.length - 1] || '/logo.png')} /></label>
    <label>Homepage banners<Images value={s.banners || []} onChange={v => set('banners', v)} /></label><label>Gallery<Images value={s.gallery || []} onChange={v => set('gallery', v)} /></label>
    <label>Customer reviews, one per line as “Name: review text” (only add real reviews)<textarea defaultValue={(s.reviews || []).map((r: any) => `${r.name}: ${r.text}`).join('\n')} onChange={e => set('reviews', e.target.value.split('\n').filter(Boolean).map(l => ({ name: l.split(':')[0].trim(), text: l.split(':').slice(1).join(':').trim(), rating: 5 })))} /></label>
    <button className="btn">Save settings</button> {msg}</form>;
}
