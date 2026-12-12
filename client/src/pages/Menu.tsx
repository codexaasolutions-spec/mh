import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api, startPrice } from '../api';
import { DealCard, ProductCard } from './parts';

const DEALS = 'deals';
const priceOf = (p: any) => startPrice(p).price ?? Infinity;

export default function Menu() {
  const [sp, setSp] = useSearchParams();
  const [cats, setCats] = useState<any[]>([]); const [items, setItems] = useState<any[]>([]); const [deals, setDeals] = useState<any[]>([]);
  const [err, setErr] = useState(''); const [loading, setLoading] = useState(true); const [active, setActive] = useState('');
  const navRef = useRef<HTMLDivElement>(null);
  const set = (k: string, v: string) => { const n = new URLSearchParams(sp); v ? n.set(k, v) : n.delete(k); setSp(n, { replace: true }); };

  // Whole menu in one load; grouping, search, sort and filters are done here so every category stays visible as its own section.
  useEffect(() => {
    Promise.all([api('/categories'), api('/products'), api('/deals').catch(() => [])])
      .then(([c, p, d]) => { setCats(c); setItems(p); setDeals(d); setErr(''); })
      .catch(e => setErr(e.message)).finally(() => setLoading(false));
  }, []);

  const search = (sp.get('search') || '').trim().toLowerCase(); const sort = sp.get('sort') || '';
  const filter = sp.get('popular') ? 'popular' : sp.get('available') ? 'available' : '';
  const sections = useMemo(() => {
    let list = items.filter(p => (!search || p.name.toLowerCase().includes(search)) && (filter !== 'popular' || p.popular) && (filter !== 'available' || p.isAvailable));
    if (sort === 'price_asc') list = [...list].sort((a, b) => priceOf(a) - priceOf(b));
    if (sort === 'price_desc') list = [...list].sort((a, b) => priceOf(b) - priceOf(a));
    const out = cats.map(c => ({ id: c.slug, name: c.name, products: list.filter(p => (p.category?._id || p.category) === c._id) }));
    const known = new Set(cats.map(c => c._id));
    const orphans = list.filter(p => !known.has(p.category?._id || p.category));
    if (orphans.length) out.push({ id: 'more', name: 'More', products: orphans });
    return out.filter(s => s.products.length);
  }, [items, cats, search, sort, filter]);
  const shownDeals = filter === 'popular' ? [] : deals.filter(d => (filter !== 'available' || d.isAvailable) &&
    (!search || [d.name, d.label, ...d.items.map((i: any) => i.name)].join(' ').toLowerCase().includes(search)));
  const navItems = [...(shownDeals.length ? [{ id: DEALS, name: 'Deals' }] : []), ...sections.map(s => ({ id: s.id, name: s.name }))];

  const go = (id: string, smooth = true) => {
    const el = document.getElementById('cat-' + id); if (!el) return;
    el.scrollIntoView({ behavior: smooth && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 'smooth' : 'auto', block: 'start' });
    setActive(id);
  };
  // Deep link support: /menu?category=burgers opens at that section.
  const initial = useRef(sp.get('category'));
  useEffect(() => { if (!loading && initial.current) { const id = initial.current; initial.current = null; requestAnimationFrame(() => go(id, false)); } }, [loading]);

  // Scrollspy: highlight the category currently on screen.
  useEffect(() => {
    if (loading) return;
    const els = navItems.map(n => document.getElementById('cat-' + n.id)).filter(Boolean) as HTMLElement[];
    const io = new IntersectionObserver(es => { const v = es.filter(e => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0]; if (v) setActive(v.target.id.slice(4)); },
      { rootMargin: '-150px 0px -55% 0px' });
    els.forEach(e => io.observe(e)); return () => io.disconnect();
  }, [loading, navItems.map(n => n.id).join()]);
  // Keep the active chip visible inside the horizontal bar (without moving the page).
  useEffect(() => {
    const nav = navRef.current; const b = nav?.querySelector<HTMLElement>(`[data-id="${active}"]`); if (!nav || !b) return;
    if (b.offsetLeft < nav.scrollLeft || b.offsetLeft + b.offsetWidth > nav.scrollLeft + nav.clientWidth) nav.scrollTo({ left: b.offsetLeft - 16, behavior: 'smooth' });
  }, [active]);

  return <>
    <header className="pagehead"><div className="wrap"><p className="kicker">Order online · Delivery &amp; pickup</p><h1>Our Menu</h1>
      <div className="tools">
        <input type="search" placeholder="Search menu" aria-label="Search the menu" defaultValue={sp.get('search') || ''} onChange={e => set('search', e.target.value)} />
        <select aria-label="Sort" value={sort} onChange={e => set('sort', e.target.value)}><option value="">Menu order</option><option value="price_asc">Price: low to high</option><option value="price_desc">Price: high to low</option></select>
        <select aria-label="Filter" value={filter} onChange={e => { const n = new URLSearchParams(sp); n.delete('popular'); n.delete('available'); if (e.target.value) n.set(e.target.value, 'true'); setSp(n, { replace: true }); }}>
          <option value="">All items</option><option value="available">Available now</option><option value="popular">Popular</option></select>
      </div>
    </div></header>
    <div className="catbar"><div className="wrap catbar-in">
      <nav className="cats" ref={navRef} aria-label="Menu categories">
        {navItems.map(n => <button key={n.id} data-id={n.id} className={active === n.id ? 'on' : ''} aria-current={active === n.id ? 'true' : undefined} onClick={() => go(n.id)}>{n.name}</button>)}
      </nav>
    </div></div>

    <div className="wrap menu">
      {err && <p className="error">{err}. Check that the API server is running.</p>}
      {loading ? <div className="pgrid" aria-busy="true">{Array.from({ length: 8 }, (_, i) => <div key={i} className="pcard skel" />)}</div>
        : !navItems.length ? <p className="empty-state">No items match. Try another search or clear the filters.</p>
        : <>
          {shownDeals.length > 0 && <section id={'cat-' + DEALS} className="msec" aria-labelledby="h-deals">
            <div className="msec-head"><h2 id="h-deals">Deals</h2><span>{shownDeals.length} combos</span></div>
            <div className="pgrid">{shownDeals.map(d => <DealCard key={d._id} d={d} />)}</div>
          </section>}
          {sections.map(s => <section key={s.id} id={'cat-' + s.id} className="msec" aria-labelledby={'h-' + s.id}>
            <div className="msec-head"><h2 id={'h-' + s.id}>{s.name}</h2><span>{s.products.length} {s.products.length === 1 ? 'item' : 'items'}</span></div>
            <div className="pgrid">{s.products.map(p => <ProductCard key={p._id} p={p} />)}</div>
          </section>)}
        </>}
    </div>
  </>;
}
