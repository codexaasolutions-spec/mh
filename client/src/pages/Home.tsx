import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, img } from '../api';
import { useStore } from '../store';
import { DealCard, ProductCard, SectionHead } from './parts';

export default function Home() {
  const { settings: s } = useStore();
  const [feat, setFeat] = useState<any[]>([]); const [deals, setDeals] = useState<any[]>([]); const [cats, setCats] = useState<any[]>([]);
  useEffect(() => { api('/products?featured=true&available=true').then(setFeat).catch(() => {}); api('/deals').then(d => setDeals(d.slice(0, 4))).catch(() => {}); api('/categories').then(setCats).catch(() => {}); }, []);
  const banner = s.banners?.[0];
  return <>
    <section className="hero"><div className="wrap herogrid">
      <div className="herocopy">
        {s.promo && <p className="pill">{s.promo}</p>}
        <h1>{s.heroTitle || "MH Food's"} <em>Sahiwal</em></h1>
        <p className="lead">{s.heroText}</p>
        <div className="cta"><Link className="btn gold" to="/menu">Order now</Link><Link className="btn ghost" to="/deals">View deals</Link></div>
        <ul className="facts"><li><b>Open</b>{s.hours}</li><li><b>Find us</b>Chowk Pakpattan</li><li><b>Pay</b>Cash on delivery</li></ul>
      </div>
      <div className={'heroart' + (banner ? ' photo' : '')}>{banner ? <img src={img(banner)} alt="" /> : <img src="/logo.png" alt="MH Food's chef-hat emblem" width="420" height="420" />}</div>
    </div></section>

    {cats.length > 0 && <section className="wrap sec"><SectionHead kicker="Explore" title="Browse the menu" action={{ to: '/menu', label: 'Full menu' }} />
      <div className="cattiles">
        <Link to="/menu?category=deals" className="cattile hot"><span>Deals</span><small>Combos for 1 to family</small></Link>
        {cats.map(c => <Link key={c._id} to={`/menu?category=${c.slug}`} className={'cattile' + (c.image ? ' has-img' : '')}>
          {c.image && <img src={img(c.image)} alt="" loading="lazy" />}<span>{c.name}</span></Link>)}
      </div></section>}

    {feat.length > 0 && <section className="wrap sec"><SectionHead kicker="Customer favourites" title="Featured" action={{ to: '/menu', label: 'See all' }} />
      <div className="pgrid">{feat.slice(0, 8).map(p => <ProductCard key={p._id} p={p} />)}</div></section>}

    {deals.length > 0 && <section className="band"><div className="wrap"><SectionHead kicker="Better together" title="Deals" action={{ to: '/deals', label: 'All deals' }} />
      <div className="pgrid">{deals.map(d => <DealCard key={d._id} d={d} />)}</div></div></section>}

    <section className="wrap sec"><div className="split">
      <div className="infocard"><p className="kicker">Why MH Food’s</p><h2>Made fresh, delivered hot</h2>
        <ul className="ticks"><li>Home delivery across Sahiwal</li><li>Open {s.hours}</li><li>Pay cash on delivery or at pickup</li><li>Pizza in up to four sizes, plus burgers, shawarma, pasta and fries</li></ul></div>
      <div className="infocard dark"><p className="kicker">Visit us</p><h2>Find us</h2><p>{s.address}</p><p>Call <a href={`tel:${s.phone}`}>{s.phone}</a></p>
        <Link className="btn gold" to="/contact">Contact &amp; directions</Link></div>
    </div></section>

    {s.reviews?.length > 0 && <section className="wrap sec"><SectionHead kicker="Reviews" title="What customers say" />
      <div className="quotes">{s.reviews.map((r: any, i: number) => <blockquote key={i}><p>“{r.text}”</p><footer>{r.name}</footer></blockquote>)}</div></section>}
  </>;
}
