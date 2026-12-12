import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { DealCard } from './parts';

export default function Deals() {
  const [deals, setDeals] = useState<any[]>([]); const [err, setErr] = useState(''); const [loading, setLoading] = useState(true);
  useEffect(() => { api('/deals').then(setDeals).catch(e => setErr(e.message)).finally(() => setLoading(false)); }, []);
  return <>
    <header className="pagehead"><div className="wrap"><p className="kicker">Better together</p><h1>Deals</h1>
      <p className="lead">Combo deals. Every item inside a deal is also sold on its own in the <Link to="/menu">menu</Link>.</p></div></header>
    <div className="wrap sec">
      {err && <p className="error">{err}</p>}
      <div className="pgrid">{loading ? Array.from({ length: 4 }, (_, i) => <div key={i} className="pcard skel" />) : deals.map(d => <DealCard key={d._id} d={d} />)}</div>
    </div>
  </>;
}
