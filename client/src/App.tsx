import { lazy, Suspense, useEffect, useState } from 'react';
import { Link, NavLink, Route, Routes, useLocation } from 'react-router-dom';
import { useStore } from './store';
import { img } from './api';
const Home = lazy(() => import('./pages/Home'));
const Menu = lazy(() => import('./pages/Menu'));
const Product = lazy(() => import('./pages/Product'));
const Deals = lazy(() => import('./pages/Deals'));
const Info = lazy(() => import('./pages/Info'));
const Cart = lazy(() => import('./pages/Cart'));
const Track = lazy(() => import('./pages/Track'));
const Admin = lazy(() => import('./pages/Admin'));

export default function App() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  const isAdmin = pathname.startsWith('/admin');
  return isAdmin ? <Suspense fallback={<p className="pad">Loading…</p>}><Routes><Route path="/admin/*" element={<Admin />} /></Routes></Suspense> : <Shell />;
}

const NAV = [['/', 'Home'], ['/menu', 'Menu'], ['/deals', 'Deals'], ['/about', 'About'], ['/gallery', 'Gallery'], ['/contact', 'Contact'], ['/track', 'Track order']];

function Shell() {
  const { count, settings: s } = useStore();
  const { pathname } = useLocation(); const [open, setOpen] = useState(false);
  useEffect(() => { setOpen(false); }, [pathname]);
  return <>
    <header className="top"><div className="wrap bar">
      <Link to="/" className="brand"><img src="/logo.png" alt="MH Food's logo" width="44" height="44" /><span>MH Food’s</span></Link>
      <nav id="mainnav" aria-label="Main" className={open ? 'open' : ''}>
        {NAV.map(([to, l]) => <NavLink key={to} to={to} end={to === '/'}>{l}</NavLink>)}
      </nav>
      <Link to="/cart" className="cartbtn" aria-label={`Cart, ${count} items`}><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="currentColor" d="M7 18a2 2 0 1 0 0 4 2 2 0 0 0 0-4Zm10 0a2 2 0 1 0 0 4 2 2 0 0 0 0-4ZM5.2 4l.4 2H21l-2.2 8.2a2 2 0 0 1-1.9 1.5H8.5a2 2 0 0 1-2-1.6L4 2H1V0h4.6l.6 4Z" transform="translate(0 1)"/></svg><span className="cartlabel">Cart</span><b>{count}</b></Link>
      <button className="burger" aria-label="Menu" aria-expanded={open} aria-controls="mainnav" onClick={() => setOpen(o => !o)}><span /><span /><span /></button>
    </div></header>
    <main><Suspense fallback={<p className="pad wrap">Loading…</p>}>
      <Routes>
        <Route path="/" element={<Home />} /><Route path="/menu" element={<Menu />} /><Route path="/menu/:slug" element={<Product />} />
        <Route path="/deals" element={<Deals />} /><Route path="/cart" element={<Cart />} /><Route path="/track" element={<Track />} />
        <Route path="/about" element={<Info page="about" />} /><Route path="/gallery" element={<Info page="gallery" />} /><Route path="/contact" element={<Info page="contact" />} />
        <Route path="*" element={<p className="pad wrap">Page not found. <Link to="/menu">Browse the menu</Link></p>} />
      </Routes></Suspense></main>
    <footer><div className="wrap foot">
      <div className="footbrand"><img src="/logo.png" alt="" width="64" height="64" /><div><b>MH Food’s</b><p>{s.address}</p><p>{s.hours}</p></div></div>
      <div><h4>Order</h4><p>Orders: <a href={`tel:${s.phone}`}>{s.phone}</a></p>{s.complaintsPhone && <p>Complaints: <a href={`tel:${s.complaintsPhone}`}>{s.complaintsPhone}</a></p>}
        {s.social?.facebook && <p><a href={s.social.facebook}>Facebook</a></p>}{s.social?.instagram && <p><a href={s.social.instagram}>Instagram</a></p>}</div>
      <div><h4>Explore</h4><p><Link to="/menu">Menu</Link></p><p><Link to="/deals">Deals</Link></p><p><Link to="/track">Track order</Link></p></div>
    </div><div className="wrap footnote">© {new Date().getFullYear()} {s.name || "MH Food's"}</div></footer>
    <a className="wa" href={`https://wa.me/${s.whatsapp}`} target="_blank" rel="noreferrer" aria-label="Chat on WhatsApp"><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.5-.3Z"/></svg><span>WhatsApp</span></a>
  </>;
}
export { img };
