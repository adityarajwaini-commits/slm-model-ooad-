import { useState } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { motion, AnimatePresence } from 'framer-motion'
import { Copy, Check, ChevronDown, ChevronUp, BookOpen, AlertCircle, User } from 'lucide-react'
import SourcePanel from './SourcePanel'

function CopyButton({ text }) {
  const [copied, setCopied] = useState(false)
  const copy = () => {
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    })
  }
  return (
    <button
      onClick={copy}
      className="flex items-center gap-1 px-2 py-1 rounded-md text-[11px] text-navy-400 hover:text-navy-700 hover:bg-navy-100 transition-colors"
      title="Copy answer"
    >
      {copied ? <Check size={12} className="text-emerald-500" /> : <Copy size={12} />}
      {copied ? 'Copied' : 'Copy'}
    </button>
  )
}

export default function MessageBubble({ msg }) {
  const [sourcesOpen, setSourcesOpen] = useState(false)

  if (msg.role === 'user') {
    return (
      <div className="flex justify-end gap-3">
        <div className="max-w-[80%]">
          <div className="bg-navy-900 text-white rounded-2xl rounded-tr-sm px-4 py-3 text-sm leading-relaxed">
            {msg.content}
          </div>
        </div>
        <div className="flex items-center justify-center w-8 h-8 rounded-full bg-navy-100 shrink-0">
          <User size={15} className="text-navy-500" />
        </div>
      </div>
    )
  }

  if (msg.role === 'error') {
    return (
      <div className="flex items-start gap-3">
        <div className="flex items-center justify-center w-8 h-8 rounded-full bg-red-100 shrink-0">
          <AlertCircle size={15} className="text-red-500" />
        </div>
        <div className="flex-1 bg-red-50 border border-red-200 rounded-2xl rounded-tl-sm px-4 py-3">
          <div className="text-sm font-500 text-red-700 mb-0.5">Error</div>
          <div className="text-sm text-red-600 leading-relaxed">{msg.content}</div>
          <div className="text-xs text-red-400 mt-2">Make sure all services are running (Query Server, ChromaDB, Ollama, n8n).</div>
        </div>
      </div>
    )
  }

  const isNotFound = msg.role === 'not_found' || msg.not_found

  return (
    <div className="flex items-start gap-3">
      {/* Scholar AI Avatar */}
      <div className="flex items-center justify-center w-8 h-8 rounded-full bg-navy-900 shrink-0">
        <span className="text-white text-xs font-700">S</span>
      </div>

      <div className="flex-1 min-w-0">
        {isNotFound && (
          <div className="flex items-center gap-2 mb-2 px-3 py-2 rounded-lg bg-amber-50 border border-amber-200">
            <AlertCircle size={13} className="text-amber-500 shrink-0" />
            <span className="text-xs text-amber-700 font-500">
              Answer not found in textbook — responding from general knowledge.
            </span>
          </div>
        )}

        {/* Markdown content */}
        <div className="prose-scholar text-sm">
          <ReactMarkdown
            remarkPlugins={[remarkGfm]}
            components={{
              code({ node, inline, className, children, ...props }) {
                if (inline) {
                  return <code className={className} {...props}>{children}</code>
                }
                return (
                  <pre>
                    <code className={className} {...props}>{children}</code>
                  </pre>
                )
              },
            }}
          >
            {msg.content}
          </ReactMarkdown>
        </div>

        {/* Footer: meta + actions */}
        <div className="flex items-center gap-2 mt-3 flex-wrap">
          {msg.latency_ms && (
            <span className="text-[11px] text-navy-300">
              {(msg.latency_ms / 1000).toFixed(1)}s
            </span>
          )}
          {msg.model && (
            <span className="text-[11px] text-navy-300">· {msg.model}</span>
          )}
          <div className="ml-auto flex items-center gap-1">
            <CopyButton text={msg.content} />
            {msg.sources && msg.sources.length > 0 && (
              <button
                onClick={() => setSourcesOpen((v) => !v)}
                className="flex items-center gap-1 px-2 py-1 rounded-md text-[11px] text-navy-400 hover:text-navy-700 hover:bg-navy-100 transition-colors"
              >
                <BookOpen size={12} />
                {msg.sources.length} source{msg.sources.length !== 1 ? 's' : ''}
                {sourcesOpen ? <ChevronUp size={11} /> : <ChevronDown size={11} />}
              </button>
            )}
          </div>
        </div>

        {/* Sources panel */}
        <AnimatePresence>
          {sourcesOpen && msg.sources?.length > 0 && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.2 }}
              className="overflow-hidden mt-2"
            >
              <SourcePanel sources={msg.sources} />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}
