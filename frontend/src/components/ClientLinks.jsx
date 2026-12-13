import { useState } from 'react';
import { Ban, Building2, Calendar, Check, Copy, Eye, EyeOff, Link2, Loader2, MessageCircle, Pencil, Phone, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { clientLinkApi, settingsApi } from '../services/api';
import { useAsync } from '../hooks/useAsync';
import { useToast } from '../context/ToastContext';
import { ConfirmDialog, EmptyState, Modal, PageLoader, StatusBadge, Toggle } from './ui';
import { formatDate, toDateInput } from '../utils/format';
import { clientCatalogueUrl, clientShareMessage, copyText, linkStatus, siteOrigin, whatsappUrl } from '../utils/share';

/** Site origin + business name used when building share URLs/messages. */
export function useShareContext() {
  const { data } = useAsync(() => settingsApi.get(), []);
  return { origin: siteOrigin(data?.settings?.siteUrl), business: data?.settings?.businessName || 'GM SPARE LINK' };
}

export function CopyButton({ text, label = 'Copy', className = 'btn btn-secondary btn-sm' }) {
  const [done, setDone] = useState(false);
  const toast = useToast();
  const copy = async () => {
    if (await copyText(text)) {
      setDone(true);
      setTimeout(() => setDone(false), 1500);
    } else toast.error('Could not copy. Please copy the link manually.');
  };
  return (
    <button type="button" onClick={copy} className={className} title="Copy link">
      {done ? <Check className="size-3.5 text-emerald-600" /> : <Copy className="size-3.5" />} {label && (done ? 'Copied' : label)}
    </button>
  );
}

const EMPTY = { clientName: '', companyName: '', contactNumber: '', showPrices: true, expiresAt: '', isActive: true };

/** Create/edit form. Rendered inline (Share page) or inside a modal (edit). */
export function ClientLinkForm({ link, onSaved, onCancel, compact }) {
  const toast = useToast();
  const [form, setForm] = useState(link ? { ...link, expiresAt: toDateInput(link.expiresAt) } : EMPTY);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const set = (k) => (v) => { setForm((f) => ({ ...f, [k]: v })); setErrors((e) => ({ ...e, [k]: undefined })); };
  const today = toDateInput(new Date(Date.now() + 86400000));

  const submit = async (e) => {
    e.preventDefault();
    if (!form.clientName.trim()) return setErrors({ clientName: 'Client name is required' });
    if (form.contactNumber && !/^[+\d\s()-]{6,20}$/.test(form.contactNumber)) return setErrors({ contactNumber: 'Enter a valid phone number' });
    setBusy(true);
    try {
      // Expire at the end of the chosen day (local time).
      const body = { ...form, expiresAt: form.expiresAt ? new Date(`${form.expiresAt}T23:59:59`).toISOString() : null };
      const res = link ? await clientLinkApi.update(link._id, body) : await clientLinkApi.create(body);
      toast.success(link ? 'Client link updated' : 'Client link generated');
      if (!link) setForm(EMPTY);
      onSaved?.(res.link);
    } catch (err) {
      setErrors(err.details || {});
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form id="client-link-form" onSubmit={submit} noValidate>
      <div className={`grid gap-4 ${compact ? '' : 'sm:grid-cols-2'}`}>
        <div>
          <label className="label" htmlFor="cl-name">Client name *</label>
          <input id="cl-name" className="input" value={form.clientName} onChange={(e) => set('clientName')(e.target.value)} maxLength={100} placeholder="e.g. Rajesh Kumar" />
          {errors.clientName && <p className="field-error">{errors.clientName}</p>}
        </div>
        <div>
          <label className="label" htmlFor="cl-company">Company name</label>
          <input id="cl-company" className="input" value={form.companyName} onChange={(e) => set('companyName')(e.target.value)} maxLength={120} placeholder="Optional" />
        </div>
        <div>
          <label className="label" htmlFor="cl-phone">Contact number</label>
          <input id="cl-phone" type="tel" inputMode="tel" className="input" value={form.contactNumber} onChange={(e) => set('contactNumber')(e.target.value)} maxLength={20} placeholder="Optional, used for WhatsApp share" />
          {errors.contactNumber && <p className="field-error">{errors.contactNumber}</p>}
        </div>
        <div>
          <label className="label" htmlFor="cl-exp">Expiry date</label>
          <input id="cl-exp" type="date" className="input" min={today} value={form.expiresAt} onChange={(e) => set('expiresAt')(e.target.value)} />
          <p className="hint">Leave empty for a link that never expires.</p>
          {errors.expiresAt && <p className="field-error">{errors.expiresAt}</p>}
        </div>
        <div className={`flex items-center justify-between gap-3 rounded-lg border border-slate-200 px-3 py-2.5 ${compact ? '' : 'sm:col-span-2'}`}>
          <div>
            <p className="text-sm font-medium text-slate-800 flex items-center gap-2">{form.showPrices ? <Eye className="size-4 text-brand-600" /> : <EyeOff className="size-4 text-slate-400" />} Show prices on this link</p>
            <p className="text-xs text-slate-500 mt-0.5">Only products with their own "Show price" turned on will display a rate.</p>
          </div>
          <Toggle checked={form.showPrices} onChange={set('showPrices')} label="Show prices on this link" />
        </div>
        {link && (
          <div className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 px-3 py-2.5">
            <p className="text-sm font-medium text-slate-800">Link active</p>
            <Toggle checked={form.isActive} onChange={set('isActive')} label="Link active" />
          </div>
        )}
      </div>
      {!link && (
        <div className="mt-5 flex justify-end gap-2">
          {onCancel && <button type="button" className="btn btn-secondary" onClick={onCancel}>Cancel</button>}
          <button className="btn btn-primary w-full sm:w-auto" disabled={busy}>{busy ? <Loader2 className="size-4 animate-spin" /> : <Link2 className="size-4" />} Generate link</button>
        </div>
      )}
      {link && (
        <div className="mt-6 flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
          <button type="button" className="btn btn-secondary" onClick={onCancel}>Cancel</button>
          <button className="btn btn-primary" disabled={busy}>{busy && <Loader2 className="size-4 animate-spin" />} Save changes</button>
        </div>
      )}
    </form>
  );
}

/** Table of client links with copy / WhatsApp / edit / revoke / delete. */
export function ClientLinksTable({ links, loading, onChanged, share, emptyAction }) {
  const toast = useToast();
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [busyId, setBusyId] = useState(null);

  const toggleActive = async (l) => {
    setBusyId(l._id);
    try {
      await clientLinkApi.setStatus(l._id, !l.isActive);
      toast.success(l.isActive ? `Link for ${l.clientName} revoked` : `Link for ${l.clientName} re-activated`);
      onChanged();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusyId(null);
    }
  };

  const remove = async () => {
    setBusyId('delete');
    try {
      await clientLinkApi.remove(deleting._id);
      toast.success('Link deleted');
      setDeleting(null);
      onChanged();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusyId(null);
    }
  };

  if (loading && !links) return <PageLoader />;
  if (!links?.length) return <EmptyState icon={Link2} title="No client links" message="Generate a private link to share a priced catalogue with a specific client." action={emptyAction} />;

  const urlOf = (l) => clientCatalogueUrl(share.origin, l.token);
  const waOf = (l) => whatsappUrl(clientShareMessage(urlOf(l), l.clientName, share.business), l.contactNumber);

  const Actions = ({ l }) => (
    <div className="flex items-center gap-0.5">
      <CopyButton text={urlOf(l)} label="" className="icon-btn" />
      <a href={waOf(l)} target="_blank" rel="noreferrer" className="icon-btn hover:text-[#25D366]" title="Share on WhatsApp"><MessageCircle className="size-4" /></a>
      <button className="icon-btn" onClick={() => setEditing(l)} title="Edit"><Pencil className="size-4" /></button>
      <button className={`icon-btn ${l.isActive ? 'hover:text-amber-600 hover:bg-amber-50' : 'hover:text-emerald-600 hover:bg-emerald-50'}`} disabled={busyId === l._id} onClick={() => toggleActive(l)} title={l.isActive ? 'Revoke' : 'Re-activate'}>
        {busyId === l._id ? <Loader2 className="size-4 animate-spin" /> : l.isActive ? <Ban className="size-4" /> : <RotateCcw className="size-4" />}
      </button>
      <button className="icon-btn hover:text-red-600 hover:bg-red-50" onClick={() => setDeleting(l)} title="Delete"><Trash2 className="size-4" /></button>
    </div>
  );

  return (
    <>
      <div className="hidden lg:block overflow-x-auto">
        <table className="w-full">
          <thead className="bg-slate-50/70 border-b border-slate-100">
            <tr>
              <th className="th">Client</th><th className="th">Link</th><th className="th">Prices</th><th className="th">Created</th><th className="th">Expires</th><th className="th">Status</th><th className="th text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {links.map((l) => (
              <tr key={l._id} className="hover:bg-slate-50/60">
                <td className="td">
                  <p className="font-semibold text-slate-900">{l.clientName}</p>
                  <p className="text-xs text-slate-500">{[l.companyName, l.contactNumber].filter(Boolean).join(' · ') || '—'}</p>
                </td>
                <td className="td max-w-[220px]"><a href={urlOf(l)} target="_blank" rel="noreferrer" className="text-xs font-mono text-slate-500 hover:text-brand-600 truncate block">…/client/{l.token.slice(0, 10)}…</a></td>
                <td className="td">{l.showPrices ? <span className="badge badge-brand"><Eye className="size-3" />Visible</span> : <span className="badge badge-gray"><EyeOff className="size-3" />Hidden</span>}</td>
                <td className="td text-slate-600 whitespace-nowrap">{formatDate(l.createdAt)}</td>
                <td className="td text-slate-600 whitespace-nowrap">{l.expiresAt ? formatDate(l.expiresAt) : 'Never'}</td>
                <td className="td"><StatusBadge status={linkStatus(l)} /></td>
                <td className="td"><div className="flex justify-end"><Actions l={l} /></div></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ul className="lg:hidden divide-y divide-slate-100">
        {links.map((l) => (
          <li key={l._id} className="p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-semibold text-slate-900 truncate">{l.clientName}</p>
                <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-xs text-slate-500">
                  {l.companyName && <span className="inline-flex items-center gap-1"><Building2 className="size-3" />{l.companyName}</span>}
                  {l.contactNumber && <span className="inline-flex items-center gap-1"><Phone className="size-3" />{l.contactNumber}</span>}
                  <span className="inline-flex items-center gap-1"><Calendar className="size-3" />{l.expiresAt ? `Expires ${formatDate(l.expiresAt)}` : 'No expiry'}</span>
                </div>
              </div>
              <StatusBadge status={linkStatus(l)} />
            </div>
            <div className="mt-3 flex items-center justify-between">
              {l.showPrices ? <span className="badge badge-brand"><Eye className="size-3" />Prices visible</span> : <span className="badge badge-gray"><EyeOff className="size-3" />Prices hidden</span>}
              <Actions l={l} />
            </div>
          </li>
        ))}
      </ul>

      <Modal open={!!editing} onClose={() => setEditing(null)} title="Edit client link">
        {editing && <ClientLinkForm link={editing} compact onCancel={() => setEditing(null)} onSaved={() => { setEditing(null); onChanged(); }} />}
      </Modal>
      <ConfirmDialog open={!!deleting} title="Delete client link?" message={`The link for ${deleting?.clientName} will stop working immediately and be removed permanently. To pause it instead, use Revoke.`} busy={busyId === 'delete'} onConfirm={remove} onCancel={() => setDeleting(null)} />
    </>
  );
}

export const NewLinkButton = ({ onClick }) => <button className="btn btn-primary" onClick={onClick}><Plus className="size-4" /> New client link</button>;
