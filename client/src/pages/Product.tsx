import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, pkr, salePrice, waLink, waOrderText, waProductText } from '../api';
import { useStore } from '../store';
import { Photo, ProductCard, SectionHead, WaIcon } from './parts';

export default function Product() {
  const { slug } = useParams(); const { add, settings } = useStore();
  const [p, setP] = useState<any>(null); const [err, setErr] = useState('');
  const [variant, setVariant] = useState(''); const [extras, setExtras] = useState<string[]>([]); const [qty, setQty] = useState(1); const [active, setActive] = useState(0);
  useEffect(() => { setP(null); setQty(1); setExtras([]); setActive(0); api('/products/' + slug).then(d => { setP(d); setVariant(d.variants?.[0]?.label || ''); }).catch(e => setErr(e.message)); }, [slug]);
  if (err) return <div className="wrap sec"><p className="empty-state">{err}. <Link to="/menu">Back to menu</Link></p></div>;
  if (!p) return <div className="wrap sec"><div className="detail"><div className="detail-media skel" /><div /></div></div>;
  const base = p.variants?.length ? p.variants.find((v: any) => v.label === variant)?.price : p.basePrice;
  const hasPrice = base != null;
  const unit = hasPrice ? salePrice(base, p.discountPercent) + extras.reduce((t, e) => t + (p.extras.find((x: any) => x.name === e)?.price || 0), 0) : 0;
  return <div className="wrap sec">
    <nav className="crumbs" aria-label="Breadcrumb"><Link to="/menu">Menu</Link><span>/</span><Link to={`/menu?category=${p.category.slug}`}>{p.category.name}</Link><span>/</span><b>{p.name}</b></nav>
    <div className="detail">
      <div className="detail-gallery">
        <div className="detail-media"><Photo src={p.images?.[active]} alt={p.name} label={p.category.name} eager />{p.discountPercent > 0 && <span className="tags"><span className="tag sale">−{p.discountPercent}%</span></span>}</div>
        {p.images?.length > 1 && <div className="thumbs">{p.images.map((u: string, i: number) => <button key={u} className={i === active ? 'on' : ''} onClick={() => setActive(i)} aria-label={`Photo ${i + 1}`}><Photo src={u} alt="" /></button>)}</div>}
      </div>
      <div className="detail-info">
        <p className="kicker">{p.category.name}</p>
        <h1>{p.name}</h1>
        <p className="bigprice">{hasPrice ? <>{p.discountPercent > 0 && <s>{pkr(base)}</s>} {pkr(unit)}</> : <span className="muted">Price on request</span>}</p>
        {p.description && <p className="detail-desc">{p.description}</p>}
        {p.ingredients?.length > 0 && <p className="detail-desc"><b>Ingredients:</b> {p.ingredients.join(', ')}</p>}
        {p.variants?.length > 0 && <fieldset className="choice"><legend>Choose size</legend><div className="sizes">
          {p.variants.map((v: any) => <label key={v.label} className={variant === v.label ? 'size on' : 'size'}>
            <input type="radio" name="size" checked={variant === v.label} onChange={() => setVariant(v.label)} />
            <b>{v.label}</b><span>{v.price != null ? pkr(salePrice(v.price, p.discountPercent)) : '—'}</span></label>)}
        </div></fieldset>}
        {p.extras?.length > 0 && <fieldset className="choice"><legend>Add extras</legend>
          {p.extras.map((e: any) => <label key={e.name} className={extras.includes(e.name) ? 'extra on' : 'extra'}>
            <input type="checkbox" checked={extras.includes(e.name)} onChange={() => setExtras(x => x.includes(e.name) ? x.filter(n => n !== e.name) : [...x, e.name])} />
            <span>{e.name}</span><b>+{pkr(e.price)}</b></label>)}
        </fieldset>}
        {p.isAvailable && hasPrice ? <div className="buybar">
          <div className="qty"><button onClick={() => setQty(Math.max(1, qty - 1))} aria-label="Less">−</button><span aria-live="polite">{qty}</span><button onClick={() => setQty(qty + 1)} aria-label="More">+</button></div>
          <button className="btn grow" onClick={() => add({ kind: 'product', id: p._id, name: p.name, variant, extras, unitPrice: unit, qty, image: p.images?.[0] })}>Add to cart · {pkr(unit * qty)}</button></div>
          : <p className="notice">{p.isAvailable ? 'This item has no price yet. Message us on WhatsApp to order.' : 'Currently unavailable.'}</p>}
        {p.isAvailable && <a className="btn wa-btn" target="_blank" rel="noreferrer"
          href={waLink(settings.whatsapp, hasPrice ? waOrderText([{ qty, name: p.name, variant: variant || undefined, extras, unitPrice: unit }]) : waProductText(p))}>
          <WaIcon size={20} />Order on WhatsApp{hasPrice ? ` · ${pkr(unit * qty)}` : ''}</a>}
      </div>
    </div>
    {p.related?.length > 0 && <section className="sec flush"><SectionHead title={`More from ${p.category.name}`} action={{ to: `/menu?category=${p.category.slug}`, label: 'View category' }} />
      <div className="pgrid">{p.related.map((r: any) => <ProductCard key={r._id} p={{ ...r, category: p.category }} />)}</div></section>}
  </div>;
}
