'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

export default function NewContactPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [emails, setEmails] = useState<string[]>(Array(20).fill(''))

  const handleEmailChange = (index: number, value: string) => {
    const newEmails = [...emails]
    newEmails[index] = value
    setEmails(newEmails)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    // Filter out empty emails
    const validEmails = emails
      .map(email => email.trim())
      .filter(email => email.length > 0)

    if (validEmails.length === 0) {
      alert('Please enter at least one email address')
      setLoading(false)
      return
    }

    try {
      // Create array of contact objects
      const contacts = validEmails.map(email => ({
        email: email,
        first_name: null,
        last_name: null,
      }))

      const response = await fetch('/api/contacts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(contacts),
      })

      if (response.ok) {
        const result = await response.json()
        const addedCount = Array.isArray(result) ? result.length : 1
        alert(`Successfully added ${addedCount} contact(s)`)
        router.push('/contacts')
      } else {
        const error = await response.json()
        alert(error.error || 'Failed to create contacts')
      }
    } catch (error) {
      console.error('Error creating contacts:', error)
      alert('Failed to create contacts')
    } finally {
      setLoading(false)
    }
  }

  const clearAll = () => {
    setEmails(Array(20).fill(''))
  }

  const filledCount = emails.filter(email => email.trim().length > 0).length

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Add Contacts</h1>
        <p className="mt-2 text-sm text-gray-600">
          Add up to 20 email contacts at once ({filledCount} filled)
        </p>
      </div>

      <form onSubmit={handleSubmit} className="bg-white shadow rounded-lg p-6">
        <div className="mb-6">
          <div className="flex justify-between items-center mb-4">
            <label className="block text-sm font-medium text-gray-700">
              Email Addresses *
            </label>
            <button
              type="button"
              onClick={clearAll}
              className="text-sm text-gray-600 hover:text-gray-800 underline"
            >
              Clear All
            </button>
          </div>
          
          <div className="space-y-3 max-h-[600px] overflow-y-auto pr-2">
            {emails.map((email, index) => (
              <div key={index}>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => handleEmailChange(index, e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                  placeholder={`Email ${index + 1} (optional)`}
                />
              </div>
            ))}
          </div>
          
          <p className="mt-3 text-xs text-gray-500">
            Only filled email addresses will be added. Empty fields will be ignored.
          </p>
        </div>

        <div className="flex justify-end space-x-3">
          <button
            type="button"
            onClick={() => router.back()}
            className="px-4 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={loading || filledCount === 0}
            className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? `Adding ${filledCount} contact(s)...` : `Add ${filledCount > 0 ? filledCount : ''} Contact${filledCount !== 1 ? 's' : ''}`}
          </button>
        </div>
      </form>
    </div>
  )
}
