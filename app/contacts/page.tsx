'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { format } from 'date-fns'

interface Contact {
  id: string
  email: string
  first_name: string | null
  last_name: string | null
  status: string
  created_at: string
}

export default function ContactsPage() {
  const router = useRouter()
  const [contacts, setContacts] = useState<Contact[]>([])
  const [loading, setLoading] = useState(true)
  const [showImport, setShowImport] = useState(false)
  const [importText, setImportText] = useState('')
  const [importing, setImporting] = useState(false)
  const [selectedContacts, setSelectedContacts] = useState<Set<string>>(new Set())
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    fetchContacts()
  }, [])

  const fetchContacts = async () => {
    try {
      const response = await fetch('/api/contacts')
      const data = await response.json()
      setContacts(data)
    } catch (error) {
      console.error('Error fetching contacts:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleImport = async () => {
    if (!importText.trim()) return

    setImporting(true)
    try {
      // Parse line-separated emails
      const lines = importText.trim().split('\n')
      const contactsToImport = lines.map((line) => {
        const email = line.trim()
        return {
          email: email,
          first_name: null,
          last_name: null,
        }
      }).filter(contact => contact.email) // Filter out empty lines

      const response = await fetch('/api/contacts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(contactsToImport),
      })

      if (response.ok) {
        setImportText('')
        setShowImport(false)
        fetchContacts()
      } else {
        const error = await response.json()
        alert(error.error || 'Failed to import contacts')
      }
    } catch (error) {
      console.error('Error importing contacts:', error)
      alert('Failed to import contacts')
    } finally {
      setImporting(false)
    }
  }

  const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
      setSelectedContacts(new Set(contacts.map(c => c.id)))
    } else {
      setSelectedContacts(new Set())
    }
  }

  const handleSelectContact = (contactId: string) => {
    const newSelected = new Set(selectedContacts)
    if (newSelected.has(contactId)) {
      newSelected.delete(contactId)
    } else {
      newSelected.add(contactId)
    }
    setSelectedContacts(newSelected)
  }

  const handleDeleteContact = async (contactId: string) => {
    if (!confirm('Are you sure you want to delete this contact?')) {
      return
    }

    try {
      const response = await fetch(`/api/contacts/${contactId}`, {
        method: 'DELETE',
      })

      if (response.ok) {
        fetchContacts()
        setSelectedContacts(prev => {
          const newSet = new Set(prev)
          newSet.delete(contactId)
          return newSet
        })
      } else {
        const error = await response.json()
        alert(error.error || 'Failed to delete contact')
      }
    } catch (error) {
      console.error('Error deleting contact:', error)
      alert('Failed to delete contact')
    }
  }

  const handleBulkDelete = async () => {
    if (selectedContacts.size === 0) {
      alert('Please select at least one contact to delete')
      return
    }

    if (!confirm(`Are you sure you want to delete ${selectedContacts.size} contact(s)?`)) {
      return
    }

    setDeleting(true)
    try {
      const ids = Array.from(selectedContacts).join(',')
      const response = await fetch(`/api/contacts?ids=${ids}`, {
        method: 'DELETE',
      })

      if (response.ok) {
        const result = await response.json()
        alert(`Successfully deleted ${result.deleted} contact(s)`)
        setSelectedContacts(new Set())
        fetchContacts()
      } else {
        const error = await response.json()
        alert(error.error || 'Failed to delete contacts')
      }
    } catch (error) {
      console.error('Error deleting contacts:', error)
      alert('Failed to delete contacts')
    } finally {
      setDeleting(false)
    }
  }

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex justify-center items-center min-h-[400px]">
          <div className="text-center">
            <div className="w-12 h-12 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin mx-auto mb-4"></div>
            <p className="text-gray-600">Loading contacts...</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
      <div className="mb-8 flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
        <div>
          <h1 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-2">Contacts</h1>
          <p className="text-gray-600">Manage your email contacts and subscribers</p>
        </div>
        <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
          {selectedContacts.size > 0 && (
            <button
              onClick={handleBulkDelete}
              disabled={deleting}
              className="flex items-center justify-center px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50 shadow-md hover:shadow-lg transition-all text-sm sm:text-base font-medium"
            >
              {deleting ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2"></div>
                  Deleting...
                </>
              ) : (
                <>
                  <span className="mr-2">🗑️</span>
                  Remove Selected ({selectedContacts.size})
                </>
              )}
            </button>
          )}
          <button
            onClick={() => setShowImport(!showImport)}
            className="flex items-center justify-center px-4 py-2 border-2 border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 hover:border-gray-400 transition-all text-sm sm:text-base font-medium"
          >
            <span className="mr-2">{showImport ? '✕' : '📥'}</span>
            {showImport ? 'Cancel Import' : 'Import Contacts'}
          </button>
          <Link
            href="/contacts/new"
            className="flex items-center justify-center px-4 py-2 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-lg hover:from-blue-700 hover:to-blue-800 shadow-md hover:shadow-lg transition-all text-sm sm:text-base font-medium text-center"
          >
            <span className="mr-2">➕</span>
            Add Contact
          </Link>
        </div>
      </div>

      {showImport && (
        <div className="bg-white rounded-xl shadow-md border border-gray-200 p-6 mb-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-2 flex items-center">
            <span className="mr-2">📥</span>
            Import Contacts
          </h2>
          <p className="text-sm text-gray-600 mb-4">
            Enter email addresses one per line. Each line should contain a single email address.
          </p>
          <textarea
            value={importText}
            onChange={(e) => setImportText(e.target.value)}
            rows={10}
            className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 font-mono text-sm transition-all"
            placeholder="john@example.com&#10;jane@example.com&#10;bob@example.com"
          />
          <div className="mt-4 flex justify-end">
            <button
              onClick={handleImport}
              disabled={importing || !importText.trim()}
              className="px-6 py-2 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-lg hover:from-blue-700 hover:to-blue-800 disabled:opacity-50 shadow-md hover:shadow-lg transition-all font-medium"
            >
              {importing ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin inline-block mr-2"></div>
                  Importing...
                </>
              ) : (
                'Import Contacts'
              )}
            </button>
          </div>
        </div>
      )}

      {contacts.length === 0 ? (
        <div className="bg-white rounded-xl shadow-md border border-gray-200 p-12 text-center">
          <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <span className="text-3xl">👥</span>
          </div>
          <p className="text-gray-600 mb-2 font-medium">No contacts yet</p>
          <p className="text-sm text-gray-500 mb-6">Get started by adding your first contact</p>
          <Link
            href="/contacts/new"
            className="inline-flex items-center px-6 py-3 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-lg hover:from-blue-700 hover:to-blue-800 shadow-md hover:shadow-lg transition-all font-medium"
          >
            <span className="mr-2">➕</span>
            Add Your First Contact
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
                    checked={contacts.length > 0 && selectedContacts.size === contacts.length}
                    onChange={handleSelectAll}
                    className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-2 focus:ring-blue-500 cursor-pointer"
                  />
                </th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                  Email
                </th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                  Added
                </th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {contacts.map((contact) => (
                <tr 
                  key={contact.id} 
                  className={`hover:bg-gray-50 transition-colors ${
                    selectedContacts.has(contact.id) ? 'bg-blue-50 border-l-4 border-blue-500' : ''
                  }`}
                >
                  <td className="px-6 py-4 whitespace-nowrap">
                    <input
                      type="checkbox"
                      checked={selectedContacts.has(contact.id)}
                      onChange={() => handleSelectContact(contact.id)}
                      className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-2 focus:ring-blue-500 cursor-pointer"
                    />
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                    {contact.email}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span
                      className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                        contact.status === 'active'
                          ? 'bg-green-100 text-green-800'
                          : contact.status === 'unsubscribed'
                          ? 'bg-yellow-100 text-yellow-800'
                          : 'bg-red-100 text-red-800'
                      }`}
                    >
                      {contact.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {format(new Date(contact.created_at), 'MMM d, yyyy')}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                    <div className="flex space-x-2">
                      <button
                        onClick={() => router.push(`/contacts/${contact.id}/edit`)}
                        className="px-3 py-1.5 text-blue-600 bg-blue-50 rounded-lg hover:bg-blue-100 font-medium transition-colors"
                      >
                        ✏️ Edit
                      </button>
                      <button
                        onClick={() => handleDeleteContact(contact.id)}
                        className="px-3 py-1.5 text-red-600 bg-red-50 rounded-lg hover:bg-red-100 font-medium transition-colors"
                      >
                        🗑️ Remove
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

