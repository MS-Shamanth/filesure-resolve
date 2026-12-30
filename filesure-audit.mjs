// Offline quality checks for the supplied FileSure dataset. Do not import into the app.
// audit(rows, lookup) expects parsed CSV rows and a synchronous lookup(query, filters)
// that returns ranked company_number strings, including labelled spelling suggestions.
// Pass all displayed groups in reading order, before pagination. See FileSure-Kiro-Brief.md.

const nameKey = value => (value ?? '').toLowerCase()
  .replace(/[^a-z0-9]+/g, ' ').trim()
  .replace(/\bpvt\b/g, 'private').replace(/\bltd\b/g, 'limited')

function add(map, key, id) {
  if (!map.has(key)) map.set(key, new Set())
  map.get(key).add(id)
}

export function buildCases(rows) {
  const ids = new Set(rows.map(row => row.company_number))
  if (rows.length !== 600 || ids.size !== 600 || ids.has(undefined) || ids.has('')) {
    throw new Error('Expected 600 rows with unique company_number values. Check CSV parsing.')
  }
  const names = new Map(), sameProfile = new Map(), originalNames = new Set()
  const cases = []
  function probe(group, query, expected, k, filters = {}) {
    cases.push({ group, query, filters, expected: [...expected], k })
  }

  for (const row of rows) {
    const { company_number: id, name, old_name, state, status } = row
    probe('Exact number', id, [id], 1)
    const changed = id.slice(0, -1) + ((Number(id.at(-1)) + 1) % 10)
    if (!ids.has(changed)) probe('One wrong digit', changed, [id], 3)
    for (const text of [name, old_name].filter(Boolean)) {
      originalNames.add(text)
      add(names, nameKey(text), id)
    }
    add(sameProfile, JSON.stringify([name, state, status]), id)
  }

  // Preserve all plausible identities. A former name can also be a current name.
  for (const text of originalNames) {
    probe('Current or former name', text, names.get(nameKey(text)), 5)
  }
  for (const [text, matches] of names) {
    // Mutate the first distinctive word, not "Private" or "Limited".
    const deleted = text.slice(0, 2) + text.slice(3)
    const swapped = text.slice(0, 2) + text[3] + text[2] + text.slice(4)
    if (!names.has(deleted)) probe('Missing letter', deleted, matches, 5)
    if (!names.has(swapped)) probe('Swapped letters', swapped, matches, 5)
  }
  for (const [profile, matches] of sameProfile) {
    if (matches.size < 2) continue
    const [text, state, status] = JSON.parse(profile)
    probe('Same name, state and status', text, matches, 5, { state, status })
  }

  probe('Everyday input', '  MANTHAN  Logistics Pvt. Ltd.  ', names.get('manthan logistics private limited'), 5)
  probe('Everyday input', 'Manthna Logistcs Pvt Ltd', names.get('manthan logistics private limited'), 5)
  probe('Everyday input', 'Everlien Foods Pvt Ltd', ['U91543WB1991PTC100411'], 3)
  probe('Everyday input', 'girnar infra india ltd', ['U75355DL2019PLC103562'], 3)
  probe('Everyday input', 'u16488tg1997ptc100685', ['U16488TG1997PTC100685'], 1)
  probe('Everyday input', '157129', ['U98736TG2000PTC157129'], 3)
  probe('Everyday input', 'Manthan Log', names.get('manthan logistics private limited'), 7)
  for (const query of ['qxzvbnq', 'qxzvbnq private limited', 'U00000XX0000ZZZ000000', 'z'.repeat(500)]) {
    probe('No results', query, [], 0)
  }
  probe('No results', 'Everline Foods Pvt Ltd', [], 0, { state: 'Rajasthan' })
  probe('No results', 'U16488TG1997PTC100685', [], 0, { status: 'Strike Off' })
  return cases
}

