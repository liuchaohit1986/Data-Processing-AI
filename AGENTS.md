# AGENTS.md

## Project Overview

Data Processing AI — an AI-powered dataset analysis app built with TanStack Start on Netlify.
Users upload CSV/JSON files and chat with an AI assistant to analyze the data.

## Directory Structure

```
src/
  routes/
    __root.tsx        # Root HTML shell + header (dark theme, Database icon)
    index.tsx         # Main page: upload zone + data preview table + AI chat
    api.chat.ts       # POST /api/chat: multi-provider AI with data-analysis tools
  lib/
    ai-hook.ts        # useAIChat(dataset?) hook — wraps useChat, passes dataset in body
    data-tools.ts     # computeStats + filterRows tool definitions (server-side)
    weather-tools.ts  # Legacy weather tool (unused, can be removed)
  styles.css          # Tailwind 4 + highlight.js github-dark + scrollbar styles
```

## Key Architecture Decisions

### Data Flow
1. User uploads/pastes a file → parsed client-side with `parseCSV` / `parseJSON` in `index.tsx`
2. Parsed data stored in React state as `DatasetContext` (csvContent, fileName, rowCount, columnNames)
3. `useAIChat(dataset)` passes dataset fields as the `body` option in `createChatClientOptions`
4. TanStack AI merges `body` into the `data` field of every POST to `/api/chat`
5. `api.chat.ts` reads `body.data.{csvContent,fileName,...}` and injects them into the AI system prompt

### Tools (server-side only)
- **`computeStats`** — parses CSV, computes min/max/mean/median/uniqueCount/topValues for a column
- **`filterRows`** — filters CSV rows by column + operator + value, returns matching rows as CSV
- Both tools receive the full CSV string on each call (passed from AI context, not a separate store)

### AI Provider Fallback
Anthropic → OpenAI → Gemini → Ollama (first available API key wins). Configured in `api.chat.ts`.

### TanStack AI body option
`createChatClientOptions({ body: {...} })` — the `body` object is spread into the `data` field
of each POST request. The API handler reads `body.data` to access these fields.

## Coding Conventions

- TypeScript strict mode; `@/` alias for `src/`
- Tailwind CSS 4 utility classes; dark zinc palette (`zinc-950` background)
- No comments unless the WHY is non-obvious
- Tools defined with `toolDefinition()` + `.server()` pattern from `@tanstack/ai`
- Components in `src/routes/index.tsx` (co-located since app is single-page)
- `parseCSV` and `parseJSON` are pure client-side utilities; same `parseCSV` is exported for server tools

## Non-Obvious Details

- `createChatClientOptions` is a passthrough — TypeScript types may require `as any` cast in the hook
- CSV parsing handles quoted fields with embedded commas and escaped double-quotes
- The initial analysis message is sent automatically via `setTimeout` after dataset load to kick off the AI
- `highlight.js/styles/github-dark.css` is imported for dark-mode code block rendering in chat
