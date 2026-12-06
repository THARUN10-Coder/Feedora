import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Activity,
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  RefreshCw,
  Server,
} from 'lucide-react'
import { API_BASE_URL } from '../services/api'
import { checkBackendHealth } from '../services/healthService'

function DevStatus() {
  const [status, setStatus] = useState('checking')
  const [healthData, setHealthData] = useState(null)
  const [errorInfo, setErrorInfo] = useState(null)
  const [checkedAt, setCheckedAt] = useState(null)

  const performHealthCheck = useCallback(async () => {
    try {
      const data = await checkBackendHealth()
      return { ok: true, data }
    } catch (err) {
      return {
        ok: false,
        error: {
          message: err.message,
          status: err.status ?? null,
          isNetworkError: Boolean(err.isNetworkError),
        },
      }
    }
  }, [])

  const handleRetest = async () => {
    setStatus('checking')
    setErrorInfo(null)
    const result = await performHealthCheck()
    if (result.ok) {
      setHealthData(result.data)
      setStatus('connected')
    } else {
      setHealthData(null)
      setErrorInfo(result.error)
      setStatus('error')
    }
    setCheckedAt(new Date().toLocaleTimeString())
  }

  useEffect(() => {
    let active = true
    performHealthCheck().then((result) => {
      if (!active) return
      if (result.ok) {
        setHealthData(result.data)
        setErrorInfo(null)
        setStatus('connected')
      } else {
        setHealthData(null)
        setErrorInfo(result.error)
        setStatus('error')
      }
      setCheckedAt(new Date().toLocaleTimeString())
    })
    return () => {
      active = false
    }
  }, [performHealthCheck])

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-10 text-slate-900 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-2xl">
        <div className="mb-6 flex items-center justify-between">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 transition hover:text-emerald-700"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Home
          </Link>
          <span className="rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-medium text-amber-800">
            Temporary Dev Page
          </span>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-5">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
                <Server className="h-5 w-5" />
              </span>
              <div>
                <h1 className="text-lg font-semibold text-slate-900">
                  Backend Connectivity Test
                </h1>
                <p className="text-sm text-slate-500">
                  Target: <code className="text-slate-700">{API_BASE_URL}/api/health</code>
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleRetest}
              disabled={status === 'checking'}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <RefreshCw
                className={`h-4 w-4 ${status === 'checking' ? 'animate-spin' : ''}`}
              />
              Re-test
            </button>
          </div>

          <div className="mt-6">
            {status === 'checking' && (
              <div className="flex items-center gap-3 rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700">
                <Activity className="h-5 w-5 animate-pulse text-emerald-600" />
                <span>Connecting to FastAPI backend...</span>
              </div>
            )}

            {status === 'connected' && healthData && (
              <div className="space-y-4">
                <div className="flex items-center gap-3 rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-emerald-900">
                  <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
                  <div>
                    <p className="text-sm font-semibold">
                      Backend Connected ({healthData.status})
                    </p>
                    <p className="text-xs text-emerald-800">
                      {healthData.message}
                      {checkedAt ? ` • Checked at ${checkedAt}` : ''}
                    </p>
                  </div>
                </div>

                <div className="rounded-lg border border-slate-200 bg-slate-900 p-4 text-xs text-slate-100">
                  <div className="mb-2 font-semibold text-slate-400">
                    GET /api/health JSON Response
                  </div>
                  <pre className="overflow-x-auto leading-relaxed">
                    {JSON.stringify(healthData, null, 2)}
                  </pre>
                </div>
              </div>
            )}

            {status === 'error' && errorInfo && (
              <div className="rounded-lg border border-rose-200 bg-rose-50 p-4 text-rose-900">
                <div className="flex items-start gap-3">
                  <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
                  <div className="space-y-1">
                    <p className="text-sm font-semibold">
                      Backend Connection Failed
                      {errorInfo.status ? ` (HTTP ${errorInfo.status})` : ''}
                    </p>
                    <p className="text-sm text-rose-800">{errorInfo.message}</p>
                    {checkedAt && (
                      <p className="text-xs text-rose-700">
                        Last attempted at {checkedAt}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default DevStatus
