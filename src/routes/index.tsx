import { useCallback, useEffect, useRef, useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import {
  Database,
  FileUp,
  Send,
  Square,
  Sparkles,
  Table,
  X,
} from 'lucide-react'
import { Streamdown } from 'streamdown'

import { useAIChat } from '@/lib/ai-hook'
import { parseCSV } from '@/lib/data-tools'
import type { ChatMessages, DatasetContext } from '@/lib/ai-hook'

// ── helpers ──────────────────────────────────────────────────────────────────

function parseJSON(text: string): { headers: string[]; rows: string[][] } | null {
  try {
    const parsed = JSON.parse(text)
    const arr = Array.isArray(parsed) ? parsed : null
    if (!arr || arr.length === 0) return null
    const headers = Object.keys(arr[0])
    const rows = arr.map((item: Record<string, unknown>) =>
      headers.map((h) => String(item[h] ?? '')),
    )
    return { headers, rows }
  } catch {
    return null
  }
}

function toCSV(headers: string[], rows: string[][]): string {
  const escape = (v: string) => (v.includes(',') || v.includes('"') ? `"${v.replace(/"/g, '""')}"` : v)
  return [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))].join('\n')
}

function formatNumber(n: number): string {
  return n.toLocaleString()
}

// ── sub-components ────────────────────────────────────────────────────────────

function Messages({ messages }: { messages: ChatMessages }) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (ref.current) ref.current.scrollTop = ref.current.scrollHeight
  }, [messages])

  if (!messages.length) return null

  return (
    <div ref={ref} className="flex-1 overflow-y-auto min-h-0 pb-2">
      {messages.map((message) => (
        <div
          key={message.id}
          className={`px-4 py-3 flex gap-3 ${message.role === 'assistant' ? 'bg-white/5' : ''}`}
        >
          <div
            className={`w-7 h-7 rounded-md flex items-center justify-center text-xs font-bold flex-shrink-0 mt-0.5 ${
              message.role === 'assistant'
                ? 'bg-violet-600 text-white'
                : 'bg-zinc-700 text-zinc-300'
            }`}
          >
            {message.role === 'assistant' ? <Sparkles className="w-3.5 h-3.5" /> : 'Y'}
          </div>
          <div className="flex-1 min-w-0 text-sm leading-relaxed">
            {message.parts.map((part, i) => {
              if (part.type === 'text' && part.content) {
                return (
                  <div key={i} className="prose prose-sm prose-invert max-w-none">
                    <Streamdown>{part.content}</Streamdown>
                  </div>
                )
              }
              return null
            })}
          </div>
        </div>
      ))}
    </div>
  )
}

