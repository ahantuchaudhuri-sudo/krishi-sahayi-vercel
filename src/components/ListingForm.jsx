import { useState } from "react";
import { ImageUp, Link2 } from "lucide-react";
import { toast } from "sonner";
import { api } from "../lib/api.js";
import { CATEGORIES } from "../lib/format.js";

const MAX_BYTES = 4 * 1024 * 1024;
const BLANK = { name: "", category: "Fruits", priceRupees: "", unit: "kg", origin: "", description: "", stockLabel: "", imageUrl: "" };

// Shrinks large phone photos before upload (Vercel functions accept up to 4.5 MB).
async function compressImage(file) {
  if (file.size <= 1.5 * 1024 * 1024 || file.type === "image/webp") return file;
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.85));
  return blob ? new File([blob], "photo.jpg", { type: "image/jpeg" }) : file;
}

export function validateListingForm(values) {
  const errors = {};
  if (values.name.trim().length < 2) errors.name = "Enter the produce name";
  const price = Number(values.priceRupees);
  if (!Number.isInteger(price) || price < 1 || price > 100000) errors.priceRupees = "Enter a whole rupee price between 1 and 100000";
  if (!values.unit.trim()) errors.unit = "Enter a unit, like kg or box";
  if (values.origin.trim().length < 2) errors.origin = "Enter your farm or village";
  if (values.description.trim().length < 5) errors.description = "Add a short description";
  if (!/^https:\/\/\S+$/.test(values.imageUrl.trim())) errors.imageUrl = "Add a photo - upload one or paste an https:// link";
  return errors;
}

