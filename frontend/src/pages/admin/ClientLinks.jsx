import { useState } from 'react';
import { Search } from 'lucide-react';
import { clientLinkApi } from '../../services/api';
import { useAsync, useDebounce } from '../../hooks/useAsync';
import { ErrorBox, Modal, PageHeader } from '../../components/ui';
import { ClientLinkForm, ClientLinksTable, NewLinkButton, useShareContext } from '../../components/ClientLinks';

export default function ClientLinks() {
  const share = useShareContext();
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const dq = useDebounce(q);
  const { data, error, loading, reload } = useAsync(() => clientLinkApi.list({ q: dq, status }), [dq, status]);
  const [creating, setCreating] = useState(false);

  return (
    <>
      <PageHeader title="Client Links" description="Private catalogue links. Revoke any link instantly." actions={<NewLinkButton onClick={() => setCreating(true)} />} />
      <div className="card">
        <div className="flex flex-col sm:flex-row gap-3 p-4 border-b border-slate-100">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-slate-400" />
            <input className="input pl-9" placeholder="Search client, company, phone…" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <select className="input sm:w-44" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">All links</option><option value="active">Active</option><option value="inactive">Revoked</option><option value="expired">Expired</option>
          </select>
        </div>
        {error ? <div className="p-4"><ErrorBox error={error} onRetry={reload} /></div> : (
          <ClientLinksTable links={data?.links} loading={loading} onChanged={reload} share={share} emptyAction={!dq && !status && <NewLinkButton onClick={() => setCreating(true)} />} />
        )}
      </div>
      <Modal open={creating} onClose={() => setCreating(false)} title="New client link">
        <ClientLinkForm compact onCancel={() => setCreating(false)} onSaved={() => { setCreating(false); reload(); }} />
      </Modal>
    </>
  );
}
