import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { ArrowLeft, Eye, EyeOff, IndianRupee, Loader2, Save } from 'lucide-react';
import { categoryApi, productApi, uploadApi } from '../../services/api';
import { useAsync } from '../../hooks/useAsync';
import { useToast } from '../../context/ToastContext';
import { ErrorBox, PageLoader, Toggle } from '../../components/ui';
import ImageUpload from '../../components/ImageUpload';
import { formatDate, formatPrice } from '../../utils/format';

const EMPTY = { name: '', sku: '', categoryId: '', quality: '', rate: '', showPrice: false, status: 'active', description: '', image: null };

export default function ProductForm() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const toast = useToast();
  const [form, setForm] = useState(EMPTY);
  const [original, setOriginal] = useState(null);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);

  const cats = useAsync(() => categoryApi.list(), []);
  const qualities = useAsync(() => productApi.qualities(), []);
  const existing = useAsync(() => (isEdit ? productApi.get(id) : Promise.resolve(null)), [id]);

  useEffect(() => {
    const p = existing.data?.product;
    if (!p) return;
    setOriginal(p);
    setForm({ name: p.name, sku: p.sku || '', categoryId: p.categoryId?._id || '', quality: p.quality || '', rate: p.rate ?? '', showPrice: p.showPrice, status: p.status, description: p.description || '', image: p.image });
  }, [existing.data]);

  const set = (k) => (v) => {
    setForm((f) => ({ ...f, [k]: v }));
    setErrors((e) => ({ ...e, [k]: undefined }));
  };

  const validate = () => {
    const e = {};
    if (!form.name.trim()) e.name = 'Product name is required';
    if (!form.categoryId) e.categoryId = 'Select a category';
    if (form.rate !== '' && (Number.isNaN(Number(form.rate)) || Number(form.rate) < 0)) e.rate = 'Enter a valid rate';
    if (form.showPrice && form.rate === '') e.rate = 'Add a rate to show the price';
    setErrors(e);
    return !Object.keys(e).length;
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setBusy(true);
    try {
      const body = { ...form, rate: form.rate === '' ? null : Number(form.rate) };
      isEdit ? await productApi.update(id, body) : await productApi.create(body);
      toast.success(isEdit ? 'Product updated' : 'Product created');
      navigate('/admin/products');
    } catch (err) {
      setErrors(err.details || {});
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  const cancel = () => {
    // Discard an image uploaded in this session that was never saved.
    if (form.image?.publicId && form.image.publicId !== original?.image?.publicId) uploadApi.remove(form.image.publicId).catch(() => {});
    navigate('/admin/products');
  };

  if (isEdit && existing.loading) return <PageLoader />;
  if (existing.error) return <ErrorBox error={existing.error} onRetry={existing.reload} />;

  return (
    <form onSubmit={submit} noValidate>
      <div className="flex items-center gap-3 mb-6">
        <button type="button" onClick={cancel} className="icon-btn -ml-2" aria-label="Back"><ArrowLeft className="size-5" /></button>
        <div className="min-w-0 flex-1">
          <h1 className="text-xl sm:text-2xl font-bold truncate">{isEdit ? 'Edit product' : 'Add product'}</h1>
          {original && <p className="text-xs text-slate-500 mt-0.5">Created {formatDate(original.createdAt, true)} · Updated {formatDate(original.updatedAt, true)}</p>}
        </div>
        <div className="hidden sm:flex gap-2">
          <button type="button" onClick={cancel} className="btn btn-secondary">Cancel</button>
          <button className="btn btn-primary" disabled={busy}>{busy ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />} {isEdit ? 'Save changes' : 'Create product'}</button>
        </div>
      </div>

      <div className="grid lg:grid-cols-[1fr_340px] gap-6 pb-24 sm:pb-0">
        <div className="space-y-6">
          <section className="card p-5 sm:p-6">
            <h2 className="text-sm font-bold mb-4">Product details</h2>
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="label" htmlFor="name">Product name *</label>
                <input id="name" className="input" value={form.name} onChange={(e) => set('name')(e.target.value)} maxLength={150} placeholder="e.g. Front Brake Pad Set" />
                {errors.name && <p className="field-error">{errors.name}</p>}
              </div>
              <div>
                <label className="label" htmlFor="category">Category *</label>
                <select id="category" className="input" value={form.categoryId} onChange={(e) => set('categoryId')(e.target.value)}>
                  <option value="">Select category</option>
                  {cats.data?.categories.map((c) => <option key={c._id} value={c._id}>{c.name}{c.status === 'inactive' ? ' (inactive)' : ''}</option>)}
                </select>
                {errors.categoryId && <p className="field-error">{errors.categoryId}</p>}
                {cats.data && !cats.data.categories.length && <p className="hint"><Link to="/admin/categories" className="text-brand-600 font-medium">Create a category</Link> first.</p>}
              </div>
              <div>
                <label className="label" htmlFor="sku">SKU / Product code</label>
                <input id="sku" className="input font-mono uppercase" value={form.sku} onChange={(e) => set('sku')(e.target.value)} maxLength={60} placeholder="Optional" />
                {errors.sku && <p className="field-error">{errors.sku}</p>}
              </div>
              <div className="sm:col-span-2">
                <label className="label" htmlFor="quality">Quality</label>
                <input id="quality" className="input" list="quality-options" value={form.quality} onChange={(e) => set('quality')(e.target.value)} maxLength={60} placeholder="e.g. OEM, Premium, Aftermarket" />
                <datalist id="quality-options">{qualities.data?.qualities.map((q) => <option key={q} value={q} />)}</datalist>
              </div>
              <div className="sm:col-span-2">
                <label className="label" htmlFor="description">Description</label>
                <textarea id="description" rows={6} className="input" value={form.description} onChange={(e) => set('description')(e.target.value)} maxLength={5000} placeholder="Specifications, compatibility, materials…" />
                <p className="hint text-right">{form.description.length}/5000</p>
              </div>
            </div>
          </section>

          <section className="card p-5 sm:p-6">
            <h2 className="text-sm font-bold mb-4">Pricing</h2>
            <div className="grid sm:grid-cols-2 gap-4 items-start">
              <div>
                <label className="label" htmlFor="rate">Rate (₹)</label>
                <div className="relative">
                  <IndianRupee className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-slate-400" />
                  <input id="rate" type="number" inputMode="decimal" min="0" step="0.01" className="input pl-9 tabular-nums" value={form.rate} onChange={(e) => set('rate')(e.target.value)} placeholder="0.00" />
                </div>
                {errors.rate && <p className="field-error">{errors.rate}</p>}
              </div>
              <div className="rounded-lg border border-slate-200 p-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-sm font-medium text-slate-800">
                    {form.showPrice ? <Eye className="size-4 text-brand-600" /> : <EyeOff className="size-4 text-slate-400" />} Show price
                  </div>
                  <Toggle checked={form.showPrice} onChange={set('showPrice')} label="Show price" />
                </div>
                <p className="text-xs text-slate-500 mt-2 leading-relaxed">
                  {form.showPrice
                    ? <>Shown as <b className="text-slate-700">{formatPrice(Number(form.rate)) || '—'}</b> on private client links with prices enabled. Never on the public link.</>
                    : 'Price is hidden everywhere, including private client links.'}
                </p>
              </div>
            </div>
          </section>
        </div>

        <aside className="space-y-6">
          <section className="card p-5">
            <h2 className="text-sm font-bold mb-4">Product image</h2>
            <ImageUpload value={form.image} onChange={set('image')} initialPublicId={original?.image?.publicId} />
          </section>
          <section className="card p-5">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold">Active</h2>
                <p className="text-xs text-slate-500 mt-0.5">{form.status === 'active' ? 'Visible on the catalogue' : 'Hidden (draft). Visible in preview only.'}</p>
              </div>
              <Toggle checked={form.status === 'active'} onChange={(v) => set('status')(v ? 'active' : 'inactive')} label="Product active" />
            </div>
          </section>
        </aside>
      </div>

      {/* Sticky mobile action bar */}
      <div className="sm:hidden fixed bottom-0 inset-x-0 z-20 bg-white border-t border-slate-200 p-3 flex gap-2" style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}>
        <button type="button" onClick={cancel} className="btn btn-secondary flex-1">Cancel</button>
        <button className="btn btn-primary flex-[2]" disabled={busy}>{busy ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />} {isEdit ? 'Save' : 'Create'}</button>
      </div>
    </form>
  );
}
