import { useRef, useState } from 'react';
import { Link, NavLink } from 'react-router';
import { ArrowRight, ChevronDown, FolderTree } from 'lucide-react';
import ProductGrid from '../../components/ProductGrid';
import { useCatalogue } from '../../layouts/CatalogueLayout';
import { useTitle } from '../../hooks/useAsync';
import { EmptyState, Thumb } from '../../components/ui';
import { cn } from '../../utils/format';

export function CategoryTile({ category: c }) {
  const { base } = useCatalogue();
  return (
    <Link to={`${base}/category/${c.slug}`} className="group block rounded-xl border border-slate-200/80 bg-white overflow-hidden hover:border-slate-300 hover:shadow-lift transition">
      <div className="aspect-[4/3] bg-slate-50 overflow-hidden"><Thumb src={c.image?.url} alt={c.name} className="size-full transition-transform duration-300 group-hover:scale-105" /></div>
      <div className="p-3 sm:p-4">
        <h3 className="font-sans text-sm sm:text-base font-semibold text-slate-900 truncate group-hover:text-brand-700">{c.name}</h3>
        <p className="text-xs text-slate-500 mt-0.5">{c.productCount} product{c.productCount === 1 ? '' : 's'}</p>
      </div>
    </Link>
  );
}

/** Horizontally scrollable category filter used above product grids. */
export function CategoryChips({ active }) {
  const { base, categories } = useCatalogue();
  const chip = (isActive) => cn('shrink-0 rounded-full px-4 h-9 inline-flex items-center text-sm font-medium border transition', isActive ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300 hover:text-slate-900');
  return (
    <div className="flex gap-2 overflow-x-auto scrollbar-none -mx-4 px-4 sm:mx-0 sm:px-0 mb-6">
      <Link to={base} className={chip(!active)}>All</Link>
      {categories.map((c) => <NavLink key={c.slug} to={`${base}/category/${c.slug}`} className={chip(active === c.slug)}>{c.name}</NavLink>)}
    </div>
  );
}

export default function Categories() {
  const { categories } = useCatalogue();
  useTitle('Categories');
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10">
      <h1 className="text-2xl font-bold">Categories</h1>
      <p className="mt-1 text-sm text-slate-500">Browse our range by category.</p>
      {categories.length ? (
        <div className="mt-6 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5">
          {categories.map((c) => <CategoryTile key={c.slug} category={c} />)}
        </div>
      ) : <EmptyState icon={FolderTree} title="No categories yet" message="Please check back soon." />}
    </div>
  );
}

/** Mobile category list: tap a row to expand its products inline (one open at a time). */
export function CategoryAccordion() {
  const { base, categories } = useCatalogue();
  const [open, setOpen] = useState(null);
  const rows = useRef({});

  const toggle = (slug) => {
    const next = open === slug ? null : slug;
    setOpen(next);
    // Keep the tapped row at the top so its products are visible right below it.
    if (next) requestAnimationFrame(() => rows.current[slug]?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  };

  if (!categories.length) return <EmptyState icon={FolderTree} title="No categories yet" message="Please check back soon." />;

  return (
    <ul className="rounded-xl border border-slate-200/80 bg-white divide-y divide-slate-100 overflow-hidden">
      {categories.map((c) => {
        const isOpen = open === c.slug;
        return (
          <li key={c.slug} ref={(el) => (rows.current[c.slug] = el)} className="scroll-mt-20">
            <button
              type="button"
              onClick={() => toggle(c.slug)}
              aria-expanded={isOpen}
              aria-controls={`cat-${c.slug}`}
              className={cn('w-full flex items-center gap-3 px-3 py-3 text-left transition-colors', isOpen ? 'bg-brand-50/60' : 'active:bg-slate-50')}
            >
              <Thumb src={c.image?.url} alt="" className="size-12 rounded-lg shrink-0" />
              <span className="min-w-0 flex-1">
                <span className={cn('block text-[15px] font-semibold truncate', isOpen ? 'text-brand-700' : 'text-slate-900')}>{c.name}</span>
                <span className="block text-xs text-slate-500 mt-0.5">{c.productCount} product{c.productCount === 1 ? '' : 's'}</span>
              </span>
              <span className={cn('size-8 shrink-0 rounded-full flex items-center justify-center transition-colors', isOpen ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-500')}>
                <ChevronDown className={cn('size-4 transition-transform duration-200', isOpen && 'rotate-180')} />
              </span>
            </button>
            {isOpen && (
              <div id={`cat-${c.slug}`} className="px-3 pt-1 pb-4 bg-slate-50/60 border-t border-slate-100">
                {c.productCount > 0 ? (
                  <div className="pt-3"><ProductGrid params={{ category: c.slug }} /></div>
                ) : (
                  <p className="py-6 text-center text-sm text-slate-500">No products in this category yet.</p>
                )}
                <Link to={`${base}/category/${c.slug}`} className="mt-4 flex items-center justify-center gap-1 text-sm font-semibold text-brand-600">
                  Open {c.name} <ArrowRight className="size-4" />
                </Link>
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