function DataTable({
  headers,
  rows,
  maxRows = 50,
}: {
  headers: string[]
  rows: string[][]
  maxRows?: number
}) {
  const visible = rows.slice(0, maxRows)
  return (
    <div className="overflow-auto text-xs">
      <table className="w-full border-collapse">
        <thead>
          <tr className="bg-zinc-800 sticky top-0">
            <th className="px-2 py-1.5 text-left text-zinc-400 font-medium border-b border-zinc-700 w-8">#</th>
            {headers.map((h, i) => (
              <th
                key={i}
                className="px-3 py-1.5 text-left text-zinc-300 font-medium border-b border-zinc-700 whitespace-nowrap max-w-[180px]"
              >
                <span className="truncate block">{h}</span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {visible.map((row, ri) => (
            <tr key={ri} className="border-b border-zinc-800/60 hover:bg-white/[0.02]">
              <td className="px-2 py-1 text-zinc-600">{ri + 1}</td>
              {headers.map((_, ci) => (
                <td key={ci} className="px-3 py-1 text-zinc-300 max-w-[180px]">
                  <span className="truncate block">{row[ci] ?? ''}</span>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {rows.length > maxRows && (
        <p className="px-3 py-2 text-zinc-500 text-xs">
          Showing {maxRows} of {formatNumber(rows.length)} rows
        </p>
      )}
    </div>
  )
}

function UploadZone({ onData }: { onData: (ctx: DatasetContext) => void }) {
  const [isDragging, setIsDragging] = useState(false)
  const [pasting, setPasting] = useState(false)
  const [pasteText, setPasteText] = useState('')
  const [error, setError] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)

  const process = useCallback(
    (text: string, name: string) => {
      setError('')
      let headers: string[]
      let rows: string[][]
      let csvContent: string

      const jsonResult = name.endsWith('.json') || text.trimStart().startsWith('[')
        ? parseJSON(text)
        : null

      if (jsonResult) {
        headers = jsonResult.headers
        rows = jsonResult.rows
        csvContent = toCSV(headers, rows)
      } else {
        const result = parseCSV(text)
        if (!result.headers.length) {
          setError('Could not parse the data. Please provide a valid CSV or JSON file.')
          return
        }
        headers = result.headers
        rows = result.rows
        csvContent = text
      }

      if (!headers.length || !rows.length) {
        setError('The dataset appears to be empty.')
        return
      }

      onData({ csvContent, fileName: name, rowCount: rows.length, columnNames: headers })
    },
    [onData],
  )

  const handleFile = (file: File) => {
    const reader = new FileReader()
    reader.onload = (e) => process(e.target?.result as string, file.name)
    reader.readAsText(file)
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
    const file = e.dataTransfer.files[0]
    if (file) handleFile(file)
  }

  return (
    <div className="flex-1 flex flex-col items-center justify-center px-6 py-12">
      <div className="w-full max-w-xl">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-violet-600/20 border border-violet-500/30 mb-4">
            <Database className="w-8 h-8 text-violet-400" />
          </div>
          <h1 className="text-3xl font-bold text-white mb-2">Data Processing AI</h1>
          <p className="text-zinc-400">Upload a dataset and ask questions about it.</p>
        </div>

        {/* Drop zone */}
        <div
          onDragOver={(e) => { e.preventDefault(); setIsDragging(true) }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          onClick={() => fileRef.current?.click()}
          className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-colors mb-4 ${
            isDragging
              ? 'border-violet-400 bg-violet-400/10'
              : 'border-zinc-700 hover:border-zinc-500 hover:bg-white/[0.02]'
          }`}
        >
          <FileUp className="w-8 h-8 text-zinc-500 mx-auto mb-3" />
          <p className="text-sm text-zinc-300 font-medium mb-1">
            Drop a file here or click to browse
          </p>
          <p className="text-xs text-zinc-500">Supports CSV and JSON formats</p>
          <input
            ref={fileRef}
            type="file"
            accept=".csv,.json,.txt"
            className="hidden"
            onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f) }}
          />
        </div>

        {/* Paste toggle */}
        <button
          onClick={() => setPasting((p) => !p)}
          className="w-full text-xs text-zinc-500 hover:text-zinc-300 transition-colors mb-3"
        >
          {pasting ? '▲ Hide paste area' : '▼ Or paste data directly'}
        </button>

        {pasting && (
          <div className="mb-4">
            <textarea
              value={pasteText}
              onChange={(e) => setPasteText(e.target.value)}
              placeholder="Paste CSV or JSON data here..."
              rows={6}
              className="w-full rounded-lg bg-zinc-900 border border-zinc-700 px-3 py-2 text-sm text-zinc-300 placeholder-zinc-600 focus:outline-none focus:border-violet-500 font-mono"
            />
            <button
              onClick={() => pasteText.trim() && process(pasteText, 'pasted-data.csv')}
              disabled={!pasteText.trim()}
              className="mt-2 w-full py-2 rounded-lg bg-violet-600 hover:bg-violet-500 disabled:opacity-40 text-white text-sm font-medium transition-colors"
            >
              Load Data
            </button>
          </div>
        )}

        {error && <p className="text-red-400 text-sm text-center mt-2">{error}</p>}

        {/* Example prompts */}
        <div className="mt-6 grid grid-cols-2 gap-2">
          {[
            'What are the column types?',
            'Show summary statistics',
            'Find any outliers',
            'What trends do you see?',
          ].map((prompt) => (
            <div
              key={prompt}
              className="rounded-lg border border-zinc-800 px-3 py-2 text-xs text-zinc-500 text-center"
            >
              {prompt}
            </div>
          ))}
        </div>
        <p className="text-center text-xs text-zinc-600 mt-3">
          Load a dataset first, then ask these questions
        </p>
      </div>
    </div>
  )
}

// ── main page ─────────────────────────────────────────────────────────────────

function Home() {
  const [dataset, setDataset] = useState<DatasetContext | null>(null)
  const [parsedHeaders, setParsedHeaders] = useState<string[]>([])
  const [parsedRows, setParsedRows] = useState<string[][]>([])
  const [input, setInput] = useState('')
  const [activeTab, setActiveTab] = useState<'preview' | 'chat'>('chat')
  const { messages, sendMessage, isLoading, stop } = useAIChat(dataset)

  const handleDataset = useCallback((ctx: DatasetContext) => {
    setDataset(ctx)
    const parsed = parseCSV(ctx.csvContent)
    setParsedHeaders(parsed.headers)
    setParsedRows(parsed.rows)
    setActiveTab('chat')
    // Send initial analysis prompt automatically
    setTimeout(() => {
      sendMessage(
        `I've loaded a dataset called "${ctx.fileName}" with ${formatNumber(ctx.rowCount)} rows and ${ctx.columnNames.length} columns: ${ctx.columnNames.slice(0, 8).join(', ')}${ctx.columnNames.length > 8 ? '...' : ''}. Please give me a brief overview of this dataset and suggest 3 analyses I could run.`,
      )
    }, 100)
  }, [sendMessage])

  const clearDataset = () => {
    setDataset(null)
    setParsedHeaders([])
    setParsedRows([])
  }

  if (!dataset) {
    return (
      <div className="min-h-[calc(100vh-64px)] bg-zinc-950 flex flex-col">
        <UploadZone onData={handleDataset} />
      </div>
    )
  }

  return (
    <div className="flex flex-col h-[calc(100vh-64px)] bg-zinc-950">
      {/* Dataset bar */}
      <div className="flex items-center gap-3 px-4 py-2 bg-zinc-900 border-b border-zinc-800 flex-shrink-0">
        <Database className="w-4 h-4 text-violet-400 flex-shrink-0" />
        <span className="text-sm font-medium text-zinc-200 truncate">{dataset.fileName}</span>
        <span className="text-xs text-zinc-500 flex-shrink-0">
          {formatNumber(dataset.rowCount)} rows · {dataset.columnNames.length} columns
        </span>
        <div className="flex-1" />
        {/* Tabs */}
        <div className="flex gap-1 bg-zinc-800 rounded-lg p-0.5">
          {(['chat', 'preview'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-3 py-1 rounded-md text-xs font-medium transition-colors flex items-center gap-1.5 ${
                activeTab === tab
                  ? 'bg-zinc-700 text-white'
                  : 'text-zinc-500 hover:text-zinc-300'
              }`}
            >
              {tab === 'chat' ? <Sparkles className="w-3 h-3" /> : <Table className="w-3 h-3" />}
              {tab === 'chat' ? 'Chat' : 'Preview'}
            </button>
          ))}
        </div>
        <button
          onClick={clearDataset}
          className="p-1 rounded text-zinc-600 hover:text-zinc-400 transition-colors"
          title="Clear dataset"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Content */}
      {activeTab === 'preview' ? (
        <div className="flex-1 overflow-hidden">
          <DataTable headers={parsedHeaders} rows={parsedRows} />
        </div>
      ) : (
        <div className="flex-1 flex flex-col min-h-0">
          {/* Messages */}
          {messages.length === 0 ? (
            <div className="flex-1 flex items-center justify-center text-center px-4">
              <div>
                <Sparkles className="w-8 h-8 text-violet-400 mx-auto mb-3" />
                <p className="text-zinc-400 text-sm">Analyzing your dataset…</p>
              </div>
            </div>
          ) : (
            <Messages messages={messages} />
          )}

          {/* Input */}
          <div className="border-t border-zinc-800 px-4 py-3 flex-shrink-0">
            {isLoading && (
              <div className="flex justify-center mb-2">
                <button
                  onClick={stop}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-700 text-xs text-zinc-400 hover:text-zinc-200 hover:border-zinc-500 transition-colors"
                >
                  <Square className="w-3 h-3 fill-current" />
                  Stop
                </button>
              </div>
            )}
            <form
              onSubmit={(e) => {
                e.preventDefault()
                if (input.trim()) { sendMessage(input); setInput('') }
              }}
              className="flex items-center gap-2"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about your data…"
                disabled={isLoading}
                className="flex-1 rounded-lg bg-zinc-900 border border-zinc-700 px-4 py-2.5 text-sm text-zinc-200 placeholder-zinc-600 focus:outline-none focus:border-violet-500 transition-colors disabled:opacity-50"
              />
              <button
                type="submit"
                disabled={!input.trim() || isLoading}
                className="p-2.5 rounded-lg bg-violet-600 hover:bg-violet-500 disabled:opacity-40 text-white transition-colors flex-shrink-0"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>

            {/* Quick prompts */}
            <div className="flex gap-2 mt-2 flex-wrap">
              {[
                'Show summary statistics',
                'Find outliers',
                'Identify trends',
                'Which columns have missing values?',
              ].map((p) => (
                <button
                  key={p}
                  onClick={() => { if (!isLoading) { sendMessage(p) } }}
                  disabled={isLoading}
                  className="text-xs px-2.5 py-1 rounded-full border border-zinc-800 text-zinc-500 hover:text-zinc-300 hover:border-zinc-600 transition-colors disabled:opacity-40"
                >
                  {p}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export const Route = createFileRoute('/')({
  component: Home,
})
