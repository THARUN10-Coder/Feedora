import { useState } from 'react'
import { AlertCircle, CalendarClock, Image, Loader2, MapPin, Package, ShieldCheck } from 'lucide-react'
import { FOOD_CATEGORIES, QUANTITY_UNITS } from '../utils/donationHelpers'
import FoodSafetyBanner from './FoodSafetyBanner'

function toDateTimeLocalValue(isoString) {
  if (!isoString) return ''
  const d = new Date(isoString)
  if (Number.isNaN(d.getTime())) return ''
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

function isValidHttpUrl(value) {
  try {
    const url = new URL(value)
    return url.protocol === 'http:' || url.protocol === 'https:'
  } catch {
    return false
  }
}

function validateDonationForm(values, mode) {
  const errors = {}

  if (!values.foodName.trim() || values.foodName.trim().length < 2) {
    errors.foodName = 'Food name is required (at least 2 characters).'
  }
  if (!values.foodCategory.trim() || values.foodCategory.trim().length < 2) {
    errors.foodCategory = 'Food category is required.'
  }
  if (!values.description.trim()) {
    errors.description = 'Description is required.'
  }

  const qty = Number(values.quantity)
  if (!values.quantity || Number.isNaN(qty) || qty <= 0) {
    errors.quantity = 'Quantity must be greater than 0.'
  }
  if (!values.quantityUnit.trim()) {
    errors.quantityUnit = 'Quantity unit is required.'
  }

  if (!values.preparationTime) {
    errors.preparationTime = 'Preparation time is required.'
  }
  if (!values.packingTime) {
    errors.packingTime = 'Packing time is required.'
  }
  if (!values.collectionDeadline) {
    errors.collectionDeadline = 'Collection deadline is required.'
  }

  if (values.preparationTime && values.packingTime) {
    const prep = new Date(values.preparationTime)
    const pack = new Date(values.packingTime)
    if (pack < prep) {
      errors.packingTime = 'Packing time cannot be earlier than preparation time.'
    }
  }

  if (values.packingTime && values.collectionDeadline) {
    const pack = new Date(values.packingTime)
    const deadline = new Date(values.collectionDeadline)
    if (deadline <= pack) {
      errors.collectionDeadline = 'Collection deadline must be after packing time.'
    } else if (deadline <= new Date()) {
      errors.collectionDeadline = 'Collection deadline must be in the future.'
    }
  } else if (values.collectionDeadline && new Date(values.collectionDeadline) <= new Date()) {
    errors.collectionDeadline = 'Collection deadline must be in the future.'
  }

  if (!values.pickupAddress.trim() || values.pickupAddress.trim().length < 3) {
    errors.pickupAddress = 'Pickup address is required (at least 3 characters).'
  }

  const hasLat = values.latitude.trim() !== ''
  const hasLng = values.longitude.trim() !== ''
  if (hasLat !== hasLng) {
    errors.location = 'Provide both latitude and longitude, or leave both blank.'
  } else if (hasLat && hasLng) {
    const lat = Number(values.latitude)
    const lng = Number(values.longitude)
    if (Number.isNaN(lat) || lat < -90 || lat > 90) {
      errors.location = 'Latitude must be between -90 and 90.'
    } else if (Number.isNaN(lng) || lng < -180 || lng > 180) {
      errors.location = 'Longitude must be between -180 and 180.'
    }
  }

  if (values.imageUrl.trim() && !isValidHttpUrl(values.imageUrl.trim())) {
    errors.imageUrl = 'Enter a valid HTTP or HTTPS image URL.'
  }

  if (mode === 'create' && !values.safetyConfirmed) {
    errors.safetyConfirmed =
      'Please confirm that the food is fresh, safely stored, and accurately described.'
  }

  return errors
}

function DonationForm({
  mode = 'create',
  initialValues = null,
  onSubmit,
  submitError = null,
  isSubmitting = false,
  cancelAction = null,
}) {
  const [form, setForm] = useState(() => ({
    foodName: initialValues?.food_name || '',
    foodCategory: initialValues?.food_category || FOOD_CATEGORIES[0],
    description: initialValues?.description || '',
    quantity: initialValues?.quantity !== undefined ? String(initialValues.quantity) : '',
    quantityUnit: initialValues?.quantity_unit || 'meals',
    preparationTime: toDateTimeLocalValue(initialValues?.preparation_time),
    packingTime: toDateTimeLocalValue(initialValues?.packing_time),
    collectionDeadline: toDateTimeLocalValue(initialValues?.collection_deadline),
    pickupAddress: initialValues?.pickup_address || '',
    latitude:
      initialValues?.location?.latitude !== undefined
        ? String(initialValues.location.latitude)
        : '',
    longitude:
      initialValues?.location?.longitude !== undefined
        ? String(initialValues.location.longitude)
        : '',
    imageUrl: initialValues?.image_url || '',
    safetyConfirmed:
      mode === 'edit' ? Boolean(initialValues?.safety_confirmed ?? true) : false,
  }))
  const [fieldErrors, setFieldErrors] = useState({})

  const handleChange = (field) => (event) => {
    const value = event.target.type === 'checkbox' ? event.target.checked : event.target.value
    setForm((prev) => ({ ...prev, [field]: value }))
    setFieldErrors((prev) => {
      const next = { ...prev }
      delete next[field]
      if (field === 'latitude' || field === 'longitude') delete next.location
      return next
    })
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    const errors = validateDonationForm(form, mode)
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors)
      return
    }

    const payload = {
      food_name: form.foodName.trim(),
      food_category: form.foodCategory.trim(),
      description: form.description.trim(),
      quantity: Number(form.quantity),
      quantity_unit: form.quantityUnit.trim(),
      preparation_time: new Date(form.preparationTime).toISOString(),
      packing_time: new Date(form.packingTime).toISOString(),
      collection_deadline: new Date(form.collectionDeadline).toISOString(),
      pickup_address: form.pickupAddress.trim(),
      location:
        form.latitude.trim() !== '' && form.longitude.trim() !== ''
          ? {
              latitude: Number(form.latitude),
              longitude: Number(form.longitude),
            }
          : null,
      image_url: form.imageUrl.trim() ? form.imageUrl.trim() : null,
      ...(mode === 'create' ? { safety_confirmed: form.safetyConfirmed } : {}),
    }

    await onSubmit(payload)
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6">
      {submitError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
          <span>{submitError}</span>
        </div>
      )}

      <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-[0_2px_12px_rgba(28,25,23,0.04)]">
        <div className="mb-5 flex items-center gap-2.5 border-b border-stone-100 pb-4">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
            <Package className="h-4 w-4" />
          </span>
          <div>
            <h2 className="text-base font-semibold text-stone-900">
              Food Details
            </h2>
            <p className="text-xs text-stone-600">
              Describe the surplus food and available quantity clearly.
            </p>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="donation-food-name"
              className="mb-1.5 block text-sm font-medium text-stone-700"
            >
              Food name *
            </label>
            <input
              id="donation-food-name"
              name="foodName"
              type="text"
              value={form.foodName}
              onChange={handleChange('foodName')}
              placeholder="e.g., Vegetable Pulao & Dal"
              aria-invalid={Boolean(fieldErrors.foodName)}
              className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-900 placeholder-stone-400 transition focus:border-amber-700 focus:ring-2 focus:ring-amber-700/15 focus:outline-none"
            />
            {fieldErrors.foodName && (
              <p className="mt-1 text-xs text-rose-600">{fieldErrors.foodName}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="donation-food-category"
              className="mb-1.5 block text-sm font-medium text-stone-700"
            >
              Food category *
            </label>
            <select
              id="donation-food-category"
              name="foodCategory"
              value={form.foodCategory}
              onChange={handleChange('foodCategory')}
              aria-invalid={Boolean(fieldErrors.foodCategory)}
              className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-900 transition focus:border-amber-700 focus:ring-2 focus:ring-amber-700/15 focus:outline-none"
            >
              {FOOD_CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
            {fieldErrors.foodCategory && (
              <p className="mt-1 text-xs text-rose-600">
                {fieldErrors.foodCategory}
              </p>
            )}
          </div>

          <div className="sm:col-span-2">
            <label
              htmlFor="donation-description"
              className="mb-1.5 block text-sm font-medium text-stone-700"
            >
              Description *
            </label>
            <textarea
              id="donation-description"
              name="description"
              rows={3}
              value={form.description}
              onChange={handleChange('description')}
              placeholder="Include packaging details, dietary notes (veg/non-veg), or handling instructions."
              aria-invalid={Boolean(fieldErrors.description)}
              className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-900 placeholder-stone-400 transition focus:border-amber-700 focus:ring-2 focus:ring-amber-700/15 focus:outline-none"
            />
            {fieldErrors.description && (
              <p className="mt-1 text-xs text-rose-600">
                {fieldErrors.description}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="donation-quantity"
              className="mb-1.5 block text-sm font-medium text-stone-700"
            >
              Quantity *
            </label>
            <input
              id="donation-quantity"
              name="quantity"
              type="number"
              min="0.1"
              step="any"
              value={form.quantity}
              onChange={handleChange('quantity')}
              placeholder="e.g., 25"
              aria-invalid={Boolean(fieldErrors.quantity)}
              className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-900 placeholder-stone-400 transition focus:border-amber-700 focus:ring-2 focus:ring-amber-700/15 focus:outline-none"
            />
            {fieldErrors.quantity && (
              <p className="mt-1 text-xs text-rose-600">{fieldErrors.quantity}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="donation-quantity-unit"
              className="mb-1.5 block text-sm font-medium text-stone-700"
            >
              Quantity unit *
            </label>
            <select
              id="donation-quantity-unit"
              name="quantityUnit"
              value={form.quantityUnit}
              onChange={handleChange('quantityUnit')}
              aria-invalid={Boolean(fieldErrors.quantityUnit)}
              className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-900 transition focus:border-amber-700 focus:ring-2 focus:ring-amber-700/15 focus:outline-none"
            >
              {QUANTITY_UNITS.map((unit) => (
                <option key={unit} value={unit}>
                  {unit}
                </option>
              ))}
            </select>
            {fieldErrors.quantityUnit && (
              <p className="mt-1 text-xs text-rose-600">
                {fieldErrors.quantityUnit}
              </p>
            )}
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-[0_2px_12px_rgba(28,25,23,0.04)]">
        <div className="mb-5 flex items-center gap-2.5 border-b border-stone-100 pb-4">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
            <CalendarClock className="h-4 w-4" />
          </span>
          <div>
            <h2 className="text-base font-semibold text-stone-900">
              Preparation &amp; Pickup Schedule
            </h2>
            <p className="text-xs text-stone-600">
              Collection deadline must be in the future and after packing time.
            </p>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label
              htmlFor="donation-prep-time"
              className="mb-1.5 block text-sm font-medium text-stone-700"
            >
              Preparation time *
            </label>
            <input
              id="donation-prep-time"
              name="preparationTime"
              type="datetime-local"
              value={form.preparationTime}
              onChange={handleChange('preparationTime')}
              aria-invalid={Boolean(fieldErrors.preparationTime)}
              className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2.5 text-sm text-stone-900 transition focus:border-amber-700 focus:ring-2 focus:ring-amber-700/15 focus:outline-none"
            />
            {fieldErrors.preparationTime && (
              <p className="mt-1 text-xs text-rose-600">
                {fieldErrors.preparationTime}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="donation-pack-time"
              className="mb-1.5 block text-sm font-medium text-stone-700"
            >
              Packing time *
            </label>
            <input
              id="donation-pack-time"
              name="packingTime"
              type="datetime-local"
              value={form.packingTime}
              onChange={handleChange('packingTime')}
              aria-invalid={Boolean(fieldErrors.packingTime)}
              className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2.5 text-sm text-stone-900 transition focus:border-amber-700 focus:ring-2 focus:ring-amber-700/15 focus:outline-none"
            />
            {fieldErrors.packingTime && (
              <p className="mt-1 text-xs text-rose-600">
                {fieldErrors.packingTime}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="donation-deadline"
              className="mb-1.5 block text-sm font-medium text-stone-700"
            >
              Collection deadline *
            </label>
            <input
              id="donation-deadline"
              name="collectionDeadline"
              type="datetime-local"
              value={form.collectionDeadline}
              onChange={handleChange('collectionDeadline')}
              aria-invalid={Boolean(fieldErrors.collectionDeadline)}
              className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2.5 text-sm text-stone-900 transition focus:border-amber-700 focus:ring-2 focus:ring-amber-700/15 focus:outline-none"
            />
            {fieldErrors.collectionDeadline && (
              <p className="mt-1 text-xs text-rose-600">
                {fieldErrors.collectionDeadline}
              </p>
            )}
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-[0_2px_12px_rgba(28,25,23,0.04)]">
        <div className="mb-5 flex items-center gap-2.5 border-b border-stone-100 pb-4">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
            <MapPin className="h-4 w-4" />
          </span>
          <div>
            <h2 className="text-base font-semibold text-stone-900">
              Pickup Location &amp; Media
            </h2>
            <p className="text-xs text-stone-600">
              Coordinates and food image URL are optional.
            </p>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label
              htmlFor="donation-pickup-address"
              className="mb-1.5 block text-sm font-medium text-stone-700"
            >
              Pickup address *
            </label>
            <input
              id="donation-pickup-address"
              name="pickupAddress"
              type="text"
              value={form.pickupAddress}
              onChange={handleChange('pickupAddress')}
              placeholder="12 MG Road, Indiranagar, Bengaluru"
              aria-invalid={Boolean(fieldErrors.pickupAddress)}
              className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-900 placeholder-stone-400 transition focus:border-amber-700 focus:ring-2 focus:ring-amber-700/15 focus:outline-none"
            />
            {fieldErrors.pickupAddress && (
              <p className="mt-1 text-xs text-rose-600">
                {fieldErrors.pickupAddress}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="donation-latitude"
              className="mb-1.5 block text-sm font-medium text-stone-700"
            >
              Latitude (optional)
            </label>
            <input
              id="donation-latitude"
              name="latitude"
              type="number"
              step="any"
              value={form.latitude}
              onChange={handleChange('latitude')}
              placeholder="e.g., 12.9716"
              className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-900 placeholder-stone-400 transition focus:border-amber-700 focus:ring-2 focus:ring-amber-700/15 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="donation-longitude"
              className="mb-1.5 block text-sm font-medium text-stone-700"
            >
              Longitude (optional)
            </label>
            <input
              id="donation-longitude"
              name="longitude"
              type="number"
              step="any"
              value={form.longitude}
              onChange={handleChange('longitude')}
              placeholder="e.g., 77.5946"
              className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-900 placeholder-stone-400 transition focus:border-amber-700 focus:ring-2 focus:ring-amber-700/15 focus:outline-none"
            />
          </div>
          {fieldErrors.location && (
            <p className="text-xs text-rose-600 sm:col-span-2">
              {fieldErrors.location}
            </p>
          )}

          <div className="sm:col-span-2">
            <label
              htmlFor="donation-image-url"
              className="mb-1.5 block text-sm font-medium text-stone-700"
            >
              Image URL (optional)
            </label>
            <div className="relative">
              <Image className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-stone-400" />
              <input
                id="donation-image-url"
                name="imageUrl"
                type="url"
                value={form.imageUrl}
                onChange={handleChange('imageUrl')}
                placeholder="https://example.com/surplus-food.jpg"
                aria-invalid={Boolean(fieldErrors.imageUrl)}
                className="w-full rounded-xl border border-stone-300 bg-white py-2.5 pr-3.5 pl-9 text-sm text-stone-900 placeholder-stone-400 transition focus:border-amber-700 focus:ring-2 focus:ring-amber-700/15 focus:outline-none"
              />
            </div>
            {fieldErrors.imageUrl && (
              <p className="mt-1 text-xs text-rose-600">{fieldErrors.imageUrl}</p>
            )}
          </div>
        </div>
      </div>

      <div className="space-y-4 rounded-2xl border border-stone-200 bg-white p-6 shadow-[0_2px_12px_rgba(28,25,23,0.04)]">
        <div className="flex items-center gap-2.5 border-b border-stone-100 pb-4">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
            <ShieldCheck className="h-4 w-4" />
          </span>
          <div>
            <h2 className="text-base font-semibold text-stone-900">
              Food Safety &amp; Deadline Confirmation
            </h2>
            <p className="text-xs text-stone-600">
              All timestamps are validated on the server in UTC.
            </p>
          </div>
        </div>

        <FoodSafetyBanner variant="donor" />

        {mode === 'create' ? (
          <div>
            <label
              htmlFor="donation-safety-confirmed"
              className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition ${
                form.safetyConfirmed
                  ? 'border-amber-300 bg-amber-50/70'
                  : 'border-stone-200 bg-[#FAF8F5] hover:border-amber-200'
              }`}
            >
              <input
                id="donation-safety-confirmed"
                name="safetyConfirmed"
                type="checkbox"
                checked={form.safetyConfirmed}
                onChange={handleChange('safetyConfirmed')}
                aria-invalid={Boolean(fieldErrors.safetyConfirmed)}
                className="mt-0.5 h-4 w-4 rounded border-stone-300 text-amber-700 focus:ring-amber-700"
              />
              <span className="text-sm leading-relaxed text-stone-800">
                <strong className="font-semibold text-stone-900">
                  I confirm
                </strong>{' '}
                that this donated food is fresh, hygienically prepared and packed,
                stored safely, and that the preparation time, packing time, and
                collection deadline above are accurate. I understand Feedora does
                not certify food safety. *
              </span>
            </label>
            {fieldErrors.safetyConfirmed && (
              <p className="mt-1.5 text-xs text-rose-600">
                {fieldErrors.safetyConfirmed}
              </p>
            )}
          </div>
        ) : (
          <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-3 text-xs font-medium text-emerald-900">
            <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-700" />
            <span>
              Donor food safety confirmation was recorded when this donation was
              created.
            </span>
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-end gap-3">
        {cancelAction}
        <button
          type="submit"
          disabled={isSubmitting}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-amber-700 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-amber-800 disabled:cursor-not-allowed disabled:opacity-65"
        >
          {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
          {isSubmitting
            ? mode === 'edit'
              ? 'Saving changes...'
              : 'Publishing donation...'
            : mode === 'edit'
              ? 'Save Changes'
              : 'Create Donation'}
        </button>
      </div>
    </form>
  )
}

export default DonationForm
