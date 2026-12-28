import * as Dialog from '@radix-ui/react-dialog'
import { FormEvent, useRef, useState } from 'react'
import {
  createProduct,
  deleteDigitalFile,
  deleteProduct,
  deleteProductImage,
  MAX_DIGITAL_FILE_BYTES,
  ProductItem,
  ProductType,
  ServiceLocation,
  updateProduct,
  uploadDigitalFile,
  uploadProductImage,
} from '../lib/api'
import { compressImage, PRODUCT_IMAGE_SIDE } from '../lib/compressImage'
import { Currency, CURRENCY_NAME, formatMoney } from '../lib/money'
import { toast } from '../lib/toast'
import { ConfirmDialog } from './ConfirmDialog'
import { Select } from './Select'
import { Switch } from './Switch'

// The API enforces both (backend/src/config.ts).
const MAX_DESCRIPTION = 5000

// Services have a page and form of their own, so there is nothing to choose there.
const TYPE_OPTIONS = [
  { value: 'physical', label: 'Physical product' },
  { value: 'digital', label: 'Digital download' },
] as const

const LOCATION_OPTIONS: { value: ServiceLocation; label: string }[] = [
  { value: 'customer', label: 'At the customer’s place' },
  { value: 'shop', label: 'At my address' },
  { value: 'both', label: 'Customer chooses' },
]

const STATUS_OPTIONS = [
  { value: 'active', label: 'Active' },
  { value: 'draft', label: 'Draft' },
] as const

interface ProductEditorProps {
  storeId: string
  currency: Currency
  product: ProductItem | null
  /** What the form starts as when adding. */
  newType: ProductType
  isFirstProduct: boolean
  /** Set by the shop's plan. */
  maxImages: number
  onClose: () => void
  onSaved: (product: ProductItem, created: boolean) => void
  onDeleted: (productId: string) => void
}