export function audit(rows, lookup) {
  const byId = new Map(rows.map(row => [row.company_number, row]))
  const summary = {}, failures = []
  const cases = buildCases(rows)
  for (const test of cases) {
    const { group, query, filters, expected, k } = test
    const stats = summary[group] ??= { passed: 0, total: 0 }
    stats.total++
    const actual = lookup(query, { ...filters })
    if (!Array.isArray(actual) || actual.some(id => typeof id !== 'string')) {
      throw new TypeError('lookup must return an array of company_number strings')
    }
    const errors = []
    if (new Set(actual).size !== actual.length) errors.push('Duplicate company number')
    if (actual.some(id => !byId.has(id))) errors.push('Unknown company number')
    if (actual.some(id => Object.entries(filters).some(([key, value]) => byId.get(id)?.[key] !== value))) {
      errors.push('Result outside filters')
    }
    if (k === 0 && actual.length) errors.push('Expected an empty result list')
    const missing = expected.filter(id => !actual.slice(0, k).includes(id))
    if (missing.length) errors.push('Missing from top ' + k + ' — ' + missing.join(', '))
    if (errors.length) failures.push({ ...test, errors, firstResults: actual.slice(0, 7) })
    else stats.passed++
  }
  return { total: cases.length, passed: cases.length - failures.length, summary, failures }
}

// A deliberately simple comparison point. It scans normalized substrings in CSV order.
// Always rerun against your real search adapter before claiming any improvement.
export function baseline(rows) {
  const index = rows.map(row => ({
    row, fields: [row.name, row.old_name, row.company_number].filter(Boolean).map(nameKey)
  }))
  return (query, filters = {}) => {
    const q = nameKey(query)
    return index.filter(({ row, fields }) =>
      (!filters.state || row.state === filters.state) &&
      (!filters.status || row.status === filters.status) &&
      fields.some(field => field.includes(q))
    ).map(({ row }) => row.company_number)
  }
}

// Isolate one design choice. This experiment covers names only. It is not a search engine.
// A compares only the stripped name. B uses the same candidates but promotes full matches.
// Both keep CSV order when tied. Run compareNameRanking(rows) to reproduce the comparison.
export function compareNameRanking(rows) {
  const core = s => s.replace(/\b(india|private|limited)\b/g, '').replace(/\s+/g, ' ').trim()
  const index = rows.map(row => {
    const full = [row.name, row.old_name].filter(Boolean).map(nameKey)
    return { id: row.company_number, full, bases: full.map(core) }
  })
  const cases = buildCases(rows).filter(t => t.group === 'Current or former name')
  const example = 'Manthan Logistics India Private Limited'
  return [false, true].map(preferFull => {
    function rank(query) {
      const q = nameKey(query), base = core(q)
      const candidates = index.filter(item => item.bases.includes(base))
      if (preferFull) candidates.sort((a, b) => Number(b.full.includes(q)) - Number(a.full.includes(q)))
      return candidates.map(item => item.id)
    }
    const misses = cases.filter(test => {
      const top = rank(test.query).slice(0, test.k)
      return test.expected.some(id => !top.includes(id))
    })
    const id = rows.find(row => row.name === example).company_number
    const exampleRank = rank(example).indexOf(id) + 1
    return { preferFull, passed: cases.length - misses.length, total: cases.length,
      exampleRank, missedQueries: misses.map(test => test.query) }
  })
}

// Optional, dependency-free demo for this particular unquoted CSV. In the project,
// use the application's CSV parser and pass the parsed rows to audit().
import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const source = readFileSync(process.argv[2] ?? 'companies.csv', 'utf8').replace(/^\uFEFF/, '').trim()
  if (source.includes('"')) throw new Error('For quoted CSV, pass parsed rows directly to audit().')
  const [header, ...lines] = source.split(/\r?\n/)
  const fields = header.split(',')
  const rows = lines.map(line => {
    const cells = line.split(',')
    if (cells.length !== fields.length) throw new Error('Unexpected CSV layout')
    return Object.fromEntries(fields.map((key, i) => [key, cells[i]]))
  })
  console.log('Name ranking experiment (first row strips terms, second prefers exact full names)')
  console.table(compareNameRanking(rows).map(({ missedQueries, ...metrics }) => metrics))
  const result = audit(rows, baseline(rows))
  console.log('Normalized substring baseline only — your application has not been tested.')
  console.table(result.summary)
  console.log('Baseline passed ' + result.passed + ' of ' + result.total + ' queries.')
}
