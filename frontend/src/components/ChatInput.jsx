import { useState, useRef, useEffect, useCallback } from 'react'
import { motion } from 'framer-motion'
import { Send, Loader2 } from 'lucide-react'

export default function ChatInput({ onSend, loading, autoFocus = false }) {
  const [value, setValue] = useState('')
  const textareaRef = useRef(null)

  useEffect(() => {
    if (autoFocus && textareaRef.current) {
      textareaRef.current.focus()
    }
  }, [autoFocus])

  const autoResize = useCallback(() => {
    const el = textareaRef.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = Math.min(el.scrollHeight, 200) + 'px'
  }, [])

  const handleChange = (e) => {
    setValue(e.target.value)
    autoResize()
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      submit()
    }
  }

  const submit = () => {
    const q = value.trim()
    if (!q || loading) return
    setValue('')
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto'
    }
    onSend(q)
  }

  const canSend = value.trim().length > 0 && !loading

  return (
    <div className="relative flex items-end gap-3 bg-white border border-navy-200 rounded-2xl px-4 py-3 shadow-sm focus-within:border-navy-400 focus-within:shadow-md transition-all duration-200">
      <textarea
        ref={textareaRef}
        value={value}
        onChange={handleChange}
        onKeyDown={handleKeyDown}
        placeholder="Ask anything about your textbook…"
        rows={1}
        disabled={loading}
        className="flex-1 resize-none bg-transparent outline-none text-sm text-navy-900 placeholder-navy-300 leading-relaxed disabled:opacity-60 min-h-[24px] max-h-[200px] overflow-y-auto"
      />
      <motion.button
        whileHover={canSend ? { scale: 1.05 } : {}}
        whileTap={canSend ? { scale: 0.95 } : {}}
        onClick={submit}
        disabled={!canSend}
        className={`flex items-center justify-center w-9 h-9 rounded-xl transition-all duration-150 shrink-0 ${
          canSend
            ? 'bg-navy-900 text-white hover:bg-navy-700 shadow-sm'
            : 'bg-navy-100 text-navy-300 cursor-not-allowed'
        }`}
        title="Send (Enter)"
      >
        {loading ? (
          <Loader2 size={16} className="animate-spin" />
        ) : (
          <Send size={16} strokeWidth={2} />
        )}
      </motion.button>
    </div>
  )
}
