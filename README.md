# Data Processing AI

An AI-powered data analysis application that lets you upload CSV or JSON datasets and ask natural-language questions about them. Built with TanStack Start and deployed on Netlify.

## Features

- **Drag & Drop Upload** — Upload CSV or JSON files; paste raw data directly
- **Data Preview** — Tabular view of uploaded data
- **AI Chat** — Ask questions like "What are the trends?", "Find outliers", "Show me summary statistics"
- **Structured Tools** — AI uses `computeStats` and `filterRows` tools for precise analysis
- **Multi-Provider AI** — Automatically uses Anthropic → OpenAI → Gemini → Ollama based on available keys

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | TanStack Start (SSR + file-based routing) |
| UI | React 19, Tailwind CSS 4 |
| AI | TanStack AI with tool calling |
| Language | TypeScript 5.7 (strict mode) |
| Deployment | Netlify |

## Getting Started

```bash
# Install dependencies
npm install

# Set at least one AI provider key in .env
ANTHROPIC_API_KEY=sk-ant-...
# or OPENAI_API_KEY, GOOGLE_GENERATIVE_AI_API_KEY, OLLAMA_BASE_URL

# Start dev server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) and upload a CSV or JSON file to start analyzing.

## Environment Variables

| Variable | Provider |
|---|---|
| `ANTHROPIC_API_KEY` | Anthropic Claude (preferred) |
| `OPENAI_API_KEY` | OpenAI GPT-4o |
| `GOOGLE_GENERATIVE_AI_API_KEY` | Google Gemini |
| `OLLAMA_BASE_URL` | Ollama (local models) |
# Data-Processing-AI
