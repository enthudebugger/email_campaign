'use client'

import { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { format } from 'date-fns'
import Link from 'next/link'

interface Campaign {
  id: string
  name: string
  status: string
  scheduled_at: string | null
  sent_at: string | null
  created_at: string
  templates: { id: string; name: string; subject: string; body: string } | null
  email_tracking: Array<{
    id: string
    email: string
    status: string
    sent_at: string | null
    opened_at: string | null
    clicked_at: string | null
  }>
}

export default function CampaignDetailPage() {
  const params = useParams()
  const router = useRouter()
  const id = params.id as string
  const [campaign, setCampaign] = useState<Campaign | null>(null)
  const [loading, setLoading] = useState(true)
  const [sending, setSending] = useState(false)

  useEffect(() => {
    fetchCampaign()
  }, [id])

  const fetchCampaign = async () => {
    try {
      const response = await fetch(`/api/campaigns`)
      const data = await response.json()
      const found = data.find((c: Campaign) => c.id === id)
      setCampaign(found || null)
    } catch (error) {
      console.error('Error fetching campaign:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleSend = async () => {
    const isResend = campaign?.status === 'failed'
    if (!confirm(isResend ? 'Resend this campaign? This will try sending again to all contacts.' : 'Are you sure you want to send this campaign? This action cannot be undone.')) {
      return
    }

    setSending(true)
    try {
      const response = await fetch(`/api/campaigns/${id}/send`, {
        method: 'POST',
      })

      if (response.ok) {
        const result = await response.json()
        alert(`Campaign sent! ${result.sent} emails sent, ${result.failed} failed.`)
        fetchCampaign()
      } else {
        const error = await response.json()
        alert(error.error || 'Failed to send campaign')
      }
    } catch (error) {
      console.error('Error sending campaign:', error)
      alert('Failed to send campaign')
    } finally {
      setSending(false)
    }
  }

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="text-center">Loading...</div>
      </div>
    )
  }

  if (!campaign) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="text-center text-red-600">Campaign not found</div>
      </div>
    )
  }

  const template = Array.isArray(campaign.templates) 
    ? campaign.templates[0] 
    : campaign.templates

  const tracking = campaign.email_tracking || []
  const stats = {
    total: tracking.length,
    sent: tracking.filter(t => ['sent', 'delivered', 'opened', 'clicked'].includes(t.status)).length,
    opened: tracking.filter(t => ['opened', 'clicked'].includes(t.status)).length,
    clicked: tracking.filter(t => t.status === 'clicked').length,
    failed: tracking.filter(t => t.status === 'failed' || t.status === 'bounced').length,
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-8">
      <div className="mb-6 sm:mb-8">
        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">{campaign.name}</h1>
            <p className="mt-2 text-sm text-gray-600">
              Created {format(new Date(campaign.created_at), 'MMM d, yyyy')}
            </p>
          </div>
          {(campaign.status === 'draft' || campaign.status === 'failed') && (
            <button
              onClick={handleSend}
              disabled={sending}
              className={`px-4 py-2 rounded-md disabled:opacity-50 text-sm sm:text-base w-full sm:w-auto font-medium ${
                campaign.status === 'failed'
                  ? 'bg-amber-600 text-white hover:bg-amber-700'
                  : 'bg-blue-600 text-white hover:bg-blue-700'
              }`}
            >
              {sending ? 'Sending...' : campaign.status === 'failed' ? 'Resend Campaign' : 'Send Campaign'}
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:gap-6 lg:grid-cols-3 mb-6 sm:mb-8">
        <div className="bg-white shadow rounded-lg p-4 sm:p-6">
          <h2 className="text-base sm:text-lg font-medium text-gray-900 mb-4">Campaign Info</h2>
          <div className="space-y-2 text-sm">
            <div>
              <span className="text-gray-500">Status:</span>
              <span className={`ml-2 px-2 py-1 rounded-full text-xs font-semibold ${
                campaign.status === 'completed'
                  ? 'bg-green-100 text-green-800'
                  : campaign.status === 'sending'
                  ? 'bg-yellow-100 text-yellow-800'
                  : campaign.status === 'failed'
                  ? 'bg-red-100 text-red-800'
                  : 'bg-gray-100 text-gray-800'
              }`}>
                {campaign.status === 'completed' ? 'sent' : campaign.status === 'draft' ? 'draft' : campaign.status}
              </span>
            </div>
            {template && (
              <div>
                <span className="text-gray-500">Template:</span>
                <span className="ml-2 text-gray-900">{template.name}</span>
              </div>
            )}
            {campaign.sent_at && (
              <div>
                <span className="text-gray-500">Sent:</span>
                <span className="ml-2 text-gray-900">
                  {format(new Date(campaign.sent_at), 'MMM d, yyyy HH:mm')}
                </span>
              </div>
            )}
          </div>
        </div>

        <div className="bg-white shadow rounded-lg p-4 sm:p-6">
          <h2 className="text-base sm:text-lg font-medium text-gray-900 mb-4">Statistics</h2>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-gray-500">Total Emails:</span>
              <span className="font-semibold">{stats.total}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Sent:</span>
              <span className="font-semibold text-green-600">{stats.sent}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Opened:</span>
              <span className="font-semibold text-blue-600">{stats.opened}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Clicked:</span>
              <span className="font-semibold text-purple-600">{stats.clicked}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Failed:</span>
              <span className="font-semibold text-red-600">{stats.failed}</span>
            </div>
          </div>
        </div>

        <div className="bg-white shadow rounded-lg p-4 sm:p-6">
          <h2 className="text-base sm:text-lg font-medium text-gray-900 mb-4">Template Preview</h2>
          {template ? (
            <div className="text-sm">
              <div className="mb-2">
                <span className="text-gray-500">Subject:</span>
                <span className="ml-2 text-gray-900">{template.subject}</span>
              </div>
              <div className="mt-4 p-3 bg-gray-50 rounded border border-gray-200 max-h-40 overflow-y-auto">
                <div dangerouslySetInnerHTML={{ __html: template.body }} />
              </div>
            </div>
          ) : (
            <p className="text-sm text-gray-500">No template selected</p>
          )}
        </div>
      </div>

      {tracking.length > 0 && (
        <div className="bg-white shadow rounded-lg overflow-hidden">
          <div className="px-4 sm:px-6 py-4 border-b border-gray-200">
            <h2 className="text-base sm:text-lg font-medium text-gray-900">Email Tracking</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 sm:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Email
                  </th>
                  <th className="px-4 sm:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-4 sm:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Sent
                  </th>
                  <th className="px-4 sm:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Opened
                  </th>
                  <th className="px-4 sm:px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Clicked
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {tracking.map((track) => (
                  <tr key={track.id}>
                    <td className="px-4 sm:px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {track.email}
                    </td>
                    <td className="px-4 sm:px-6 py-4 whitespace-nowrap">
                      <span
                        className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                          track.status === 'sent' || track.status === 'delivered'
                            ? 'bg-green-100 text-green-800'
                            : track.status === 'opened' || track.status === 'clicked'
                            ? 'bg-blue-100 text-blue-800'
                            : track.status === 'failed' || track.status === 'bounced'
                            ? 'bg-red-100 text-red-800'
                            : 'bg-gray-100 text-gray-800'
                        }`}
                      >
                        {track.status}
                      </span>
                    </td>
                    <td className="px-4 sm:px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {track.sent_at ? format(new Date(track.sent_at), 'MMM d, HH:mm') : '-'}
                    </td>
                    <td className="px-4 sm:px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {track.opened_at ? format(new Date(track.opened_at), 'MMM d, HH:mm') : '-'}
                    </td>
                    <td className="px-4 sm:px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {track.clicked_at ? format(new Date(track.clicked_at), 'MMM d, HH:mm') : '-'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}

