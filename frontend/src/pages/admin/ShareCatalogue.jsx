import { useState } from 'react';
import { Link } from 'react-router';
import { CheckCircle2, ExternalLink, EyeOff, Globe, Lock, MessageCircle } from 'lucide-react';
import { clientLinkApi } from '../../services/api';
import { useAsync } from '../../hooks/useAsync';
import { PageHeader } from '../../components/ui';
import { ClientLinkForm, ClientLinksTable, CopyButton, useShareContext } from '../../components/ClientLinks';
import { clientCatalogueUrl, clientShareMessage, publicCatalogueUrl, publicShareMessage, whatsappUrl } from '../../utils/share';

export default function ShareCatalogue() {
  const share = useShareContext();
  const links = useAsync(() => clientLinkApi.list(), []);
  const [created, setCreated] = useState(null);
  const publicUrl = publicCatalogueUrl(share.origin);

  return (
    <>
      <PageHeader title="Share Catalogue" description="Share the public catalogue, or generate private priced links for individual clients." />

      <div className="grid lg:grid-cols-5 gap-6">
        <section className="card p-5 sm:p-6 lg:col-span-2 flex flex-col">
          <div className="flex items-center gap-3">
            <div className="size-10 rounded-lg bg-slate-900 text-white flex items-center justify-center"><Globe className="size-5" /></div>
            <div>
              <h2 className="text-base font-bold">Public catalogue</h2>
              <p className="text-xs text-slate-500">Anyone with the link · no login</p>
            </div>
          </div>
          <div className="mt-5 flex items-center gap-2 rounded-lg bg-slate-50 border border-slate-200 px-3 py-2.5">
            <span className="flex-1 text-sm font-mono text-slate-700 truncate">{publicUrl}</span>
            <a href={publicUrl} target="_blank" rel="noreferrer" className="text-slate-400 hover:text-slate-700" aria-label="Open"><ExternalLink className="size-4" /></a>
          </div>
          <div className="mt-3 flex items-start gap-2 text-xs text-slate-500"><EyeOff className="size-3.5 mt-0.5 shrink-0" /> Rates are always hidden on this link, whatever each product's setting.</div>
          <div className="mt-auto pt-5 grid grid-cols-2 gap-2">
            <CopyButton text={publicUrl} label="Copy link" className="btn btn-secondary" />
            <a href={whatsappUrl(publicShareMessage(publicUrl, share.business))} target="_blank" rel="noreferrer" className="btn btn-whatsapp"><MessageCircle className="size-4" /> WhatsApp</a>
          </div>
        </section>

        <section className="card p-5 sm:p-6 lg:col-span-3">
          <div className="flex items-center gap-3 mb-5">
            <div className="size-10 rounded-lg bg-brand-gradient text-white flex items-center justify-center"><Lock className="size-5" /></div>
            <div>
              <h2 className="text-base font-bold">Private client link</h2>
              <p className="text-xs text-slate-500">Unique secure link · prices optional</p>
            </div>
          </div>
          {created ? (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4">
              <p className="flex items-center gap-2 text-sm font-semibold text-emerald-800"><CheckCircle2 className="size-4" /> Link ready for {created.clientName}</p>
              <div className="mt-3 rounded-lg bg-white border border-emerald-100 px-3 py-2.5 text-sm font-mono text-slate-700 break-all">{clientCatalogueUrl(share.origin, created.token)}</div>
              <div className="mt-3 grid grid-cols-2 sm:flex gap-2">
                <CopyButton text={clientCatalogueUrl(share.origin, created.token)} label="Copy link" className="btn btn-secondary" />
                <a href={whatsappUrl(clientShareMessage(clientCatalogueUrl(share.origin, created.token), created.clientName, share.business), created.contactNumber)} target="_blank" rel="noreferrer" className="btn btn-whatsapp"><MessageCircle className="size-4" /> WhatsApp</a>
                <button className="btn btn-ghost col-span-2 sm:ml-auto" onClick={() => setCreated(null)}>Create another</button>
              </div>
            </div>
          ) : (
            <ClientLinkForm onSaved={(l) => { setCreated(l); links.reload(); }} />
          )}
        </section>
      </div>

      <section className="card mt-6">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          <h2 className="text-sm font-bold">Existing client links</h2>
          <Link to="/admin/client-links" className="text-sm font-medium text-brand-600 hover:text-brand-700">Manage all</Link>
        </div>
        <ClientLinksTable links={links.data?.links.slice(0, 8)} loading={links.loading} onChanged={links.reload} share={share} />
      </section>
    </>
  );
}
