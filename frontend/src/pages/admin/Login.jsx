import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router';
import { Eye, EyeOff, Loader2, Lock } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { Logo } from '../../components/ui';

export default function Login() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  if (user) return <Navigate to={location.state?.from || '/admin'} replace />;

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await login(form.email.trim(), form.password);
      navigate(location.state?.from || '/admin', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-dvh grid lg:grid-cols-2 bg-white">
      <div className="hidden lg:flex relative overflow-hidden bg-slate-950 p-12 flex-col justify-between">
        <div className="absolute -top-40 -right-40 size-[480px] rounded-full bg-brand-gradient opacity-20 blur-3xl" />
        <div className="absolute bottom-0 left-0 right-0 h-px bg-brand-gradient opacity-60" />
        <Logo size={44} light sub="Catalogue Management" />
        <div className="relative max-w-md">
          <h2 className="text-3xl font-bold text-white leading-tight">Your catalogue, under control.</h2>
          <p className="mt-4 text-slate-400 leading-relaxed">Manage products, control exactly who sees prices, and share public or private catalogues with your clients in seconds.</p>
        </div>
        <p className="relative text-xs text-slate-500">© {new Date().getFullYear()} GM SPARELINK</p>
      </div>

      <div className="flex items-center justify-center p-6 sm:p-12">
        <form onSubmit={submit} className="w-full max-w-sm">
          <div className="lg:hidden mb-10 flex justify-center"><Logo size={44} sub="Catalogue Admin" /></div>
          <h1 className="text-2xl font-bold">Sign in</h1>
          <p className="mt-1.5 text-sm text-slate-500">Enter your admin credentials to continue.</p>

          {error && <div className="mt-6 rounded-lg bg-red-50 border border-red-100 px-3 py-2.5 text-sm text-red-700">{error}</div>}

          <div className="mt-6 space-y-4">
            <div>
              <label className="label" htmlFor="email">Email</label>
              <input id="email" type="email" autoComplete="username" required className="input h-11" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </div>
            <div>
              <label className="label" htmlFor="password">Password</label>
              <div className="relative">
                <input id="password" type={show ? 'text' : 'password'} autoComplete="current-password" required className="input h-11 pr-11" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
                <button type="button" onClick={() => setShow(!show)} className="absolute inset-y-0 right-0 px-3 text-slate-400 hover:text-slate-600" aria-label={show ? 'Hide password' : 'Show password'}>
                  {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
            </div>
          </div>
          <button className="btn btn-primary w-full h-11 mt-6" disabled={busy}>
            {busy ? <Loader2 className="size-4 animate-spin" /> : <Lock className="size-4" />} Sign in
          </button>
        </form>
      </div>
    </div>
  );
}
