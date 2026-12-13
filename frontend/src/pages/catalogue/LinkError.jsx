import { Link } from 'react-router';
import { Clock, Link2Off, Lock } from 'lucide-react';
import { Logo } from '../../components/ui';

export default function LinkError({ error, type, onRetry }) {
  const status = error?.status;
  const content =
    status === 410 ? { icon: Clock, title: 'This link is no longer active', message: error.message }
    : status === 404 && type === 'client' ? { icon: Link2Off, title: 'Catalogue link not found', message: 'Please check the link you were sent, or contact us for a new one.' }
    : status === 401 || status === 403 ? { icon: Lock, title: 'Admin login required', message: 'Previews are only available to signed-in admins.', action: <Link to="/admin/login" className="btn btn-primary">Sign in</Link> }
    : { icon: Link2Off, title: 'Unable to load the catalogue', message: error?.message, action: onRetry && <button onClick={onRetry} className="btn btn-primary">Try again</button> };
  const Icon = content.icon;
  return (
    <div className="min-h-dvh flex flex-col items-center justify-center p-6 text-center bg-white">
      <Logo size={44} />
      <div className="mt-10 size-14 rounded-2xl bg-slate-100 text-slate-500 flex items-center justify-center"><Icon className="size-7" /></div>
      <h1 className="mt-5 text-xl font-bold">{content.title}</h1>
      <p className="mt-2 text-sm text-slate-500 max-w-sm">{content.message}</p>
      <div className="mt-6 flex gap-2">
        {content.action}
        {type === 'client' && <Link to="/catalogue" className="btn btn-secondary">View public catalogue</Link>}
      </div>
    </div>
  );
}
