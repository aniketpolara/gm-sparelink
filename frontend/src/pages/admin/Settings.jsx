import { useEffect, useState } from 'react';
import { CircleCheck, KeyRound, Loader2, Save, TriangleAlert } from 'lucide-react';
import { authApi, settingsApi } from '../../services/api';
import { useAsync } from '../../hooks/useAsync';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { ErrorBox, PageHeader, PageLoader } from '../../components/ui';

const FIELDS = [
  { k: 'businessName', label: 'Business name', max: 100 },
  { k: 'tagline', label: 'Tagline', max: 160, hint: 'Shown on the catalogue home page.' },
  { k: 'whatsappNumber', label: 'WhatsApp number', max: 20, type: 'tel', hint: 'With country code, e.g. +91 98765 43210. Enables "Inquire on WhatsApp" buttons.' },
  { k: 'phone', label: 'Phone', max: 20, type: 'tel' },
  { k: 'email', label: 'Email', max: 120, type: 'email' },
  { k: 'siteUrl', label: 'Website URL', max: 200, type: 'url', hint: 'Used to build share links, e.g. https://gmsparelink.com. Leave empty to use the current address.' },
  { k: 'address', label: 'Address', max: 300, textarea: true, full: true },
];

export default function Settings() {
  const toast = useToast();
  const { user, setToken } = useAuth();
  const { data, error, loading, reload } = useAsync(() => settingsApi.get(), []);
  const [form, setForm] = useState(null);
  const [busy, setBusy] = useState(false);
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [pwBusy, setPwBusy] = useState(false);
  const [cloudTest, setCloudTest] = useState(null);

  const testCloudinary = async () => {
    setCloudTest('testing');
    try {
      setCloudTest(await settingsApi.testCloudinary());
    } catch (err) {
      setCloudTest({ ok: false, message: err.message });
    }
  };

  useEffect(() => { if (data) setForm(data.settings); }, [data]);

  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await settingsApi.update(form);
      setForm(res.settings);
      toast.success('Settings saved');
    } catch (err) {
      toast.error(err.details ? Object.values(err.details).join(', ') : err.message);
    } finally {
      setBusy(false);
    }
  };

  const changePw = async (e) => {
    e.preventDefault();
    if (pw.newPassword.length < 8) return toast.error('New password must be at least 8 characters');
    if (pw.newPassword !== pw.confirm) return toast.error('Passwords do not match');
    setPwBusy(true);
    try {
      const res = await authApi.changePassword({ currentPassword: pw.currentPassword, newPassword: pw.newPassword });
      setToken(res.token);
      setPw({ currentPassword: '', newPassword: '', confirm: '' });
      toast.success('Password updated');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setPwBusy(false);
    }
  };

  if (loading && !data) return <PageLoader />;
  if (error) return <ErrorBox error={error} onRetry={reload} />;
  if (!form) return null;

  return (
    <>
      <PageHeader title="Settings" description="Business details shown on your catalogue, and account security." />
      <div className="grid lg:grid-cols-3 gap-6">
        <form onSubmit={save} className="card p-5 sm:p-6 lg:col-span-2">
          <h2 className="text-sm font-bold mb-4">Business profile</h2>
          <div className="grid sm:grid-cols-2 gap-4">
            {FIELDS.map(({ k, label, max, type = 'text', hint, textarea, full }) => (
              <div key={k} className={full ? 'sm:col-span-2' : ''}>
                <label className="label" htmlFor={k}>{label}</label>
                {textarea
                  ? <textarea id={k} rows={3} className="input" maxLength={max} value={form[k] || ''} onChange={(e) => setForm({ ...form, [k]: e.target.value })} />
                  : <input id={k} type={type} className="input" maxLength={max} value={form[k] || ''} onChange={(e) => setForm({ ...form, [k]: e.target.value })} />}
                {hint && <p className="hint">{hint}</p>}
              </div>
            ))}
          </div>
          <div className="mt-6 flex justify-end">
            <button className="btn btn-primary" disabled={busy}>{busy ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />} Save settings</button>
          </div>
        </form>

        <div className="space-y-6">
          <form onSubmit={changePw} className="card p-5 sm:p-6">
            <h2 className="text-sm font-bold mb-1 flex items-center gap-2"><KeyRound className="size-4" /> Change password</h2>
            <p className="text-xs text-slate-500 mb-4">Signed in as {user?.email}</p>
            <div className="space-y-3">
              <input type="password" autoComplete="current-password" className="input" placeholder="Current password" value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} required />
              <input type="password" autoComplete="new-password" className="input" placeholder="New password (min 8 chars)" value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} required />
              <input type="password" autoComplete="new-password" className="input" placeholder="Confirm new password" value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} required />
            </div>
            <button className="btn btn-dark w-full mt-4" disabled={pwBusy}>{pwBusy && <Loader2 className="size-4 animate-spin" />} Update password</button>
          </form>

          <div className="card p-5 sm:p-6">
            <h2 className="text-sm font-bold mb-3">Image storage (Cloudinary)</h2>
            {data.cloudinaryEnabled ? (
              <>
                <p className="flex items-center gap-2 text-sm text-slate-600"><CircleCheck className="size-4 text-emerald-600" /> Credentials set</p>
                <button className="btn btn-secondary btn-sm w-full mt-3" onClick={testCloudinary} disabled={cloudTest === 'testing'}>
                  {cloudTest === 'testing' && <Loader2 className="size-3.5 animate-spin" />} Test connection
                </button>
                {cloudTest && cloudTest !== 'testing' && (
                  <p className={`mt-2 flex items-start gap-2 text-sm ${cloudTest.ok ? 'text-emerald-700' : 'text-red-600'}`}>
                    {cloudTest.ok ? <CircleCheck className="size-4 mt-0.5 shrink-0" /> : <TriangleAlert className="size-4 mt-0.5 shrink-0" />} {cloudTest.message}
                  </p>
                )}
              </>
            ) : (
              <p className="flex items-start gap-2 text-sm text-amber-700">
                <TriangleAlert className="size-4 mt-0.5 shrink-0" />
                <span>Image uploads are off. Missing on the server: <b>{data.cloudinaryMissing?.join(', ')}</b>. Add it to the backend .env and restart.</span>
              </p>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
