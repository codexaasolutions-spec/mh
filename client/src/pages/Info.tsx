import { useStore } from '../store';
import { img } from '../api';

export default function Info({ page }: { page: 'about' | 'gallery' | 'contact' }) {
  const { settings: s } = useStore();
  if (page === 'about') return <div className="wrap sec narrow prose"><p className="kicker">Our story</p><h1>About MH Food’s</h1>
    <p>MH Food’s Restaurant serves pizza, burgers, shawarma, rolls, pasta, fried items and sandwiches at Chowk Pakpattan on Pakpattan Road, Sahiwal. We deliver to your home, or you can pick up your order.</p>
    <p>Open {s.hours}. Call {s.phone} to talk to us.</p></div>;
  if (page === 'gallery') return <div className="wrap sec"><h1>Gallery</h1>{s.gallery?.length ? <div className="gallery">{s.gallery.map((u: string) => <figure key={u}><img src={img(u)} alt="MH Food’s" loading="lazy" className="ph" /></figure>)}</div> : <p>No photos yet. The owner can add them in Admin → Settings.</p>}</div>;
  return <div className="wrap sec narrow"><p className="kicker">Get in touch</p><h1>Contact</h1>
    <dl className="contact panel"><dt>Address</dt><dd>{s.address}</dd><dt>Hours</dt><dd>{s.hours}</dd><dt>Orders</dt><dd><a href={`tel:${s.phone}`}>{s.phone}</a></dd>
      {s.complaintsPhone && <><dt>Complaints</dt><dd><a href={`tel:${s.complaintsPhone}`}>{s.complaintsPhone}</a></dd></>}
      <dt>WhatsApp</dt><dd><a href={`https://wa.me/${s.whatsapp}`}>Message us</a></dd></dl>
    {s.mapEmbedUrl ? <iframe title="Map" src={s.mapEmbedUrl} className="map" loading="lazy" /> : <p><a href={`https://www.google.com/maps/search/${encodeURIComponent(s.address)}`} target="_blank" rel="noreferrer">Open in Google Maps</a></p>}</div>;
}