export function ProductEditor({
  storeId,
  currency,
  product,
  newType,
  isFirstProduct,
  maxImages,
  onClose,
  onSaved,
  onDeleted,
}: ProductEditorProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const [name, setName] = useState(product?.name || '')
  const [description, setDescription] = useState(product?.description || '')
  const [type, setType] = useState<ProductType>(product?.type || newType)
  const noun = type === 'service' ? 'service' : 'product'
  const Noun = type === 'service' ? 'Service' : 'Product'
  // A price in the shop's other currency is converted for shoppers. Leaving the field empty keeps it that way.
  const oldPrice = product && product.currency !== currency ? formatMoney(product.price_kobo, product.currency) : null
  const converted = oldPrice && product?.shop_price_kobo != null ? formatMoney(product.shop_price_kobo, currency) : null
  const [price, setPrice] = useState(product && !oldPrice ? String(product.price_kobo / 100) : '')
  const [stock, setStock] = useState(product?.stock != null ? String(product.stock) : '')
  const digitalInputRef = useRef<HTMLInputElement | null>(null)
  const [newFile, setNewFile] = useState<File | null>(null)
  const [fileRemoved, setFileRemoved] = useState(false)
  const [progress, setProgress] = useState<number | null>(null)
  const savedFile = fileRemoved ? null : product?.digital_file
  const digitalFile = newFile || savedFile
  const [location, setLocation] = useState<ServiceLocation>(product?.service_location || 'customer')
  const [serviceAddress, setServiceAddress] = useState(product?.service_address || '')
  const [outOfStock, setOutOfStock] = useState(product?.out_of_stock || false)
  const [isActive, setIsActive] = useState(product ? product.is_active : true)
  const [images, setImages] = useState<{ id: string; url: string }[]>(product?.images || [])
  const [pendingFiles, setPendingFiles] = useState<File[]>([])
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)

  const imagesFull = images.length + pendingFiles.length >= maxImages

  const handleFileSelect = async (files: FileList | null) => {
    if (!files || files.length === 0) return
    const picked = files[0]

    setUploading(true)
    try {
      const file = await compressImage(picked, PRODUCT_IMAGE_SIDE)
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

  const handleDigitalFile = (file: File | undefined) => {
    if (!file) return
    if (file.size === 0) toast.error('This file is empty. Please choose another one.')
    else if (file.size > MAX_DIGITAL_FILE_BYTES) toast.error(`This file is ${fileSize(file.size)}. The limit is 95 MB.`)
    else setNewFile(file)
  }

  /** Saves a change to the digital product's file. */
  const saveDigitalFile = async (saved: ProductItem) => {
    if (type !== 'digital') return saved
    if (newFile) {
      setProgress(0)
      saved = (await uploadDigitalFile(storeId, saved.id, newFile, setProgress)).product
    } else if (fileRemoved && saved.digital_file) {
      saved = (await deleteDigitalFile(storeId, saved.id)).product
    }
    setNewFile(null)
    setFileRemoved(false)
    return saved
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    const parsedPrice = Number(price)
    if (Number.isNaN(parsedPrice) || parsedPrice < 0) {
      toast.error('Enter a valid price.')
      return
    }

    const priceKobo = Math.round(parsedPrice * 100)
    const keepConverting = !!converted && price.trim() === ''
    const parsedStock = type !== 'physical' ? null : stock.trim() === '' ? null : Number(stock)

    setSaving(true)
    try {
      if (product) {
        const res = await updateProduct(storeId, product.id, {
          name: name.trim(),
          description: description.trim() || null,
          type,
          price_kobo: keepConverting ? undefined : priceKobo,
          currency,
          stock: parsedStock,
          out_of_stock: outOfStock,
          is_active: isActive,
          ...(type === 'service' ? { service_location: location, service_address: location === 'customer' ? null : serviceAddress.trim() } : {}),
        })
        onSaved({ ...(await saveDigitalFile(res.product)), images }, false)
        toast.success(`${Noun} saved.`)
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
          ...(type === 'service' ? { service_location: location, service_address: location === 'customer' ? null : serviceAddress.trim() } : {}),
        })
        let latestProduct = res.product
        try {
          for (const file of pendingFiles) {
            const imgRes = await uploadProductImage(storeId, res.product.id, file)
            latestProduct = imgRes.product
          }
          latestProduct = await saveDigitalFile(latestProduct)
        } catch (err) {
          // It exists now, so the next save must change it, not add it again.
          toast.error(`${Noun} added, but not all its files. ${err instanceof Error ? err.message : 'Please add them again.'}`)
          return
        } finally {
          setImages(latestProduct.images)
          setPendingFiles([])
          onSaved(latestProduct, true)
        }
        toast.success(isFirstProduct ? `Congratulations! You added your first ${noun}.` : `${Noun} added.`)
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to save product.')
    } finally {
      setSaving(false)
      setProgress(null)
    }
  }

  const handleDelete = async () => {
    if (!product) return
    setSaving(true)
    try {
      await deleteProduct(storeId, product.id)
      onDeleted(product.id)
      toast.success(`${Noun} deleted.`)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to delete product.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="px-4 pb-6 sm:px-6">
      {/* Panel header */}
      <div className="sticky top-0 z-10 -mx-4 sm:-mx-6 mb-4 flex items-center justify-between gap-3 border-b border-[#e9e9e9] bg-white px-4 sm:px-6 py-3">
        {/* Phones only: the panel fills the screen there, so there is no backdrop to tap. */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close product panel"
          className="tap sm:hidden inline-flex h-8 w-8 items-center justify-center rounded-[4px] border border-neutral-300 bg-white text-neutral-700 hover:bg-neutral-50 transition"
        >
          <span className="material-symbols-rounded text-[18px]">close</span>
        </button>

        <div className="ml-auto flex items-center gap-2">
          {product && (
            <button
              type="button"
              onClick={handleDelete}
              disabled={saving}
              className="tap rounded-[4px] border border-red-200 bg-white px-3.5 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 transition disabled:opacity-50"
            >
              Delete
            </button>
          )}
          <button
            type="submit"
            form="product-editor-form"
            disabled={saving || uploading}
            className="tap rounded-[4px] bg-[#181818] hover:bg-[#363636] px-4 py-1.5 text-xs font-semibold text-white shadow-sm transition disabled:opacity-50"
          >
            {progress !== null ? `Uploading ${progress}%` : saving ? 'Saving…' : 'Save'}
          </button>
        </div>
      </div>

      <div className="flex items-center gap-3 mb-4">
        <Dialog.Title className="min-w-0 break-words text-2xl font-semibold tracking-[-0.03em] text-[#181818]">
          {name.trim() || (product ? `Untitled ${noun}` : `Add ${noun}`)}
        </Dialog.Title>
        <span
          className={`inline-flex shrink-0 items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
            isActive ? 'bg-[#cdfee1] text-[#0c5132]' : 'bg-neutral-200 text-neutral-700'
          }`}
        >
          {isActive ? 'Active' : 'Draft'}
        </span>
      </div>

      <form id="product-editor-form" onSubmit={handleSubmit} className="space-y-4">
        {/* Title & Description card */}
        <div className="rounded-[10px] border border-neutral-200/90 bg-white p-4 sm:p-5 shadow-xs space-y-4">
          <div>
            <label htmlFor="prod-title" className="block text-xs font-semibold text-neutral-800 mb-1.5">
              Title
            </label>
            <input
              id="prod-title"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={type === 'service' ? 'Knotless braids' : 'Short sleeve t-shirt'}
              required
              maxLength={120}
              className="w-full rounded-[4px] border border-neutral-300 px-3 py-2 text-sm text-neutral-900 focus:border-neutral-900 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="prod-desc" className="block text-xs font-semibold text-neutral-800 mb-1.5">
              Description
            </label>
            <div className="rounded-[6px] border border-neutral-300 overflow-hidden focus-within:border-neutral-900">
              <div className="flex flex-wrap items-center gap-3 border-b border-[#e9e9e9] bg-neutral-50/70 px-3 py-2 text-xs text-neutral-600">
                <span className="font-medium text-neutral-700">Paragraph</span>
                <span className="h-3.5 w-px bg-neutral-300" />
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
                placeholder={type === 'service' ? 'What’s included, how long it takes and where…' : 'Describe your product...'}
                className="block min-h-[6rem] max-h-[60dvh] w-full resize-y overflow-y-auto bg-transparent px-3 py-0 text-sm leading-6 text-neutral-900 focus:outline-none"
              />
              </div>
            </div>
            <p
              id="prod-desc-count"
              className={`mt-1.5 text-right text-xs ${
                description.length >= MAX_DESCRIPTION ? 'font-semibold text-red-700' : 'text-[#626262]'
              }`}
            >
              {description.length.toLocaleString('en')} / {MAX_DESCRIPTION.toLocaleString('en')} characters
            </p>
          </div>

          {/* Media */}
          <div>
            <p className="text-xs font-semibold text-neutral-800 mb-2">Media</p>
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
                className="h-28 w-28 rounded-[6px] border border-dashed border-neutral-300 bg-neutral-50/70 hover:bg-neutral-100 flex flex-col items-center justify-center text-[#626262] transition"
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
            <p className="mt-2 text-xs text-[#626262]">
              {imagesFull
                ? `Your plan allows up to ${maxImages} images per ${noun}.`
                : `Up to ${maxImages} images per ${noun}.`}
            </p>
          </div>
        </div>

        {/* Category / Type & Pricing card */}
        <div className="rounded-[10px] border border-neutral-200/90 bg-white p-4 sm:p-5 shadow-xs space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {type !== 'service' && (
              <div>
                <label htmlFor="prod-type" className="block text-xs font-semibold text-neutral-800 mb-1.5">
                  Product type
                </label>
                <Select id="prod-type" value={type} options={TYPE_OPTIONS} onChange={setType} />
              </div>
            )}

            <div>
              <label htmlFor="prod-status" className="block text-xs font-semibold text-neutral-800 mb-1.5">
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

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[#e9e9e9]">
            <div>
              <label htmlFor="prod-price" className="block text-xs font-semibold text-neutral-800 mb-1.5">
                Price ({currency})
              </label>
              <div className="relative">
                <span
                  className={`absolute top-1/2 -translate-y-1/2 text-sm text-[#626262] ${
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
                  required={!converted}
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder={converted ? 'Automatic' : currency === 'USDC' ? '12.50' : '1000.00'}
                  aria-describedby={oldPrice ? 'prod-price-old' : undefined}
                  className={`w-full rounded-[4px] border border-neutral-300 py-2 text-sm text-neutral-900 focus:border-neutral-900 focus:outline-none ${
                    currency === 'USDC' ? 'pl-3 pr-16' : 'pl-7 pr-3'
                  }`}
                />
              </div>
              {oldPrice && (
                <p id="prod-price-old" className={`mt-1.5 text-xs ${converted ? 'text-[#626262]' : 'text-amber-800'}`}>
                  {converted
                    ? `Your price is ${oldPrice}. Shoppers see ${converted}, which follows the exchange rate. Enter a price to fix it in ${CURRENCY_NAME[currency]}.`
                    : `Was ${oldPrice}. Enter a price in ${CURRENCY_NAME[currency]} to show this product in your shop.`}
                </p>
              )}
            </div>

            {type === 'physical' && (
              <div>
                <label htmlFor="prod-stock" className="block text-xs font-semibold text-neutral-800 mb-1.5">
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
                  className="w-full rounded-[4px] border border-neutral-300 px-3 py-2 text-sm text-neutral-900 focus:border-neutral-900 focus:outline-none"
                />
              </div>
            )}
          </div>

          {type === 'service' && (
            <div className="space-y-4">
              <div>
                <label htmlFor="prod-location" className="block text-xs font-semibold text-neutral-800 mb-1.5">
                  Where it happens
                </label>
                <Select id="prod-location" value={location} options={LOCATION_OPTIONS} onChange={setLocation} />
                <p className="mt-1.5 text-xs text-[#626262]">
                  {location === 'customer'
                    ? 'Customers enter their address at checkout, then agree a time with you.'
                    : location === 'shop'
                      ? 'Customers come to you. They agree a time with you after ordering.'
                      : 'Customers pick your address or theirs at checkout, then agree a time with you.'}
                </p>
              </div>
              {location !== 'customer' && (
                <div>
                  <label htmlFor="prod-service-address" className="block text-xs font-semibold text-neutral-800 mb-1.5">
                    Your address
                  </label>
                  <input
                    id="prod-service-address"
                    type="text"
                    required
                    maxLength={300}
                    value={serviceAddress}
                    onChange={(e) => setServiceAddress(e.target.value)}
                    placeholder="12 Allen Avenue, Ikeja, Lagos"
                    aria-describedby="prod-service-address-help"
                    className="w-full rounded-[4px] border border-neutral-300 px-3 py-2 text-sm text-neutral-900 focus:border-neutral-900 focus:outline-none"
                  />
                  <p id="prod-service-address-help" className="mt-1.5 text-xs text-[#626262]">
                    Everyone who visits your shop can see this address.
                  </p>
                </div>
              )}
            </div>
          )}

          {type === 'digital' && (
            <div>
              <p className="block text-xs font-semibold text-neutral-800 mb-1.5">File customers download</p>
              <input
                ref={digitalInputRef}
                type="file"
                aria-label="File customers download"
                onChange={(e) => {
                  handleDigitalFile(e.target.files?.[0])
                  e.target.value = '' // so picking the same file again still works
                }}
                className="hidden"
              />
              {digitalFile ? (
                <div className="flex items-center gap-3 rounded-[4px] border border-neutral-300 px-3 py-2">
                  <span className="material-symbols-rounded text-[20px] text-[#626262]" aria-hidden="true">
                    draft
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm text-neutral-900">{digitalFile.name}</span>
                    <span className="block text-xs text-[#626262]">
                      {fileSize(digitalFile.size)}
                      {newFile && !saving && ' · uploads when you save'}
                    </span>
                  </span>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => digitalInputRef.current?.click()}
                    className="tap text-xs font-semibold text-neutral-800 underline underline-offset-2 disabled:opacity-50"
                  >
                    Replace
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => {
                      setNewFile(null)
                      if (!newFile) setFileRemoved(true)
                    }}
                    className="tap text-xs font-semibold text-red-600 underline underline-offset-2 disabled:opacity-50"
                  >
                    Remove
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => digitalInputRef.current?.click()}
                  className="tap flex w-full items-center justify-center gap-2 rounded-[4px] border border-dashed border-neutral-300 bg-neutral-50/70 px-3 py-4 text-sm font-medium text-neutral-600 transition hover:bg-neutral-100"
                >
                  <span className="material-symbols-rounded text-[20px]" aria-hidden="true">
                    upload_file
                  </span>
                  Upload file
                </button>
              )}
              <p className="mt-1.5 text-xs text-[#626262]">
                Any file up to 95 MB, kept private. Customers can download it once they’ve paid online, on the page and
                from their email. If you arrange payment on WhatsApp, send it yourself.
              </p>
            </div>
          )}

          <div className="flex items-center justify-between gap-4 border-t border-[#e9e9e9] pt-4">
            <div className="min-w-0">
              <p className="text-xs font-semibold text-neutral-800">Out of stock</p>
              <p id="prod-out-of-stock-help" className="mt-0.5 text-xs text-[#626262]">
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

const fileSize = (bytes: number) =>
  bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / (1024 * 1024)).toFixed(1)} MB`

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
    <div className="relative h-28 w-28 overflow-hidden rounded-[6px] border border-[#e9e9e9] bg-neutral-50">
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
        <img src={src} alt="" className="h-24 w-24 rounded-[6px] border border-[#e9e9e9] bg-neutral-50 object-cover" />
      </ConfirmDialog>
    </div>
  )
}
