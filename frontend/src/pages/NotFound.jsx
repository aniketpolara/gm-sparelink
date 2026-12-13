import { Link } from 'react-router';
import { Logo } from '../components/ui';
import { useTitle } from '../hooks/useAsync';
import { useCatalogue } from '../layouts/CatalogueLayout';

export default function NotFound({ embedded }) {
  const ctx = useCatalogue();
  useTitle('Page not found');
  return (
    <div className={`flex flex-col items-center justify-center text-center px-6 ${embedded ? 'py-24' : 'min-h-dvh bg-white'}`}>
      {!embedded && <Logo size={44} />}
      <p className="mt-10 text-7xl font-extrabold font-display text-brand-gradient">404</p>
      <h1 className="mt-4 text-xl font-bold">Page not found</h1>
      <p className="mt-2 text-sm text-slate-500 max-w-sm">The page you're looking for doesn't exist or may have been removed.</p>
      <Link to={ctx?.base || '/catalogue'} className="btn btn-primary mt-6">Back to catalogue</Link>
    </div>
  );
}
