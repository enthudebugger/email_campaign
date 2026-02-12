'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { format } from 'date-fns'

interface Campaign {
  id: string
  name: string
  status: string
  scheduled_at: string | null
  sent_at: string | null
  created_at: string
  templates: { name: string } | null
  campaign_contacts: { contact_id: string }[]
}

export default function CampaignsPage() {
  const router = useRouter()
  const [campaigns, setCampaigns] = useState<Campaign[]>([])
  const [loading, setLoading] = useState(true)
  const [deleting, setDeleting] = useState<string | null>(null)
  const [selectedCampaigns, setSelectedCampaigns] = useState<Set<string>>(new Set())
  const [bulkDeleting, setBulkDeleting] = useState(false)

  useEffect(() => {
    fetchCampaigns()
  }, [])

  const fetchCampaigns = async () => {
    try {
      const response = await fetch('/api/campaigns')
      const data = await response.json()
      setCampaigns(data)
    } catch (error) {
      console.error('Error fetching campaigns:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleSend = async (id: string) => {
    if (!confirm('Are you sure you want to send this campaign? This action cannot be undone.')) {
      return
    }

    try {
      const response = await fetch(`/api/campaigns/${id}/send`, {
        method: 'POST',
      })

      if (response.ok) {
        const result = await response.json()
        alert(`Campaign sent! ${result.sent} emails sent, ${result.failed} failed.`)
        fetchCampaigns()
      } else {
        const error = await response.json()
        alert(error.error || 'Failed to send campaign')
      }
    } catch (error) {
      console.error('Error sending campaign:', error)
      alert('Failed to send campaign')
    }
  }

  const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
      setSelectedCampaigns(new Set(campaigns.map(c => c.id)))
    } else {
      setSelectedCampaigns(new Set())
    }
  }

  const handleSelectCampaign = (campaignId: string) => {
    const newSelected = new Set(selectedCampaigns)
    if (newSelected.has(campaignId)) {
      newSelected.delete(campaignId)
    } else {
      newSelected.add(campaignId)
    }
    setSelectedCampaigns(newSelected)
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this campaign? This action cannot be undone.')) {
      return
    }

    setDeleting(id)
    try {
      const response = await fetch(`/api/campaigns/${id}`, {
        method: 'DELETE',
      })

      if (response.ok) {
        alert('Campaign deleted successfully')
        setSelectedCampaigns(prev => {
          const newSet = new Set(prev)
          newSet.delete(id)
          return newSet
        })
        fetchCampaigns()
      } else {
        const error = await response.json()
        alert(error.error || 'Failed to delete campaign')
      }
    } catch (error) {
      console.error('Error deleting campaign:', error)
      alert('Failed to delete campaign')
    } finally {
      setDeleting(null)
    }
  }

  const handleBulkDelete = async () => {
    if (selectedCampaigns.size === 0) {
      alert('Please select at least one campaign to delete')
      return
    }

    if (!confirm(`Are you sure you want to delete ${selectedCampaigns.size} campaign(s)? This action cannot be undone.`)) {
      return
    }

    setBulkDeleting(true)
    try {
      const ids = Array.from(selectedCampaigns).join(',')
      const response = await fetch(`/api/campaigns?ids=${ids}`, {
        method: 'DELETE',
      })

      if (response.ok) {
        const result = await response.json()
        alert(`Successfully deleted ${result.deleted} campaign(s)`)
        setSelectedCampaigns(new Set())
        fetchCampaigns()
      } else {
        const error = await response.json()
        alert(error.error || 'Failed to delete campaigns')
      }
    } catch (error) {
      console.error('Error deleting campaigns:', error)
      alert('Failed to delete campaigns')
    } finally {
      setBulkDeleting(false)
    }
  }

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex justify-center items-center min-h-[400px]">
          <div className="text-center">
            <div className="w-12 h-12 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin mx-auto mb-4"></div>
            <p className="text-gray-600">Loading campaigns...</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
      <div className="mb-8 flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
        <div>
          <h1 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-2">Campaigns</h1>
          <p className="text-gray-600">Create and manage your email campaigns</p>
        </div>
        <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
          {selectedCampaigns.size > 0 && (
            <button
              onClick={handleBulkDelete}
              disabled={bulkDeleting}
              className="flex items-center justify-center px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50 shadow-md hover:shadow-lg transition-all text-sm sm:text-base font-medium"
            >
              {bulkDeleting ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></div>
                  Deleting...
                </>
              ) : (
                <>
                  <span className="mr-2">🗑️</span>
                  Delete Selected ({selectedCampaigns.size})
                </>
              )}
            </button>
          )}
          <Link
            href="/campaigns/new"
            className="flex items-center justify-center px-4 py-2 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-lg hover:from-blue-700 hover:to-blue-800 shadow-md hover:shadow-lg transition-all text-sm sm:text-base font-medium"
          >
            <span className="mr-2">➕</span>
            Create Campaign
          </Link>
        </div>
      </div>

      {campaigns.length === 0 ? (
        <div className="bg-white rounded-xl shadow-md border border-gray-200 p-12 text-center">
          <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <span className="text-3xl">📧</span>
          </div>
          <p className="text-gray-600 mb-2 font-medium">No campaigns yet</p>
          <p className="text-sm text-gray-500 mb-6">Create your first email campaign to get started</p>
          <Link
            href="/campaigns/new"
            className="inline-flex items-center px-6 py-3 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-lg hover:from-blue-700 hover:to-blue-800 shadow-md hover:shadow-lg transition-all font-medium"
          >
            <span className="mr-2">➕</span>
            Create Your First Campaign
          </Link>
        </div>
      ) : (
        <div className="bg-white rounded-xl shadow-md border border-gray-200 overflow-hidden">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gradient-to-r from-gray-50 to-gray-100">
              <tr>
                <th className="px-6 py-4 text-left">
                  <input
                    type="checkbox"
                    checked={campaigns.length > 0 && selectedCampaigns.size === campaigns.length}
                    onChange={handleSelectAll}
                    className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-2 focus:ring-blue-500 cursor-pointer"
                  />
                </th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                  Name
                </th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                  Template
                </th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                  Contacts
                </th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                  Created
                </th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {campaigns.map((campaign) => {
                const template = Array.isArray(campaign.templates) 
                  ? campaign.templates[0] 
                  : campaign.templates
                
                return (
                  <tr 
                    key={campaign.id} 
                    className={`hover:bg-gray-50 transition-colors ${
                      selectedCampaigns.has(campaign.id) ? 'bg-blue-50 border-l-4 border-blue-500' : ''
                    }`}
                  >
                    <td className="px-6 py-4 whitespace-nowrap">
                      <input
                        type="checkbox"
                        checked={selectedCampaigns.has(campaign.id)}
                        onChange={() => handleSelectCampaign(campaign.id)}
                        className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-2 focus:ring-blue-500 cursor-pointer"
                      />
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      {campaign.name}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {template?.name || '-'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {campaign.campaign_contacts?.length || 0}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span
                        className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                          campaign.status === 'completed'
                            ? 'bg-green-100 text-green-800'
                            : campaign.status === 'sending'
                            ? 'bg-yellow-100 text-yellow-800'
                            : campaign.status === 'failed'
                            ? 'bg-red-100 text-red-800'
                            : 'bg-gray-100 text-gray-800'
                        }`}
                      >
                        {campaign.status === 'completed' ? 'sent' : campaign.status === 'draft' ? 'draft' : campaign.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {format(new Date(campaign.created_at), 'MMM d, yyyy')}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      <div className="flex flex-wrap gap-2">
                        {campaign.status === 'draft' && (
                          <>
                            <button
                              onClick={() => router.push(`/campaigns/${campaign.id}/edit`)}
                              className="px-3 py-1.5 text-blue-600 bg-blue-50 rounded-lg hover:bg-blue-100 font-medium transition-colors"
                            >
                              ✏️ Edit
                            </button>
                            <button
                              onClick={() => handleSend(campaign.id)}
                              className="px-3 py-1.5 text-green-600 bg-green-50 rounded-lg hover:bg-green-100 font-medium transition-colors"
                            >
                              📤 Send
                            </button>
                          </>
                        )}
                        {campaign.status === 'failed' && (
                          <button
                            onClick={() => handleSend(campaign.id)}
                            className="px-3 py-1.5 text-amber-700 bg-amber-50 rounded-lg hover:bg-amber-100 font-medium transition-colors"
                            title="Try sending again"
                          >
                            🔄 Resend
                          </button>
                        )}
                        <Link
                          href={`/campaigns/${campaign.id}`}
                          className="px-3 py-1.5 text-blue-600 bg-blue-50 rounded-lg hover:bg-blue-100 font-medium transition-colors"
                        >
                          👁️ View
                        </Link>
                        <button
                          onClick={() => handleDelete(campaign.id)}
                          disabled={deleting === campaign.id}
                          className="px-3 py-1.5 text-red-600 bg-red-50 rounded-lg hover:bg-red-100 font-medium transition-colors disabled:opacity-50"
                        >
                          {deleting === campaign.id ? '⏳' : '🗑️'} Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

