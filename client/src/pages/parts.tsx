import { useState } from 'react';
import { Link } from 'react-router-dom';
import { img, pkr, salePrice, startPrice, waDealText, waLink, waProductText } from '../api';
import { useStore } from '../store';

/** Image always rendered inside a fixed-ratio frame (the parent sets the ratio). Falls back to a branded tile if missing or broken. */
export function Photo({ src, alt, label, eager }: { src?: string; alt: string; label?: string; eager?: boolean }) {
  const [broken, setBroken] = useState(false);
  if (src && !broken) return <img src={img(src)} alt={alt} loading={eager ? 'eager' : 'lazy'} decoding="async" className="ph" onError={() => setBroken(true)} />;
  return <div className="ph empty" role="img" aria-label={`${alt} – photo coming soon`}>
    <img src="/logo.png" alt="" width="64" height="64" />{label !== '' && <span>{label || 'Photo coming soon'}</span>}
  </div>;
}

export function Price({ p }: { p: any }) {
  const { price, from } = startPrice(p);
  if (price == null) return <span className="price muted">Price on request</span>;
  const d = p.discountPercent || 0;
  return <span className="price">{from && <small>From</small>}{d > 0 && <s>{pkr(price)}</s>}<b>{pkr(salePrice(price, d))}</b></span>;
}

export const WaIcon = ({ size = 18 }: { size?: number }) => <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.5-.3Z"/></svg>;
const WaPill = () => <span className="wapill"><WaIcon size={15} />Order on WhatsApp</span>;

/** Short secondary line: real description, otherwise the real size options. Never invented copy. */
const blurb = (p: any) => p.description || (p.variants?.length > 1 ? p.variants.map((v: any) => v.label).join(' · ') : '');

export function ProductCard({ p }: { p: any }) {
  const { add, settings } = useStore();
  const { price } = startPrice(p);
  const wa = waLink(settings.whatsapp, waProductText(p)); const waTitle = `Order ${p.name} on WhatsApp`;
  const needsChoice = p.variants?.length > 1 || p.extras?.length > 0;
  const orderable = p.isAvailable && price != null;
  const to = `/menu/${p.slug}`;
  return <article className={'pcard' + (p.isAvailable ? '' : ' off')}>
    <a href={wa} target="_blank" rel="noreferrer" className="pcard-media" tabIndex={-1} aria-hidden="true">
      <Photo src={p.images?.[0]} alt={p.name} label={p.category?.name || ''} />{p.isAvailable && <WaPill />}
      <span className="tags">
        {p.discountPercent > 0 && <span className="tag sale">−{p.discountPercent}%</span>}
        {p.popular && <span className="tag">Popular</span>}
        {p.isNewArrival && <span className="tag">New</span>}
      </span>
      {!p.isAvailable && <span className="tag dark soldout">Unavailable</span>}
    </a>
    <div className="pcard-body">
      <h3 className="pcard-title"><a href={wa} target="_blank" rel="noreferrer" title={waTitle}>{p.name}</a></h3>
      {blurb(p) && <p className="pcard-desc">{blurb(p)}</p>}
      <div className="pcard-foot">
        <Price p={p} />
        {orderable && (needsChoice
          ? <Link className="addbtn" to={to} aria-label={`Choose size for ${p.name}`}>Choose</Link>
          : <button className="addbtn" aria-label={`Add ${p.name} to cart`} onClick={() => add({ kind: 'product', id: p._id, name: p.name, extras: [], unitPrice: salePrice(price!, p.discountPercent), qty: 1, image: p.images?.[0], variant: p.variants?.[0]?.label })}>Add <span aria-hidden="true">+</span></button>)}
      </div>
    </div>
  </article>;
}

/** Deal card: uses the deal's photo when uploaded, otherwise a typographic poster tile built from the deal's own name/label. */
export function DealCard({ d }: { d: any }) {
  const { add, settings } = useStore();
  const wa = waLink(settings.whatsapp, waDealText(d));
  const num = (d.name.match(/\d+/) || [''])[0];
  return <article className={'pcard deal' + (d.isAvailable ? '' : ' off')}>
    <a href={wa} target="_blank" rel="noreferrer" className="pcard-media" tabIndex={-1} aria-hidden="true">
      {d.images?.[0] ? <Photo src={d.images[0]} alt={d.name} />
        : <div className="dealart" role="img" aria-label={d.name}><small>{num ? 'Deal' : ''}</small><b>{num || d.name}</b>{d.label && <span>{d.label}</span>}</div>}
      {d.isAvailable && <WaPill />}{!d.isAvailable && <span className="tag dark soldout">Unavailable</span>}
    </a>
    <div className="pcard-body">
      <h3 className="pcard-title"><a href={wa} target="_blank" rel="noreferrer" title={`Order ${d.name} on WhatsApp`}>{d.name}</a>{d.label && <small> · {d.label}</small>}</h3>
      <ul className="dealitems">{d.items.map((i: any) => <li key={i.name}><b>{i.qty}×</b> {i.name}</li>)}</ul>
      <div className="pcard-foot">
        <span className="price"><b>{pkr(d.price)}</b></span>
        {d.isAvailable && <button className="addbtn" aria-label={`Add ${d.name} to cart`} onClick={() => add({ kind: 'deal', id: d._id, name: d.name + (d.label ? ` (${d.label})` : ''), extras: [], unitPrice: d.price, qty: 1, image: d.images?.[0] })}>Add <span aria-hidden="true">+</span></button>}
      </div>
    </div>
  </article>;
}

export function SectionHead({ title, kicker, action }: { title: string; kicker?: string; action?: { to: string; label: string } }) {
  return <div className="sechead"><div>{kicker && <p className="kicker">{kicker}</p>}<h2>{title}</h2></div>{action && <Link className="morelink" to={action.to}>{action.label} →</Link>}</div>;
}
