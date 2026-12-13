import { Link } from 'react-router';
import { ArrowRight, MessageCircle } from 'lucide-react';
import { useCatalogue } from '../layouts/CatalogueLayout';
import { Thumb } from './ui';
import { formatPrice } from '../utils/format';
import { whatsappUrl } from '../utils/share';

export const inquiryMessage = (p, url, client) =>
  `Hello, I'd like to inquire about:\n*${p.name}*${p.sku ? ` (SKU: ${p.sku})` : ''}${client ? `\nClient: ${client.name}${client.company ? `, ${client.company}` : ''}` : ''}\n${url}`;

export default function ProductCard({ product: p }) {
  const { base, settings, catalogue } = useCatalogue();
  const href = `${base}/product/${p.slug}`;
  return (
    <article className="group relative flex flex-col bg-white rounded-xl border border-slate-200/80 overflow-hidden transition hover:border-slate-300 hover:shadow-lift">
      <Link to={href} className="relative block aspect-square bg-white border-b border-slate-100" tabIndex={-1}>
        <Thumb src={p.image?.url} alt={p.name} className="absolute inset-0 size-full !object-contain p-3 transition-transform duration-300 group-hover:scale-[1.03]" />
        <div className="absolute top-2 left-2 flex flex-wrap gap-1">
          {p.quality && <span className="rounded-md bg-slate-900/85 text-white text-[10px] sm:text-[11px] font-semibold px-1.5 py-0.5 uppercase tracking-wide">{p.quality}</span>}
          {p.draft && <span className="rounded-md bg-amber-400 text-amber-950 text-[10px] font-bold px-1.5 py-0.5 uppercase">Draft</span>}
        </div>
      </Link>
      <div className="flex-1 flex flex-col p-3 sm:p-4">
        {p.category && <p className="text-[10px] sm:text-[11px] font-semibold uppercase tracking-wider text-brand-600 truncate">{p.category.name}</p>}
        <h3 className="mt-1 font-sans text-sm sm:text-[15px] font-semibold leading-snug text-slate-900 line-clamp-2">
          <Link to={href} className="hover:text-brand-700 after:absolute after:inset-0 after:content-['']">{p.name}</Link>
        </h3>
        {p.description && <p className="hidden sm:block mt-1.5 text-xs text-slate-500 leading-relaxed line-clamp-2">{p.description}</p>}
        {p.sku && <p className="mt-1.5 text-[11px] font-mono text-slate-400 truncate">{p.sku}</p>}
        <div className="mt-auto pt-3 flex items-end justify-between gap-2">
          {'price' in p ? (
            <div>
              <p className="text-[10px] uppercase tracking-wide text-slate-400 font-medium">Rate</p>
              <p className="text-base sm:text-lg font-bold font-display text-slate-900 tabular-nums">{formatPrice(p.price)}</p>
            </div>
          ) : (
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700 group-hover:text-brand-600 whitespace-nowrap"><span className="hidden sm:inline">View </span>Details <ArrowRight className="size-3.5" /></span>
          )}
          {settings.whatsappNumber && (
            <a
              href={whatsappUrl(inquiryMessage(p, window.location.origin + href, catalogue.client), settings.whatsappNumber)}
              target="_blank"
              rel="noreferrer"
              className="relative z-10 shrink-0 size-9 rounded-full bg-[#25D366]/10 text-[#128C4B] hover:bg-[#25D366] hover:text-white flex items-center justify-center transition-colors"
              aria-label={`Inquire about ${p.name} on WhatsApp`}
            >
              <MessageCircle className="size-4" />
            </a>
          )}
        </div>
      </div>
    </article>
  );
}

export const ProductCardSkeleton = () => (
  <div className="rounded-xl border border-slate-200/80 overflow-hidden animate-pulse">
    <div className="aspect-square bg-slate-100" />
    <div className="p-4 space-y-2"><div className="h-2.5 w-1/3 bg-slate-100 rounded" /><div className="h-3.5 w-4/5 bg-slate-100 rounded" /><div className="h-3 w-2/3 bg-slate-100 rounded" /></div>
  </div>
);
