import { HeadContent, Scripts, createRootRoute, Link } from '@tanstack/react-router'
import { Database } from 'lucide-react'

import '../styles.css'

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1' },
      { title: 'Data Processing AI' },
    ],
  }),
  shellComponent: RootDocument,
})

function RootDocument({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
      <head>
        <HeadContent />
      </head>
      <body className="bg-zinc-950 text-zinc-100">
        <header className="h-16 border-b border-zinc-800 flex items-center px-6 gap-3 flex-shrink-0">
          <Link to="/" className="flex items-center gap-2.5 hover:opacity-80 transition-opacity">
            <div className="w-8 h-8 rounded-lg bg-violet-600/20 border border-violet-500/30 flex items-center justify-center">
              <Database className="w-4 h-4 text-violet-400" />
            </div>
            <span className="font-semibold text-white">Data Processing AI</span>
          </Link>
        </header>
        {children}
        <Scripts />
      </body>
    </html>
  )
}
