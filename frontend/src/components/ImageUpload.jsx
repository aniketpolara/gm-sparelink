import { useRef, useState } from 'react';
import { ImagePlus, Loader2, Trash2, Upload } from 'lucide-react';
import { uploadApi } from '../services/api';
import { useToast } from '../context/ToastContext';

const MAX_MB = 5;
const TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/avif'];

/**
 * Uploads to Cloudinary via the backend immediately on select.
 * `value` is { url, publicId } | null. `initialPublicId` is the saved image: anything else we
 * uploaded and then replaced is deleted right away so Cloudinary isn't left with orphans.
 */
export default function ImageUpload({ value, onChange, folder = 'products', initialPublicId, aspect = 'aspect-square' }) {
  const input = useRef(null);
  const toast = useToast();
  const [progress, setProgress] = useState(null);
  const [dragging, setDragging] = useState(false);

  const discardIfTemp = (img) => {
    if (img?.publicId && img.publicId !== initialPublicId) uploadApi.remove(img.publicId).catch(() => {});
  };

  const handleFile = async (file) => {
    if (!file) return;
    if (!TYPES.includes(file.type)) return toast.error('Please choose a JPG, PNG, WEBP or AVIF image.');
    if (file.size > MAX_MB * 1024 * 1024) return toast.error(`Image must be under ${MAX_MB} MB.`);
    setProgress(0);
    try {
      const { image } = await uploadApi.upload(file, folder, setProgress);
      discardIfTemp(value);
      onChange(image);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setProgress(null);
      if (input.current) input.current.value = '';
    }
  };

  const remove = () => {
    discardIfTemp(value);
    onChange(null);
  };

  return (
    <div>
      <div
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => { e.preventDefault(); setDragging(false); handleFile(e.dataTransfer.files?.[0]); }}
        className={`relative ${aspect} w-full overflow-hidden rounded-xl border-2 border-dashed transition-colors ${dragging ? 'border-brand-500 bg-brand-50' : value ? 'border-transparent' : 'border-slate-200 bg-slate-50 hover:border-slate-300'}`}
      >
        {value ? (
          <img src={value.url} alt="Preview" className="absolute inset-0 size-full object-contain bg-white" />
        ) : (
          <button type="button" onClick={() => input.current?.click()} className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-slate-500 hover:text-slate-700">
            <ImagePlus className="size-8" strokeWidth={1.5} />
            <span className="text-sm font-medium">Click or drop an image</span>
            <span className="text-xs text-slate-400">JPG, PNG, WEBP · max {MAX_MB} MB</span>
          </button>
        )}
        {progress !== null && (
          <div className="absolute inset-0 bg-white/85 flex flex-col items-center justify-center gap-3">
            <Loader2 className="size-7 animate-spin text-brand-600" />
            <div className="w-1/2 h-1.5 rounded-full bg-slate-200 overflow-hidden"><div className="h-full bg-brand-600 transition-all" style={{ width: `${progress}%` }} /></div>
            <span className="text-xs text-slate-500">Uploading… {progress}%</span>
          </div>
        )}
      </div>
      {value && (
        <div className="flex gap-2 mt-3">
          <button type="button" className="btn btn-secondary btn-sm flex-1" onClick={() => input.current?.click()} disabled={progress !== null}><Upload className="size-3.5" /> Replace</button>
          <button type="button" className="btn btn-secondary btn-sm text-red-600" onClick={remove} disabled={progress !== null}><Trash2 className="size-3.5" /> Remove</button>
        </div>
      )}
      <input ref={input} type="file" accept={TYPES.join(',')} hidden onChange={(e) => handleFile(e.target.files?.[0])} />
    </div>
  );
}
