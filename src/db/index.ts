import { drizzle } from 'drizzle-orm/neon-http'
import { neon } from '@neondatabase/serverless'

import { getDatabaseConnectionString } from '../lib/env'
import * as schema from './schema.ts'

const sql = neon(getDatabaseConnectionString())

export const db = drizzle({ client: sql, schema })
