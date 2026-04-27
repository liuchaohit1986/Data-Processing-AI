import { toolDefinition } from '@tanstack/ai'
import { z } from 'zod'

function parseCSVLine(line: string): string[] {
  const result: string[] = []
  let current = ''
  let inQuotes = false
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"'
        i++
      } else {
        inQuotes = !inQuotes
      }
    } else if (ch === ',' && !inQuotes) {
      result.push(current.trim())
      current = ''
    } else {
      current += ch
    }
  }
  result.push(current.trim())
  return result
}

export function parseCSV(csv: string): { headers: string[]; rows: string[][] } {
  const lines = csv.trim().split('\n').filter((l) => l.trim())
  if (lines.length < 2) return { headers: [], rows: [] }
  const headers = parseCSVLine(lines[0])
  const rows = lines.slice(1).map((l) => parseCSVLine(l))
  return { headers, rows }
}

export const computeStatsDef = toolDefinition({
  name: 'computeStats',
  description:
    'Compute statistics for a specific column in the dataset. Returns count, unique count, min/max/mean for numeric columns, and top values.',
  inputSchema: z.object({
    columnName: z.string().describe('The column name to compute statistics for'),
    dataCSV: z.string().describe('The full CSV data string'),
  }),
  outputSchema: z.object({
    column: z.string(),
    count: z.number(),
    uniqueCount: z.number(),
    isNumeric: z.boolean(),
    min: z.number().optional(),
    max: z.number().optional(),
    mean: z.number().optional(),
    median: z.number().optional(),
    topValues: z.array(z.object({ value: z.string(), count: z.number() })),
  }),
})

export const computeStats = computeStatsDef.server(({ columnName, dataCSV }) => {
  const { headers, rows } = parseCSV(dataCSV)
  const colIndex = headers.findIndex(
    (h) => h.toLowerCase() === columnName.toLowerCase(),
  )

  if (colIndex === -1) {
    return { column: columnName, count: 0, uniqueCount: 0, isNumeric: false, topValues: [] }
  }

  const values = rows.map((r) => r[colIndex] ?? '').filter((v) => v !== '')
  const valueCounts = new Map<string, number>()
  values.forEach((v) => valueCounts.set(v, (valueCounts.get(v) || 0) + 1))

  const numericValues = values.map((v) => parseFloat(v)).filter((v) => !isNaN(v))
  const isNumeric = numericValues.length >= values.length * 0.7 && numericValues.length > 0

  const topValues = [...valueCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([value, count]) => ({ value, count }))

  if (!isNumeric || numericValues.length === 0) {
    return { column: columnName, count: values.length, uniqueCount: valueCounts.size, isNumeric: false, topValues }
  }

  const sorted = [...numericValues].sort((a, b) => a - b)
  const mid = Math.floor(sorted.length / 2)
  return {
    column: columnName,
    count: values.length,
    uniqueCount: valueCounts.size,
    isNumeric: true,
    min: sorted[0],
    max: sorted[sorted.length - 1],
    mean: Math.round((numericValues.reduce((a, b) => a + b, 0) / numericValues.length) * 100) / 100,
    median: sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid],
    topValues,
  }
})

export const filterRowsDef = toolDefinition({
  name: 'filterRows',
  description:
    'Filter rows in the dataset based on a column condition. Returns matching rows as CSV.',
  inputSchema: z.object({
    dataCSV: z.string().describe('The full CSV data string'),
    column: z.string().describe('Column name to filter on'),
    operator: z
      .enum(['equals', 'not_equals', 'contains', 'gt', 'lt', 'gte', 'lte'])
      .describe('Filter operator'),
    value: z.string().describe('Value to compare against'),
  }),
  outputSchema: z.object({
    matchingRows: z.number(),
    totalRows: z.number(),
    resultCSV: z.string(),
  }),
})

export const filterRows = filterRowsDef.server(({ dataCSV, column, operator, value }) => {
  const { headers, rows } = parseCSV(dataCSV)
  const colIndex = headers.findIndex((h) => h.toLowerCase() === column.toLowerCase())

  if (colIndex === -1) {
    return { matchingRows: 0, totalRows: rows.length, resultCSV: headers.join(',') }
  }

  const numVal = parseFloat(value)

  const filtered = rows.filter((row) => {
    const cellVal = (row[colIndex] ?? '').toLowerCase()
    const cellNum = parseFloat(row[colIndex] ?? '')
    switch (operator) {
      case 'equals': return cellVal === value.toLowerCase()
      case 'not_equals': return cellVal !== value.toLowerCase()
      case 'contains': return cellVal.includes(value.toLowerCase())
      case 'gt': return !isNaN(cellNum) && !isNaN(numVal) && cellNum > numVal
      case 'lt': return !isNaN(cellNum) && !isNaN(numVal) && cellNum < numVal
      case 'gte': return !isNaN(cellNum) && !isNaN(numVal) && cellNum >= numVal
      case 'lte': return !isNaN(cellNum) && !isNaN(numVal) && cellNum <= numVal
      default: return true
    }
  })

  const resultLines = [headers.join(','), ...filtered.map((r) => r.join(','))]
  return {
    matchingRows: filtered.length,
    totalRows: rows.length,
    resultCSV: resultLines.slice(0, 51).join('\n'),
  }
})