export default function ListingForm({ initial, photoUploadEnabled, submitting, onSubmit, onCancel }) {
  const [values, setValues] = useState(() => (initial ? { ...BLANK, ...initial, priceRupees: String(initial.priceRupees) } : BLANK));
  const [errors, setErrors] = useState({});
  const [photoMode, setPhotoMode] = useState(photoUploadEnabled ? "upload" : "link");
  const [uploading, setUploading] = useState(false);

  const set = (key) => (event) => setValues((current) => ({ ...current, [key]: event.target.value }));

  const upload = async (event) => {
    const picked = event.target.files?.[0];
    event.target.value = "";
    if (!picked) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(picked.type)) {
      toast.error("Upload a JPG, PNG or WebP photo");
      return;
    }
    setUploading(true);
    try {
      const file = await compressImage(picked);
      if (file.size > MAX_BYTES) throw new Error("Photo must be under 4 MB");
      const { url } = await api.upload("/uploads", file);
      setValues((current) => ({ ...current, imageUrl: url }));
      setErrors((current) => ({ ...current, imageUrl: undefined }));
      toast.success("Photo uploaded");
    } catch (error) {
      toast.error(error.message);
    } finally {
      setUploading(false);
    }
  };

  const submit = (event) => {
    event.preventDefault();
    const found = validateListingForm(values);
    setErrors(found);
    if (Object.keys(found).length) return;
    onSubmit({ ...values, priceRupees: Number(values.priceRupees), imageUrl: values.imageUrl.trim() });
  };

  const tabClass = (mode) =>
    `flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-sm font-bold transition-colors duration-200 ${photoMode === mode ? "bg-white text-emerald-950 shadow-sm" : "text-stone-500 hover:text-emerald-900"}`;

  return (
    <form onSubmit={submit} noValidate className="grid gap-4" data-testid="listing-form">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label htmlFor="listing-name" className="label">Produce name</label>
          <input id="listing-name" className="field" value={values.name} onChange={set("name")} placeholder="Nadan bananas" aria-invalid={Boolean(errors.name)} data-testid="listing-name-input" />
          {errors.name && <p className="error-text" data-testid="listing-name-error">{errors.name}</p>}
        </div>
        <div>
          <label htmlFor="listing-category" className="label">Category</label>
          <select id="listing-category" className="field" value={values.category} onChange={set("category")} data-testid="listing-category-select">
            {CATEGORIES.map((category) => <option key={category}>{category}</option>)}
          </select>
        </div>
        <div className="grid grid-cols-[1fr_.8fr] gap-2">
          <div>
            <label htmlFor="listing-price" className="label">Price (₹)</label>
            <input id="listing-price" className="field" value={values.priceRupees} onChange={set("priceRupees")} inputMode="numeric" placeholder="80" aria-invalid={Boolean(errors.priceRupees)} data-testid="listing-price-input" />
          </div>
          <div>
            <label htmlFor="listing-unit" className="label">Per</label>
            <input id="listing-unit" className="field" value={values.unit} onChange={set("unit")} placeholder="kg" aria-invalid={Boolean(errors.unit)} data-testid="listing-unit-input" />
          </div>
          {(errors.priceRupees || errors.unit) && <p className="error-text col-span-2" data-testid="listing-price-error">{errors.priceRupees || errors.unit}</p>}
        </div>
        <div>
          <label htmlFor="listing-origin" className="label">Farm or village</label>
          <input id="listing-origin" className="field" value={values.origin} onChange={set("origin")} placeholder="Kancheepuram" aria-invalid={Boolean(errors.origin)} data-testid="listing-origin-input" />
          {errors.origin && <p className="error-text" data-testid="listing-origin-error">{errors.origin}</p>}
        </div>
        <div>
          <label htmlFor="listing-stock" className="label">Stock note (optional)</label>
          <input id="listing-stock" className="field" value={values.stockLabel} onChange={set("stockLabel")} placeholder="Harvested this morning" data-testid="listing-stock-input" />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="listing-description" className="label">Description</label>
          <textarea id="listing-description" className="field min-h-20" value={values.description} onChange={set("description")} placeholder="How it's grown and what makes it special" aria-invalid={Boolean(errors.description)} data-testid="listing-description-input" />
          {errors.description && <p className="error-text" data-testid="listing-description-error">{errors.description}</p>}
        </div>
      </div>

      <div>
        <p className="label">Photo</p>
        <div className="flex gap-1 rounded-xl bg-stone-100 p-1" role="tablist">
          <button type="button" role="tab" aria-selected={photoMode === "upload"} onClick={() => setPhotoMode("upload")} className={tabClass("upload")} data-testid="photo-upload-tab"><ImageUp size={15} /> Upload photo</button>
          <button type="button" role="tab" aria-selected={photoMode === "link"} onClick={() => setPhotoMode("link")} className={tabClass("link")} data-testid="photo-link-tab"><Link2 size={15} /> Paste link</button>
        </div>
        <div className="mt-3 flex items-center gap-3">
          <div className="size-20 shrink-0 overflow-hidden rounded-xl border border-stone-200 bg-stone-100" data-testid="listing-photo-preview">
            {values.imageUrl && <img src={values.imageUrl} alt="Produce preview" className="size-full object-cover" />}
          </div>
          {photoMode === "upload" ? (
            photoUploadEnabled ? (
              <label className={`cursor-pointer rounded-xl border border-dashed border-emerald-700 px-4 py-3 text-sm font-bold text-emerald-900 transition-colors duration-200 hover:bg-emerald-50 ${uploading ? "pointer-events-none opacity-60" : ""}`} data-testid="photo-upload-label">
                {uploading ? "Uploading…" : "Choose from phone or computer"}
                <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={upload} data-testid="photo-upload-input" />
              </label>
            ) : (
              <p className="text-sm text-stone-600" data-testid="photo-upload-disabled-message">Photo upload isn't switched on yet. Use "Paste link" for now.</p>
            )
          ) : (
            <input className="field" value={values.imageUrl} onChange={set("imageUrl")} placeholder="https://…/photo.jpg" aria-label="Photo link" aria-invalid={Boolean(errors.imageUrl)} data-testid="listing-image-url-input" />
          )}
        </div>
        {errors.imageUrl && <p className="error-text" data-testid="listing-image-error">{errors.imageUrl}</p>}
      </div>

      <div className="flex flex-wrap gap-2">
        <button type="submit" disabled={submitting || uploading} className="rounded-xl bg-emerald-900 px-5 py-3 text-sm font-bold text-white transition-colors duration-200 hover:bg-emerald-800 disabled:opacity-60" data-testid="listing-save-button">
          {submitting ? "Saving…" : initial ? "Save changes" : "Add to marketplace"}
        </button>
        {onCancel && (
          <button type="button" onClick={onCancel} className="rounded-xl border border-stone-300 px-5 py-3 text-sm font-bold text-stone-700 transition-colors duration-200 hover:bg-stone-100" data-testid="listing-cancel-button">Cancel</button>
        )}
      </div>
    </form>
  );
}
