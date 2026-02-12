import postgres from 'postgres'

// Create a single connection pool that can be reused
let sql: ReturnType<typeof postgres> | null = null

export function getDb() {
  if (!sql) {
    const connectionString = process.env.DATABASE_URL
    
    if (!connectionString) {
      throw new Error('DATABASE_URL environment variable is not set')
    }

    sql = postgres(connectionString, {
      max: 10,
      idle_timeout: 20,
      connect_timeout: 10,
    })
  }

  return sql
}

// Helper function to close the connection (useful for cleanup)
export async function closeDb() {
  if (sql) {
    await sql.end()
    sql = null
  }
}

