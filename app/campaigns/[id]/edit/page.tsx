'use client'

import { useState, useEffect } from 'react'
import { useRouter, useParams } from 'next/navigation'
import Link from 'next/link'

interface Template {
  id: string
  name: string
}

interface Contact {
  id: string
  email: string
  first_name: string | null
  last_name: string | null
  status: string
}

interface Campaign {
  id: string
  name: string
  template_id: string | null
  status: string
  campaign_contacts: { contact_id: string }[]
}

export default function EditCampaignPage() {
  const router = useRouter()
  const params = useParams()
  const id = params.id as string
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [templates, setTemplates] = useState<Template[]>([])
  const [contacts, setContacts] = useState<Contact[]>([])
  const [formData, setFormData] = useState({
    name: '',
    template_id: '',
    contact_ids: [] as string[],
  })

  useEffect(() => {
    fetchCampaign()
    fetchTemplates()
    fetchContacts()
  }, [id])

  const fetchCampaign = async () => {
    try {
      const response = await fetch(`/api/campaigns/${id}`)
      if (response.ok) {
        const data: Campaign = await response.json()
        setFormData({
          name: data.name,
          template_id: data.template_id || '',
          contact_ids: data.campaign_contacts?.map(cc => cc.contact_id) || [],
        })
      } else {
        const error = await response.json()
        alert(error.error || 'Campaign not found')
        router.push('/campaigns')
      }
    } catch (error) {
      console.error('Error fetching campaign:', error)
      alert('Failed to load campaign')
      router.push('/campaigns')
    } finally {
      setLoading(false)
    }
  }

  const fetchTemplates = async () => {
    try {
      const response = await fetch('/api/templates')
      const data = await response.json()
      setTemplates(data)
    } catch (error) {
      console.error('Error fetching templates:', error)
    }
  }

  const fetchContacts = async () => {
    try {
      const response = await fetch('/api/contacts')
      const data = await response.json()
      setContacts(data.filter((c: Contact) => c.status === 'active'))
    } catch (error) {
      console.error('Error fetching contacts:', error)
    }
  }

  const handleContactToggle = (contactId: string) => {
    setFormData((prev) => ({
      ...prev,
      contact_ids: prev.contact_ids.includes(contactId)
        ? prev.contact_ids.filter((id) => id !== contactId)
        : [...prev.contact_ids, contactId],
    }))
  }

  const handleSelectAll = () => {
    if (formData.contact_ids.length === contacts.length) {
      setFormData((prev) => ({ ...prev, contact_ids: [] }))
    } else {
      setFormData((prev) => ({
        ...prev,
        contact_ids: contacts.map((c) => c.id),
      }))
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!formData.template_id) {
      alert('Please select a template')
      return
    }

    if (formData.contact_ids.length === 0) {
      alert('Please select at least one contact')
      return
    }

    setSaving(true)

    try {
      const response = await fetch(`/api/campaigns/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      })

      if (response.ok) {
        router.push('/campaigns')
      } else {
        const error = await response.json()
        alert(error.error || 'Failed to update campaign')
      }
    } catch (error) {
      console.error('Error updating campaign:', error)
      alert('Failed to update campaign')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex justify-center items-center min-h-[400px]">
          <div className="text-center">
            <div className="w-12 h-12 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin mx-auto mb-4"></div>
            <p className="text-gray-600">Loading campaign...</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Edit Campaign</h1>
        <p className="mt-2 text-sm text-gray-600">Update campaign information</p>
      </div>

      <form onSubmit={handleSubmit} className="bg-white rounded-xl shadow-md border border-gray-200 p-6">
        <div className="mb-6">
          <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-2">
            Campaign Name *
          </label>
          <input
            type="text"
            id="name"
            required
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            placeholder="Summer Sale Campaign"
          />
        </div>

        <div className="mb-6">
          <label htmlFor="template_id" className="block text-sm font-medium text-gray-700 mb-2">
            Template *
          </label>
          <select
            id="template_id"
            required
            value={formData.template_id}
            onChange={(e) => setFormData({ ...formData, template_id: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          >
            <option value="">Select a template</option>
            {templates.map((template) => (
              <option key={template.id} value={template.id}>
                {template.name}
              </option>
            ))}
          </select>
        </div>

        <div className="mb-6">
          <div className="flex justify-between items-center mb-2">
            <label className="block text-sm font-medium text-gray-700">
              Contacts * ({formData.contact_ids.length} selected)
            </label>
            <button
              type="button"
              onClick={handleSelectAll}
              className="text-sm text-blue-600 hover:text-blue-700 font-medium"
            >
              {formData.contact_ids.length === contacts.length ? 'Deselect All' : 'Select All'}
            </button>
          </div>
          <div className="border-2 border-gray-300 rounded-lg max-h-64 overflow-y-auto">
            {contacts.length === 0 ? (
              <div className="p-4 text-center text-gray-500">
                No active contacts. <Link href="/contacts/new" className="text-blue-600 hover:text-blue-700">Add contacts</Link>
              </div>
            ) : (
              <div className="divide-y divide-gray-200">
                {contacts.map((contact) => (
                  <label
                    key={contact.id}
                    className="flex items-center px-4 py-3 hover:bg-gray-50 cursor-pointer transition-colors"
                  >
                    <input
                      type="checkbox"
                      checked={formData.contact_ids.includes(contact.id)}
                      onChange={() => handleContactToggle(contact.id)}
                      className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                    />
                    <span className="ml-3 text-sm text-gray-900">
                      {contact.email}
                      {(contact.first_name || contact.last_name) && (
                        <span className="text-gray-500 ml-2">
                          ({contact.first_name} {contact.last_name})
                        </span>
                      )}
                    </span>
                  </label>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="flex justify-end space-x-3">
          <button
            type="button"
            onClick={() => router.back()}
            className="px-4 py-2 border-2 border-gray-300 rounded-lg text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="px-4 py-2 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-lg hover:from-blue-700 hover:to-blue-800 shadow-md hover:shadow-lg transition-all disabled:opacity-50 font-medium"
          >
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </form>
    </div>
  )
}

