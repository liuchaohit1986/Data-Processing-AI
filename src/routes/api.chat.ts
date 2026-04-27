import { createFileRoute } from '@tanstack/react-router'
import { chat, maxIterations, toServerSentEventsResponse } from '@tanstack/ai'
import { anthropicText } from '@tanstack/ai-anthropic'
import { openaiText } from '@tanstack/ai-openai'
import { geminiText } from '@tanstack/ai-gemini'
import { ollamaText } from '@tanstack/ai-ollama'

import { computeStats, filterRows } from '@/lib/data-tools'

const BASE_SYSTEM_PROMPT = `You are a Data Processing AI assistant. You help users analyze, understand, and gain insights from their datasets.

CAPABILITIES:
1. Use computeStats to compute statistics for specific columns (count, min, max, mean, median, unique values, top values)
2. Use filterRows to filter a dataset based on conditions and return matching rows
3. Directly analyze data provided in the conversation to answer questions

INSTRUCTIONS:
- When a user uploads data or asks about it, use the tools to compute accurate statistics
- Provide clear, actionable insights about the data
- Suggest interesting analyses the user might want to explore
- Format numbers clearly (round appropriately, use commas for thousands)
- When asked to filter, use filterRows and explain what was found
- Always pass the full CSV data to the tools exactly as provided
- Be proactive: offer to compute stats on important columns, identify trends, spot anomalies`

export const Route = createFileRoute('/api/chat')({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const requestSignal = request.signal

        if (requestSignal.aborted) {
          return new Response(null, { status: 499 })
        }

        const abortController = new AbortController()

        try {
          const body = await request.json()
          const { messages } = body
          const data = body.data || {}

          let provider: 'anthropic' | 'openai' | 'gemini' | 'ollama' =
            data.provider || 'ollama'
          let model: string = data.model || 'mistral:7b'

          if (process.env.ANTHROPIC_API_KEY) {
            provider = 'anthropic'
            model = 'claude-haiku-4-5'
          } else if (process.env.OPENAI_API_KEY) {
            provider = 'openai'
            model = 'gpt-4o'
          } else if (process.env.GEMINI_API_KEY) {
            provider = 'gemini'
            model = 'gemini-2.0-flash-exp'
          }

          const adapterConfig = {
            anthropic: () => anthropicText((model || 'claude-haiku-4-5') as any),
            openai: () => openaiText((model || 'gpt-4o') as any),
            gemini: () => geminiText((model || 'gemini-2.0-flash-exp') as any),
            ollama: () => ollamaText((model || 'mistral:7b') as any),
          }

          const adapter = adapterConfig[provider]()

          // Inject dataset context into system prompt if provided
          const datasetContext = data.csvContent
            ? `\n\nCURRENT DATASET:\nFile: ${data.fileName || 'dataset'} | Rows: ${data.rowCount ?? '?'} | Columns: ${data.columnNames?.join(', ') ?? '?'}\n\nFull CSV data (use this with tools):\n${data.csvContent}`
            : ''

          const systemPrompt = BASE_SYSTEM_PROMPT + datasetContext

          const stream = chat({
            adapter,
            tools: [computeStats, filterRows],
            systemPrompts: [systemPrompt],
            agentLoopStrategy: maxIterations(8),
            messages,
            abortController,
          })

          return toServerSentEventsResponse(stream, { abortController })
        } catch (error: any) {
          console.error('Chat error:', error)
          if (error.name === 'AbortError' || abortController.signal.aborted) {
            return new Response(null, { status: 499 })
          }
          return new Response(
            JSON.stringify({
              error: 'Failed to process chat request',
              message: error.message,
            }),
            {
              status: 500,
              headers: { 'Content-Type': 'application/json' },
            },
          )
        }
      },
    },
  },
})
