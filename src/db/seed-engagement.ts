/** Seed engagement data: recognitions, announcements, eNPS survey responses. */
import { config } from 'dotenv'
config({ path: ['.env.local', '.env'] })

import { faker } from '@faker-js/faker'
import { neon } from '@neondatabase/serverless'

import { getDatabaseConnectionString } from '../lib/env'

faker.seed(424242)
const sql = neon(getDatabaseConnectionString())

const emps = (await sql`select id, name, department from employees where status <> 'exited'`) as Array<any>
const pick = <T>(a: Array<T>) => a[Math.floor(Math.random() * a.length)]

await sql`delete from recognitions`
await sql`delete from announcements`
await sql`delete from survey_responses`

// recognitions
const values = ['teamwork', 'innovation', 'ownership', 'customer', 'leadership']
const messages = [
  'went above and beyond to ship the release on time.',
  'mentored the new joiners with great patience.',
  'turned around a tricky customer escalation beautifully.',
  'brought a fresh idea that saved us hours of work.',
  'consistently raises the bar for the whole team.',
  'stepped up to own the migration end to end.',
  'made onboarding so much smoother for everyone.',
]
let rec = 0
for (let i = 0; i < 28; i++) {
  const from = pick(emps)
  const to = pick(emps)
  if (from.id === to.id) continue
  const daysAgo = faker.number.int({ min: 0, max: 40 })
  const d = new Date('2026-06-29')
  d.setDate(d.getDate() - daysAgo)
  await sql`insert into recognitions (from_name, to_employee_id, to_name, department, value, message, created_at)
    values (${from.name}, ${to.id}, ${to.name}, ${to.department}, ${pick(values)}, ${pick(messages)}, ${d.toISOString()})`
  rec++
}

// announcements
const anns = [
  { title: 'Q2 All-Hands on Friday', body: 'Join us at 4 PM in the town hall for the quarterly business review and a live Q&A with leadership.', category: 'event', author: 'People Team' },
  { title: 'New leave policy effective July', body: 'Earned leave now carries forward up to 30 days. Check the updated policy in the HR portal.', category: 'policy', author: 'HR' },
  { title: 'Welcome our new joiners 🎉', body: 'Please welcome the 4 new team members who joined this month across Engineering and Sales.', category: 'general', author: 'People Team' },
  { title: 'Wellness week: Jul 7–11', body: 'Free health check-ups, yoga sessions and mental-health workshops all week. Sign up at the desk.', category: 'event', author: 'Admin' },
  { title: 'Referral bonus increased', body: 'Refer a candidate for any open role and earn ₹25,000 on successful joining. Open roles in Hiring.', category: 'general', author: 'Talent Team' },
  { title: 'POSH refresher training', body: 'Mandatory annual POSH training is now live. Complete it by month end to stay compliant.', category: 'policy', author: 'HR' },
]
for (const a of anns) {
  const d = new Date('2026-06-29')
  d.setDate(d.getDate() - faker.number.int({ min: 0, max: 20 }))
  await sql`insert into announcements (title, body, category, author, created_at)
    values (${a.title}, ${a.body}, ${a.category}, ${a.author}, ${d.toISOString()})`
}

// eNPS survey responses tuned to roughly +18
function scoreFor(i: number) {
  if (i < 54) return faker.number.int({ min: 9, max: 10 }) // promoters 45%
  if (i < 88) return faker.number.int({ min: 7, max: 8 }) // passives 28%
  return faker.number.int({ min: 2, max: 6 }) // detractors 27%
}
for (let i = 0; i < 120; i++) {
  const e = pick(emps)
  const d = new Date('2026-06-29')
  d.setDate(d.getDate() - faker.number.int({ min: 0, max: 90 }))
  await sql`insert into survey_responses (employee_id, department, score, created_at)
    values (${e.id}, ${e.department}, ${scoreFor(i)}, ${d.toISOString()})`
}

console.log(`✅ Engagement seeded: ${rec} recognitions, ${anns.length} announcements, 120 survey responses.`)
process.exit(0)
