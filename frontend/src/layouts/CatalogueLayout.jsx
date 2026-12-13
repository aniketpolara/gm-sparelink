import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate, useParams } from 'react-router';
import { Eye, Lock, Mail, MapPin, MessageCircle, Phone, Search, ShieldAlert, X } from 'lucide-react';
import { catalogueApi } from '../services/api';
import { useAsync } from '../hooks/useAsync';
import { Logo, PageLoader } from '../components/ui';
import { whatsappUrl } from '../utils/share';
import LinkError from '../pages/catalogue/LinkError';

const CatalogueContext = createContext(null);
export const useCatalogue = () => useContext(CatalogueContext);

/**
 * One layout for all three catalogue flavours. The flavour only decides which API base is called;
 * the backend alone decides whether prices are included.
 */
export default function CatalogueLayout({ type }) {
  const { token, mode } = useParams();
  const { apiBase, base } = useMemo(() => {
    if (type === 'client') return { apiBase: `/catalogue/client/${token}`, base: `/catalogue/client/${token}` };
    if (type === 'preview') return { apiBase: `/catalogue/preview/${mode}`, base: `/preview/${mode}` };
    return { apiBase: '/catalogue/public', base: '/catalogue' };
  }, [type, token, mode]);

  const api = useMemo(() => catalogueApi(apiBase), [apiBase]);
  const { data, error, loading, reload } = useAsync(() => api.info(), [api]);

  if (loading && !data) return <div className="min-h-dvh bg-white"><PageLoader /></div>;
  if (error) return <LinkError error={error} type={type} onRetry={reload} />;

  const ctx = { api, base, ...data, showPrices: data.catalogue.showPrices };
  return (
    <CatalogueContext.Provider value={ctx}>
      <div className="min-h-dvh flex flex-col bg-white">
        <ContextBanner />
        <Header />
        <main className="flex-1"><Outlet /></main>
        <Footer />
      </div>
    </CatalogueContext.Provider>
  );
}

function ContextBanner() {
  const { catalogue } = useCatalogue();
  if (catalogue.preview) {
    return (
      <div className="bg-amber-400 text-amber-950 text-xs sm:text-sm font-medium px-4 py-2 flex items-center justify-center gap-2 text-center">
        <Eye className="size-4 shrink-0" /> Admin preview · {catalogue.mode === 'private' ? 'Private link with prices' : 'Public link'} · Draft products are shown and marked
      </div>
    );
  }
  if (catalogue.client) {
    return (
      <div className="bg-slate-950 text-slate-300 text-xs sm:text-sm px-4 py-2 flex items-center justify-center gap-2 text-center">
        <Lock className="size-3.5 shrink-0 text-amber-brand" />
        <span>Private catalogue for <b className="text-white font-semibold">{catalogue.client.name}</b>{catalogue.client.company && <> · {catalogue.client.company}</>}</span>
      </div>
    );
  }
  return null;
}

function Header() {
  const { base, settings } = useCatalogue();
  const navigate = useNavigate();
  const location = useLocation();
  const [q, setQ] = useState('');
  const [mobileSearch, setMobileSearch] = useState(false);

  useEffect(() => {
    const sp = new URLSearchParams(location.search);
    setQ(location.pathname.endsWith('/search') ? sp.get('q') || '' : '');
    setMobileSearch(false);
  }, [location.pathname, location.search]);

  const submit = (e) => {
    e.preventDefault();
    if (q.trim()) navigate(`${base}/search?q=${encodeURIComponent(q.trim())}`);
  };

  const searchBox = (
    <form onSubmit={submit} role="search" className="relative w-full">
      <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-slate-400" />
      <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search parts, SKU, category…" aria-label="Search products" className="input h-11 pl-10 rounded-full bg-slate-50 border-slate-200 focus:bg-white" maxLength={100} />
    </form>
  );

  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center gap-4 sm:gap-6">
        <Link to={base} className="shrink-0" aria-label="Catalogue home"><Logo size={36} sub="Product Catalogue" /></Link>
        <div className="hidden md:block flex-1 max-w-xl mx-auto">{searchBox}</div>
        <nav className="ml-auto md:ml-0 flex items-center gap-1 sm:gap-2">
          <NavLink to={`${base}/categories`} className={({ isActive }) => `hidden sm:inline-flex btn btn-ghost ${isActive ? 'text-brand-600' : ''}`}>Categories</NavLink>
          <button className="md:hidden icon-btn" onClick={() => setMobileSearch((s) => !s)} aria-label="Search">{mobileSearch ? <X className="size-5" /> : <Search className="size-5" />}</button>
          {settings.whatsappNumber && (
            <a href={whatsappUrl(`Hello ${settings.businessName}, I have an inquiry.`, settings.whatsappNumber)} target="_blank" rel="noreferrer" className="btn btn-whatsapp h-9 px-3 sm:px-4">
              <MessageCircle className="size-4" /> <span className="hidden sm:inline">Contact</span>
            </a>
          )}
        </nav>
      </div>
      {mobileSearch && <div className="md:hidden px-4 pb-3">{searchBox}</div>}
    </header>
  );
}

function Footer() {
  const { settings, base, categories } = useCatalogue();
  return (
    <footer className="bg-slate-950 text-slate-400 mt-16">
      <div className="h-px bg-brand-gradient opacity-70" />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
        <div className="lg:col-span-2">
          <Logo size={40} light sub="Product Catalogue" />
          {settings.tagline && <p className="mt-4 text-sm max-w-sm leading-relaxed">{settings.tagline}</p>}
        </div>
        <div>
          <h4 className="text-white text-sm font-semibold mb-3">Categories</h4>
          <ul className="space-y-2 text-sm">
            {categories.slice(0, 6).map((c) => <li key={c.slug}><Link to={`${base}/category/${c.slug}`} className="hover:text-white">{c.name}</Link></li>)}
            <li><Link to={`${base}/categories`} className="text-brand-400 hover:text-brand-300">View all</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="text-white text-sm font-semibold mb-3">Contact</h4>
          <ul className="space-y-2.5 text-sm">
            {settings.phone && <li><a href={`tel:${settings.phone}`} className="flex items-center gap-2 hover:text-white"><Phone className="size-4" />{settings.phone}</a></li>}
            {settings.whatsappNumber && <li><a href={whatsappUrl('Hello!', settings.whatsappNumber)} target="_blank" rel="noreferrer" className="flex items-center gap-2 hover:text-white"><MessageCircle className="size-4" />WhatsApp</a></li>}
            {settings.email && <li><a href={`mailto:${settings.email}`} className="flex items-center gap-2 hover:text-white break-all"><Mail className="size-4 shrink-0" />{settings.email}</a></li>}
            {settings.address && <li className="flex items-start gap-2"><MapPin className="size-4 shrink-0 mt-0.5" /><span className="whitespace-pre-line">{settings.address}</span></li>}
            {!settings.phone && !settings.email && !settings.whatsappNumber && !settings.address && <li className="flex items-center gap-2"><ShieldAlert className="size-4" />Contact details coming soon</li>}
          </ul>
        </div>
      </div>
      <div className="border-t border-white/5 py-5 text-center text-xs text-slate-500">© {new Date().getFullYear()} {settings.businessName}. All rights reserved.</div>
    </footer>
  );
}
