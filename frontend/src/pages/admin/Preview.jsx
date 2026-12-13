import { useEffect, useRef, useState } from 'react';
import { ExternalLink, Eye, EyeOff, Globe, Lock, Monitor, RefreshCw, Smartphone, Tablet } from 'lucide-react';
import { PageHeader } from '../../components/ui';
import { cn } from '../../utils/format';

const DEVICES = [
  { id: 'desktop', label: 'Desktop', icon: Monitor, width: 1280 },
  { id: 'tablet', label: 'Tablet', icon: Tablet, width: 768 },
  { id: 'mobile', label: 'Mobile', icon: Smartphone, width: 360 },
];
const MODES = [
  { id: 'public', label: 'Public', icon: Globe, note: 'Exactly what anyone sees on the public link: no prices.' },
  { id: 'private', label: 'Private (prices on)', icon: Lock, note: 'A private client link with prices enabled: rates appear only for products with "Show price" on.' },
];

const Segmented = ({ items, value, onChange }) => (
  <div className="inline-flex rounded-lg bg-slate-100 p-1">
    {items.map(({ id, label, icon: Icon }) => (
      <button key={id} onClick={() => onChange(id)} className={cn('inline-flex items-center gap-1.5 rounded-md px-3 h-8 text-sm font-medium transition', value === id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800')}>
        <Icon className="size-4" /> <span className="hidden sm:inline">{label}</span>
      </button>
    ))}
  </div>
);

export default function Preview() {
  const [mode, setMode] = useState('public');
  const [device, setDevice] = useState('desktop');
  const [nonce, setNonce] = useState(0);
  const box = useRef(null);
  const [boxWidth, setBoxWidth] = useState(1000);

  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setBoxWidth(e.contentRect.width));
    if (box.current) ro.observe(box.current);
    return () => ro.disconnect();
  }, []);

  const d = DEVICES.find((x) => x.id === device);
  const scale = Math.min(1, (boxWidth - 32) / d.width);
  const height = device === 'mobile' ? 720 : device === 'tablet' ? 960 : 800;
  const src = `/preview/${mode}`;

  return (
    <>
      <PageHeader
        title="Catalogue Preview"
        description="See the live website as visitors will. Inactive (draft) products are included and marked so you can review them before activating."
        actions={<a href={src} target="_blank" rel="noreferrer" className="btn btn-secondary"><ExternalLink className="size-4" /> Open in new tab</a>}
      />
      <div className="card p-3 flex flex-wrap items-center gap-3 mb-4">
        <Segmented items={MODES} value={mode} onChange={setMode} />
        <Segmented items={DEVICES} value={device} onChange={setDevice} />
        <button className="btn btn-ghost btn-sm ml-auto" onClick={() => setNonce((n) => n + 1)}><RefreshCw className="size-3.5" /> Reload</button>
      </div>
      <p className="mb-4 flex items-start gap-2 text-sm text-slate-600">
        {mode === 'public' ? <EyeOff className="size-4 mt-0.5 shrink-0 text-slate-400" /> : <Eye className="size-4 mt-0.5 shrink-0 text-brand-600" />}
        {MODES.find((m) => m.id === mode).note}
      </p>

      <div ref={box} className="rounded-2xl bg-slate-200/60 border border-slate-200 p-4 overflow-hidden">
        <div className="mx-auto" style={{ width: d.width * scale, height: height * scale }}>
          <div
            className={cn('bg-white overflow-hidden shadow-lift origin-top-left', device === 'desktop' ? 'rounded-lg' : 'rounded-[28px] ring-[10px] ring-slate-900')}
            style={{ width: d.width, height, transform: `scale(${scale})` }}
          >
            <iframe key={`${src}-${nonce}`} src={src} title="Catalogue preview" className="size-full border-0" />
          </div>
        </div>
      </div>
    </>
  );
}
