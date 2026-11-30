import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { BookOpen, ChevronDown, ChevronUp } from 'lucide-react'

function truncate(text, maxLen = 280) {
  if (!text) return ''
  return text.length > maxLen ? text.slice(0, maxLen) + '…' : text
}

function SourceCard({ source, index }) {
  const [expanded, setExpanded] = useState(false)
  const hasExcerpt = source.excerpt && source.excerpt.trim().length > 10

  return (
    <div className="border border-navy-100 rounded-xl overflow-hidden bg-white">
      <button
        onClick={() => setExpanded((v) => !v)}
        className="w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-navy-50/50 transition-colors group"
      >
        <div className="flex items-center justify-center w-6 h-6 rounded-md bg-navy-100 shrink-0">
          <BookOpen size={12} className="text-navy-500" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="text-xs font-600 text-navy-800 truncate">
            {source.document || 'Textbook'}
          </div>
          <div className="text-[11px] text-navy-400 mt-0.5 flex items-center gap-2">
            {source.book_page && (
              <span className="bg-navy-100 text-navy-600 px-1.5 py-0.5 rounded font-500">
                p.{source.book_page}
              </span>
            )}
            {source.chapter && (
              <span className="truncate">{source.chapter}</span>
            )}
          </div>
        </div>
        <div className="text-navy-300 group-hover:text-navy-500 transition-colors">
          {expanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
        </div>
      </button>

      <AnimatePresence>
        {expanded && hasExcerpt && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="overflow-hidden"
          >
            <div className="px-4 pb-4 pt-0">
              <div className="border-t border-navy-100 pt-3">
                <div className="text-[11px] text-navy-400 font-500 mb-1.5 uppercase tracking-wide">
                  Excerpt
                </div>
                <blockquote className="text-xs text-navy-600 leading-relaxed italic border-l-2 border-navy-200 pl-3">
                  {truncate(source.excerpt)}
                </blockquote>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

export default function SourcePanel({ sources }) {
  if (!sources || sources.length === 0) return null

  return (
    <div className="bg-navy-50/50 rounded-xl p-3 border border-navy-100 space-y-2">
      <div className="text-[11px] font-600 text-navy-500 uppercase tracking-wide px-1 mb-1">
        Textbook Sources
      </div>
      {sources.map((src, i) => (
        <SourceCard key={i} source={src} index={i} />
      ))}
    </div>
  )
}
