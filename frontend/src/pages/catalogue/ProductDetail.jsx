import { Link, useParams } from 'react-router';
import { ChevronRight, Copy, Layers, MessageCircle, Phone, ShieldCheck, Tag } from 'lucide-react';
import { useCatalogue } from '../../layouts/CatalogueLayout';
import { useAsync, useTitle } from '../../hooks/useAsync';
import { useToast } from '../../context/ToastContext';
import ProductCard, { inquiryMessage } from '../../components/ProductCard';
import { PageLoader, Thumb } from '../../components/ui';
import { formatPrice } from '../../utils/format';
import { copyText, whatsappUrl } from '../../utils/share';
import NotFound from '../NotFound';

export default function ProductDetail() {
  const { slug } = useParams();
  const { api, base, settings, catalogue } = useCatalogue();
  const toast = useToast();
  const { data, error, loading } = useAsync(() => api.product(slug), [api, slug]);
  useTitle(data?.product.name);

  if (loading && !data) return <PageLoader />;
  if (error) return error.status === 404 ? <NotFound embedded /> : <div className="p-10 text-center text-sm text-red-600">{error.message}</div>;
  const { product: p, related } = data;
  const url = window.location.href;

  const specs = [
    p.category && { icon: Layers, label: 'Category', value: <Link to={`${base}/category/${p.category.slug}`} className="text-brand-600 hover:underline">{p.category.name}</Link> },
    p.quality && { icon: ShieldCheck, label: 'Quality', value: p.quality },
    p.sku && { icon: Tag, label: 'SKU / Code', value: <span className="font-mono">{p.sku}</span> },
  ].filter(Boolean);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
      <nav className="flex items-center gap-1 text-xs text-slate-500 mb-5 min-w-0" aria-label="Breadcrumb">
        <Link to={base} className="hover:text-slate-800 shrink-0">Catalogue</Link><ChevronRight className="size-3 shrink-0" />
        {p.category && <><Link to={`${base}/category/${p.category.slug}`} className="hover:text-slate-800 truncate">{p.category.name}</Link><ChevronRight className="size-3 shrink-0" /></>}
        <span className="text-slate-800 font-medium truncate">{p.name}</span>
      </nav>

      <div className="grid md:grid-cols-2 gap-6 lg:gap-12">
        <div className="relative rounded-2xl border border-slate-200/80 bg-white overflow-hidden aspect-square md:sticky md:top-24 self-start">
          {p.image ? <img src={p.image.url} alt={p.name} className="absolute inset-0 size-full object-contain p-4 sm:p-8" /> : <Thumb className="absolute inset-0 size-full" />}
          {p.draft && <span className="absolute top-3 left-3 rounded-md bg-amber-400 text-amber-950 text-xs font-bold px-2 py-1 uppercase">Draft · not public</span>}
        </div>

        <div>
          {p.quality && <span className="badge badge-brand mb-3">{p.quality}</span>}
          <h1 className="text-2xl sm:text-3xl font-bold leading-tight">{p.name}</h1>

          {'price' in p && (
            <div className="mt-5 rounded-xl bg-slate-50 border border-slate-200/80 px-5 py-4">
              <p className="text-xs uppercase tracking-wider font-semibold text-slate-500">Rate</p>
              <p className="mt-1 text-3xl font-extrabold font-display text-slate-900 tabular-nums">{formatPrice(p.price)}</p>
              <p className="mt-1 text-xs text-slate-500">Prices may vary with quantity. Contact us for a quote.</p>
            </div>
          )}

          <dl className="mt-6 divide-y divide-slate-100 border-y border-slate-100">
            {specs.map(({ icon: Icon, label, value }) => (
              <div key={label} className="flex items-center gap-3 py-3 text-sm">
                <Icon className="size-4 text-slate-400 shrink-0" />
                <dt className="w-28 text-slate-500 shrink-0">{label}</dt>
                <dd className="font-medium text-slate-900 min-w-0 break-words">{value}</dd>
              </div>
            ))}
          </dl>

          {p.description && (
            <div className="mt-6">
              <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500 font-sans">Description</h2>
              <p className="mt-2 text-[15px] leading-relaxed text-slate-700 whitespace-pre-line">{p.description}</p>
            </div>
          )}

          <div className="mt-8 flex flex-col sm:flex-row gap-2">
            {settings.whatsappNumber && (
              <a href={whatsappUrl(inquiryMessage(p, url, catalogue.client), settings.whatsappNumber)} target="_blank" rel="noreferrer" className="btn btn-whatsapp h-12 px-6 flex-1">
                <MessageCircle className="size-5" /> Inquire on WhatsApp
              </a>
            )}
            {settings.phone && <a href={`tel:${settings.phone}`} className="btn btn-dark h-12 px-6"><Phone className="size-4" /> Call</a>}
            <button className="btn btn-secondary h-12 px-6" onClick={async () => (await copyText(url)) && toast.success('Link copied')}><Copy className="size-4" /> Copy link</button>
          </div>
        </div>
      </div>

      {related.length > 0 && (
        <section className="mt-16">
          <h2 className="text-lg sm:text-xl font-bold mb-5">More from {p.category?.name}</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-5">{related.map((r) => <ProductCard key={r.slug} product={r} />)}</div>
        </section>
      )}
    </div>
  );
}
