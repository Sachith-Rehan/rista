import { contact } from './content.js';
import Tagline from './Tagline.jsx';

const map = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent('Sisilro Beverages, ' + contact.address);

export default function Footer({ jump }) {
  return (
    <footer>
      <Tagline />
      <div className="foot">
        <div>
          <div className="logo" role="img" aria-label="Rista" />
          <address><strong>Sisilro Beverages (Pvt) Ltd</strong><br />{contact.address}<br /><a href={map} target="_blank" rel="noreferrer">Find us on the map</a></address>
        </div>
        <div>
          <h3>Orders and distribution</h3>
          <a className="num" href={`tel:${contact.hotline.tel}`}>{contact.hotline.label}</a><br />
          <a className="mail" href={`mailto:${contact.email}`}>{contact.email}</a>
        </div>
        <div>
          <h3>Customer care</h3>
          <a className="num" href={`tel:${contact.care.tel}`}>{contact.care.label}</a>
        </div>
        <nav aria-label="Footer">
          <h3>Explore</h3>
          <ul>{[['#flavours', 'Flavours'], ['#water', 'Rista Water'], ['#about', 'About us'], ['#stock', 'Stock Rista']].map(([h, t]) => <li key={h}><a href={h} onClick={jump}>{t}</a></li>)}</ul>
        </nav>
      </div>
      <div className="legal"><span>© {new Date().getFullYear()} Sisilro Beverages (Pvt) Ltd</span><span>Water: Health Ministry Reg. No. <span style={{ whiteSpace: 'nowrap' }}>CFA/BW/285/2021-12</span></span><a href="#top" onClick={jump}>Back to top</a></div>
    </footer>);
}
