import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { AlertCircle, ArrowLeft, Loader2, Lock } from 'lucide-react'
import DonationForm from '../../components/DonationForm'
import { isDonationEditable } from '../../utils/donationHelpers'
import { getDonationById, updateDonation } from '../../services/donationService'

function EditDonation() {
  const { donationId } = useParams()
  const navigate = useNavigate()

  const [donation, setDonation] = useState(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(null)
  const [submitError, setSubmitError] = useState(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isExpired, setIsExpired] = useState(false)

  useEffect(() => {
    let active = true
    getDonationById(donationId)
      .then((data) => {
        if (!active) return
        setDonation(data)
        setIsExpired(new Date(data.collection_deadline) <= new Date())
        setLoadError(null)
      })
      .catch((err) => {
        if (!active) return
        setLoadError(err.message || 'Unable to load donation for editing.')
      })
      .finally(() => {
        if (!active) return
        setLoading(false)
      })

    return () => {
      active = false
    }
  }, [donationId])

  const handleUpdate = async (payload) => {
    setSubmitError(null)
    setIsSubmitting(true)
    try {
      const updated = await updateDonation(donationId, payload)
      navigate(`/donor/donations/${donationId}`, {
        replace: true,
        state: {
          flashSuccess: `Donation "${updated.food_name}" updated successfully.`,
        },
      })
    } catch (err) {
      setSubmitError(err.message || 'Failed to update donation.')
    } finally {
      setIsSubmitting(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center rounded-2xl border border-stone-200 bg-white p-12 text-sm font-medium text-stone-600 shadow-[0_2px_12px_rgba(28,25,23,0.04)]">
        <Loader2 className="mr-2.5 h-5 w-5 animate-spin text-amber-700" />
        <span>Loading donation...</span>
      </div>
    )
  }

  if (loadError) {
    return (
      <div className="space-y-4">
        <Link
          to="/donor/donations"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-stone-600 hover:text-amber-700"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to My Donations
        </Link>
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-800"
        >
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
          <span>{loadError}</span>
        </div>
      </div>
    )
  }

  if (!donation) return null

  if (!isDonationEditable(donation.status) || isExpired) {
    return (
      <div className="space-y-4">
        <Link
          to={`/donor/donations/${donationId}`}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-stone-600 hover:text-amber-700"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Donation Details
        </Link>
        <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-900">
          <Lock className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
          <div>
            <p className="font-semibold">Editing locked</p>
            <p className="mt-1">
              {isExpired && isDonationEditable(donation.status) ? (
                'This donation has passed its collection deadline and can no longer be edited.'
              ) : (
                <>
                  Donations with status{' '}
                  <span className="font-semibold capitalize">{donation.status}</span>{' '}
                  cannot be edited.
                </>
              )}
            </p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            to={`/donor/donations/${donationId}`}
            className="mb-2 inline-flex items-center gap-1.5 text-sm font-medium text-stone-600 hover:text-amber-700"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Details
          </Link>
          <h2 className="text-xl font-bold tracking-tight text-stone-900">
            Edit Donation: {donation.food_name}
          </h2>
        </div>
      </div>

      <DonationForm
        mode="edit"
        initialValues={donation}
        onSubmit={handleUpdate}
        submitError={submitError}
        isSubmitting={isSubmitting}
        cancelAction={
          <Link
            to={`/donor/donations/${donationId}`}
            className="rounded-xl border border-stone-300 bg-white px-4 py-2.5 text-sm font-semibold text-stone-700 transition hover:bg-amber-50"
          >
            Cancel
          </Link>
        }
      />
    </div>
  )
}

export default EditDonation
