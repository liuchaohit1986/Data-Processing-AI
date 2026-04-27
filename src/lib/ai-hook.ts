import {
  fetchServerSentEvents,
  useChat,
  createChatClientOptions,
} from '@tanstack/ai-react'
import type { InferChatMessages } from '@tanstack/ai-react'

export interface DatasetContext {
  csvContent: string
  fileName: string
  rowCount: number
  columnNames: string[]
}

const defaultChatOptions = createChatClientOptions({
  connection: fetchServerSentEvents('/api/chat'),
})

export type ChatMessages = InferChatMessages<typeof defaultChatOptions>

export const useAIChat = (dataset?: DatasetContext | null) => {
  const chatOptions = createChatClientOptions({
    connection: fetchServerSentEvents('/api/chat'),
    // body is merged into the `data` field of the POST body
    body: dataset
      ? {
          csvContent: dataset.csvContent,
          fileName: dataset.fileName,
          rowCount: dataset.rowCount,
          columnNames: dataset.columnNames,
        }
      : undefined,
  })

  return useChat(chatOptions as any)
}
