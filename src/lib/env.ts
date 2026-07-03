export function getDatabaseConnectionString() {
  const connectionString = process.env.DATABASE_URL ?? process.env.NEON_DATABASE_URL

  if (!connectionString) {
    throw new Error(
      'No database connection string was provided to neon(). Set DATABASE_URL or NEON_DATABASE_URL in your environment.',
    )
  }

  return connectionString
}
