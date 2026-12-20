import * as Dialog from '@radix-ui/react-dialog'
import { FormEvent, useRef, useState } from 'react'
import {
  createProduct,
  deleteProduct,
  deleteProductImage,
  ProductItem,
  updateProduct,
  uploadProductImage,
} from '../lib/api'
import { compressImage } from '../lib/compressImage'
import { Currency, CURRENCY_NAME, formatMoney } from '../lib/money'
import { toast } from '../lib/toast'
import { ConfirmDialog } from './ConfirmDialog'
import { Select } from './Select'
import { Switch } from './Switch'

// The API enforces both (backend/src/config.ts).
const MAX_DESCRIPTION = 5000
const MAX_IMAGES = 5

const TYPE_OPTIONS = [
  { value: 'physical', label: 'Physical product' },
  { value: 'digital', label: 'Digital download' },
] as const

const STATUS_OPTIONS = [
  { value: 'active', label: 'Active' },
  { value: 'draft', label: 'Draft' },
] as const

interface ProductEditorProps {
  storeId: string
  currency: Currency
  product: ProductItem | null
  isFirstProduct: boolean
  onClose: () => void
  onSaved: (product: ProductItem, created: boolean) => void
  onDeleted: (productId: string) => void
}

export function ProductEditor({
  storeId,
  currency,
  product,
  isFirstProduct,
  onClose,
  onSaved,
  onDeleted,
}: ProductEditorProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const [name, setName] = useState(product?.name || '')
  const [description, setDescription] = useState(product?.description || '')
  const [type, setType] = useState<'physical' | 'digital'>(product?.type || 'physical')
  // A price in the shop's previous currency is never reused as if it were in the new one.
  const oldPrice = product && product.currency !== currency ? formatMoney(product.price_kobo, product.currency) : null
  const [price, setPrice] = useState(product && !oldPrice ? String(product.price_kobo / 100) : '')
  const [stock, setStock] = useState(product?.stock != null ? String(product.stock) : '')
  const [outOfStock, setOutOfStock] = useState(product?.out_of_stock || false)
  const [isActive, setIsActive] = useState(product ? product.is_active : true)
  const [images, setImages] = useState<{ id: string; url: string }[]>(product?.images || [])
  const [pendingFiles, setPendingFiles] = useState<File[]>([])
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)

  const imagesFull = images.length + pendingFiles.length >= MAX_IMAGES

  const handleFileSelect = async (files: FileList | null) => {
    if (!files || files.length === 0) return
    const picked = files[0]

    setUploading(true)
    try {
      const file = await compressImage(picked)
      if (!product) {
        // Uploaded once the product is saved.
        setPendingFiles((prev) => [...prev, file])
        return
      }
      const res = await uploadProductImage(storeId, product.id, file)
      setImages(res.product.images)
      onSaved(res.product, false)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to upload image.')
    } finally {
      setUploading(false)
    }
  }

  const handleRemoveImage = async (imageId: string) => {
    if (!product) return
    setUploading(true)
    try {
      const res = await deleteProductImage(storeId, product.id, imageId)
      setImages(res.product.images)
      onSaved(res.product, false)
      toast.success('Image removed.')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to remove this image.')
    } finally {
      setUploading(false)
    }
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    const parsedPrice = Number(price)
    if (Number.isNaN(parsedPrice) || parsedPrice < 0) {
      toast.error('Enter a valid price.')
      return
    }

    const priceKobo = Math.round(parsedPrice * 100)
    const parsedStock = type === 'digital' ? null : stock.trim() === '' ? null : Number(stock)

    setSaving(true)
    try {
      if (product) {
        const res = await updateProduct(storeId, product.id, {
          name: name.trim(),
          description: description.trim() || null,
          type,
          price_kobo: priceKobo,
          currency,
          stock: parsedStock,
          out_of_stock: outOfStock,
          is_active: isActive,
        })
        onSaved({ ...res.product, images }, false)
        toast.success('Product saved.')
      } else {
        const res = await createProduct(storeId, {
          name: name.trim(),
          description: description.trim() || null,
          type,
          price_kobo: priceKobo,
          currency,
          stock: parsedStock,
          out_of_stock: outOfStock,
          is_active: isActive,
        })
        let latestProduct = res.product
        for (const file of pendingFiles) {
          const imgRes = await uploadProductImage(storeId, res.product.id, file)
          latestProduct = imgRes.product
        }
        setImages(latestProduct.images)
        setPendingFiles([])
        onSaved(latestProduct, true)
        toast.success(isFirstProduct ? 'Congratulations! You added your first product.' : 'Product added.')
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to save product.')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async () => {
    if (!product) return
    setSaving(true)
    try {
      await deleteProduct(storeId, product.id)
      onDeleted(product.id)
      toast.success('Product deleted.')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to delete product.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="px-4 pb-6 sm:px-6">
      {/* Panel header */}
      <div className="sticky top-0 z-10 -mx-4 sm:-mx-6 mb-4 flex items-center justify-between gap-3 border-b border-gray-200 bg-white px-4 sm:px-6 py-3">
        {/* Phones only: the panel fills the screen there, so there is no backdrop to tap. */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close product panel"
          className="tap sm:hidden inline-flex h-8 w-8 items-center justify-center rounded-lg border border-gray-300 bg-white text-gray-700 hover:bg-gray-50 transition"
        >
          <span className="material-symbols-rounded text-[18px]">close</span>
        </button>

        <div className="ml-auto flex items-center gap-2">
          {product && (
            <button
              type="button"
              onClick={handleDelete}
              disabled={saving}
              className="tap rounded-lg border border-red-200 bg-white px-3.5 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 transition disabled:opacity-50"
            >
              Delete
            </button>
          )}
          <button
            type="submit"
            form="product-editor-form"
            disabled={saving || uploading}
            className="tap rounded-lg bg-[#16181d] hover:bg-black px-4 py-1.5 text-xs font-semibold text-white shadow-sm transition disabled:opacity-50"
          >
            {saving ? 'Saving…' : 'Save'}
          </button>
        </div>
      </div>

      <div className="flex items-center gap-3 mb-4">
        <Dialog.Title className="min-w-0 break-words text-xl font-bold text-[#111317]">
          {name.trim() || (product ? 'Untitled product' : 'Add product')}
        </Dialog.Title>
        <span
          className={`inline-flex shrink-0 items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
            isActive ? 'bg-[#cdfee1] text-[#0c5132]' : 'bg-gray-200 text-gray-700'
          }`}
        >
          {isActive ? 'Active' : 'Draft'}
        </span>
      </div>

      <form id="product-editor-form" onSubmit={handleSubmit} className="space-y-4">
        {/* Title & Description card */}
        <div className="rounded-2xl border border-gray-200/90 bg-white p-4 sm:p-5 shadow-xs space-y-4">
          <div>
            <label htmlFor="prod-title" className="block text-xs font-semibold text-gray-800 mb-1.5">
              Title
            </label>
            <input
              id="prod-title"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Short sleeve t-shirt"
              required
              maxLength={120}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:border-gray-900 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="prod-desc" className="block text-xs font-semibold text-gray-800 mb-1.5">
              Description
            </label>
            <div className="rounded-xl border border-gray-300 overflow-hidden focus-within:border-gray-900">
              <div className="flex flex-wrap items-center gap-3 border-b border-gray-200 bg-gray-50/70 px-3 py-2 text-xs text-gray-600">
                <span className="font-medium text-gray-700">Paragraph</span>
                <span className="h-3.5 w-px bg-gray-300" />
                <span className="font-bold">B</span>
                <span className="italic">I</span>
                <span className="underline">U</span>
                <span className="material-symbols-rounded text-[16px]">format_list_bulleted</span>
                <span className="material-symbols-rounded text-[16px]">link</span>
              </div>
              {/* The top and bottom space is outside the textarea, so scrolled text can't slide into it. */}
              <div className="bg-white py-3">
              <textarea
                id="prod-desc"
                rows={6}
                maxLength={MAX_DESCRIPTION}
                aria-describedby="prod-desc-count"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe your product..."
                className="block min-h-[6rem] max-h-[60dvh] w-full resize-y overflow-y-auto bg-transparent px-3 py-0 text-sm leading-6 text-gray-900 focus:outline-none"
              />
              </div>
            </div>
            <p
              id="prod-desc-count"
              className={`mt-1.5 text-right text-xs ${
                description.length >= MAX_DESCRIPTION ? 'font-semibold text-red-700' : 'text-gray-500'
              }`}
            >
              {description.length.toLocaleString('en')} / {MAX_DESCRIPTION.toLocaleString('en')} characters
            </p>
          </div>

          {/* Media */}
          <div>
            <p className="text-xs font-semibold text-gray-800 mb-2">Media</p>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={(e) => {
                void handleFileSelect(e.target.files)
                e.target.value = '' // so picking the same file again still works
              }}
              className="hidden"
            />
            <div className="flex flex-wrap items-center gap-3">
              {images.map((img, idx) => (
                <ImageTile
                  key={img.id}
                  src={img.url}
                  label={`image ${idx + 1}`}
                  disabled={saving || uploading}
                  onRemove={() => handleRemoveImage(img.id)}
                />
              ))}
              {pendingFiles.map((file, idx) => (
                <ImageTile
                  key={`${file.name}-${idx}`}
                  src={URL.createObjectURL(file)}
                  label={`image ${images.length + idx + 1}`}
                  disabled={saving || uploading}
                  onRemove={async () => setPendingFiles((prev) => prev.filter((f) => f !== file))}
                />
              ))}
              {!imagesFull && (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
                className="h-28 w-28 rounded-xl border border-dashed border-gray-300 bg-gray-50/70 hover:bg-gray-100 flex flex-col items-center justify-center text-gray-500 transition"
              >
                <span className="material-symbols-rounded text-[22px]">
                  {uploading ? 'hourglass_top' : 'add'}
                </span>
                <span className="mt-1 text-[11px] font-medium">
                  {uploading ? 'Adding…' : 'Add media'}
                </span>
              </button>
              )}
            </div>
            <p className="mt-2 text-xs text-gray-500">
              {imagesFull
                ? `This product has the maximum of ${MAX_IMAGES} images.`
                : `Up to ${MAX_IMAGES} images per product.`}
            </p>
          </div>
        </div>

        {/* Category / Type & Pricing card */}
        <div className="rounded-2xl border border-gray-200/90 bg-white p-4 sm:p-5 shadow-xs space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="prod-type" className="block text-xs font-semibold text-gray-800 mb-1.5">
                Product type
              </label>
              <Select id="prod-type" value={type} options={TYPE_OPTIONS} onChange={setType} />
            </div>

            <div>
              <label htmlFor="prod-status" className="block text-xs font-semibold text-gray-800 mb-1.5">
                Status
              </label>
              <Select
                id="prod-status"
                value={isActive ? 'active' : 'draft'}
                options={STATUS_OPTIONS}
                onChange={(status) => setIsActive(status === 'active')}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-gray-100">
            <div>
              <label htmlFor="prod-price" className="block text-xs font-semibold text-gray-800 mb-1.5">
                Price ({currency})
              </label>
              <div className="relative">
                <span
                  className={`absolute top-1/2 -translate-y-1/2 text-sm text-gray-500 ${
                    currency === 'USDC' ? 'right-3' : 'left-3'
                  }`}
                >
                  {currency === 'USDC' ? 'USDC' : '₦'}
                </span>
                <input
                  id="prod-price"
                  type="number"
                  min={currency === 'USDC' ? '0.01' : '0'}
                  step="0.01"
                  required
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder={currency === 'USDC' ? '12.50' : '1000.00'}
                  aria-describedby={oldPrice ? 'prod-price-old' : undefined}
                  className={`w-full rounded-lg border border-gray-300 py-2 text-sm text-gray-900 focus:border-gray-900 focus:outline-none ${
                    currency === 'USDC' ? 'pl-3 pr-16' : 'pl-7 pr-3'
                  }`}
                />
              </div>
              {oldPrice && (
                <p id="prod-price-old" className="mt-1.5 text-xs text-amber-800">
                  Was {oldPrice}. Enter a price in {CURRENCY_NAME[currency]} to show this product in your shop.
                </p>
              )}
            </div>

            {type === 'physical' && (
              <div>
                <label htmlFor="prod-stock" className="block text-xs font-semibold text-gray-800 mb-1.5">
                  Inventory quantity (optional)
                </label>
                <input
                  id="prod-stock"
                  type="number"
                  min="0"
                  step="1"
                  value={stock}
                  onChange={(e) => setStock(e.target.value)}
                  placeholder="Unlimited"
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:border-gray-900 focus:outline-none"
                />
              </div>
            )}
          </div>

          <div className="flex items-center justify-between gap-4 border-t border-gray-100 pt-4">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-gray-800">Out of stock</p>
              <p id="prod-out-of-stock-help" className="mt-0.5 text-xs text-gray-500">
                Shoppers see "Sold out" and can't order it.
              </p>
            </div>
            <Switch
              checked={outOfStock}
              label="Out of stock"
              describedBy="prod-out-of-stock-help"
              disabled={saving}
              onChange={() => setOutOfStock((prev) => !prev)}
            />
          </div>
        </div>
      </form>
    </div>
  )
}

/** A product image with a remove button that asks first. */
function ImageTile({
  src,
  label,
  disabled,
  onRemove,
}: {
  src: string
  label: string
  disabled: boolean
  onRemove: () => Promise<void>
}) {
  const [confirming, setConfirming] = useState(false)
  return (
    <div className="relative h-28 w-28 overflow-hidden rounded-xl border border-gray-200 bg-gray-50">
      <img src={src} alt={`Product ${label}`} className="h-full w-full object-cover" />
      <button
        type="button"
        disabled={disabled}
        onClick={() => setConfirming(true)}
        aria-label={`Remove ${label}`}
        className="tap absolute right-0 top-0 flex h-9 w-9 items-center justify-center disabled:opacity-50"
      >
        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-black/70 text-white">
          <span className="material-symbols-rounded text-[16px]" aria-hidden="true">
            close
          </span>
        </span>
      </button>
      <ConfirmDialog
        open={confirming}
        title="Remove this image?"
        cancelLabel="Keep"
        confirmLabel={disabled ? 'Removing…' : 'Remove'}
        danger
        busy={disabled}
        onConfirm={() => void onRemove().finally(() => setConfirming(false))}
        onCancel={() => setConfirming(false)}
      >
        <img src={src} alt="" className="h-24 w-24 rounded-xl border border-gray-200 bg-gray-50 object-cover" />
      </ConfirmDialog>
    </div>
  )
}
