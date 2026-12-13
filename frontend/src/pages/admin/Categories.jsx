import { useState } from 'react';
import { FolderTree, Loader2, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { categoryApi } from '../../services/api';
import { useAsync, useDebounce } from '../../hooks/useAsync';
import { useToast } from '../../context/ToastContext';
import { ConfirmDialog, EmptyState, ErrorBox, Modal, PageHeader, PageLoader, StatusBadge, Thumb, Toggle } from '../../components/ui';
import ImageUpload from '../../components/ImageUpload';

const EMPTY = { name: '', description: '', status: 'active', image: null };

export default function Categories() {
  const toast = useToast();
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const dq = useDebounce(q);
  const { data, error, loading, reload } = useAsync(() => categoryApi.list({ q: dq, status }), [dq, status]);
  const [editing, setEditing] = useState(null); // null | 'new' | category
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);

  const confirmDelete = async () => {
    setBusy(true);
    try {
      const { productsDeleted } = await categoryApi.remove(deleting._id);
      toast.success(productsDeleted ? `Category and ${productsDeleted} product(s) deleted` : 'Category deleted');
      setDeleting(null);
      reload();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  const categories = data?.categories || [];

  return (
    <>
      <PageHeader title="Categories" description="Organise your products into catalogue sections." actions={<button className="btn btn-primary" onClick={() => setEditing('new')}><Plus className="size-4" /> Add Category</button>} />

      <div className="card">
        <div className="flex flex-col sm:flex-row gap-3 p-4 border-b border-slate-100">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-slate-400" />
            <input className="input pl-9" placeholder="Search categories…" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <select className="input sm:w-44" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">All statuses</option><option value="active">Active</option><option value="inactive">Inactive</option>
          </select>
        </div>

        {loading && !data ? <PageLoader /> : error ? <div className="p-4"><ErrorBox error={error} onRetry={reload} /></div> : !categories.length ? (
          <EmptyState icon={FolderTree} title={dq || status ? 'No matching categories' : 'No categories yet'} message="Categories group your products on the catalogue website." action={!dq && !status && <button className="btn btn-primary" onClick={() => setEditing('new')}><Plus className="size-4" /> Add Category</button>} />
        ) : (
          <ul className="divide-y divide-slate-100">
            {categories.map((c) => (
              <li key={c._id} className="flex items-center gap-4 px-4 py-3">
                <Thumb src={c.thumb || c.image?.url} className="size-12 rounded-lg shrink-0" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="font-semibold text-slate-900 truncate">{c.name}</p>
                    <StatusBadge status={c.status} />
                  </div>
                  <p className="text-xs text-slate-500 truncate mt-0.5">/{c.slug} · {c.productCount} product{c.productCount === 1 ? '' : 's'}{c.description && ` · ${c.description}`}</p>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button className="icon-btn" onClick={() => setEditing(c)} aria-label={`Edit ${c.name}`}><Pencil className="size-4" /></button>
                  <button className="icon-btn hover:text-red-600 hover:bg-red-50" onClick={() => setDeleting(c)} aria-label={`Delete ${c.name}`}><Trash2 className="size-4" /></button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {editing && <CategoryForm category={editing === 'new' ? null : editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); reload(); }} />}
      <ConfirmDialog
        open={!!deleting}
        title="Delete category?"
        message={deleting?.productCount ? `"${deleting.name}" and its ${deleting.productCount} product(s) will be permanently deleted.` : `"${deleting?.name}" will be permanently deleted.`}
        busy={busy}
        onConfirm={confirmDelete}
        onCancel={() => setDeleting(null)}
      />
    </>
  );
}

function CategoryForm({ category, onClose, onSaved }) {
  const toast = useToast();
  const [form, setForm] = useState(category ? { name: category.name, description: category.description, status: category.status, image: category.image } : EMPTY);
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState({});
  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) return setErrors({ name: 'Name is required' });
    setBusy(true);
    try {
      category ? await categoryApi.update(category._id, form) : await categoryApi.create(form);
      toast.success(category ? 'Category updated' : 'Category created');
      onSaved();
    } catch (err) {
      setErrors(err.details || {});
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={category ? 'Edit category' : 'New category'}
      footer={
        <>
          <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <button form="category-form" className="btn btn-primary" disabled={busy}>{busy && <Loader2 className="size-4 animate-spin" />} {category ? 'Save changes' : 'Create category'}</button>
        </>
      }
    >
      <form id="category-form" onSubmit={submit} className="grid sm:grid-cols-[160px_1fr] gap-5">
        <div>
          <span className="label">Image <span className="text-slate-400 font-normal">(optional)</span></span>
          <ImageUpload value={form.image} onChange={set('image')} folder="categories" initialPublicId={category?.image?.publicId} />
        </div>
        <div className="space-y-4">
          <div>
            <label className="label" htmlFor="cat-name">Name *</label>
            <input id="cat-name" className="input" value={form.name} onChange={(e) => set('name')(e.target.value)} maxLength={80} autoFocus />
            {errors.name && <p className="field-error">{errors.name}</p>}
          </div>
          <div>
            <label className="label" htmlFor="cat-desc">Description</label>
            <textarea id="cat-desc" rows={3} className="input" value={form.description} onChange={(e) => set('description')(e.target.value)} maxLength={1000} />
          </div>
          <div className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2.5">
            <div>
              <p className="text-sm font-medium text-slate-800">Active</p>
              <p className="text-xs text-slate-500">Inactive categories and their products are hidden from the website.</p>
            </div>
            <Toggle checked={form.status === 'active'} onChange={(v) => set('status')(v ? 'active' : 'inactive')} label="Category active" />
          </div>
        </div>
      </form>
    </Modal>
  );
}
