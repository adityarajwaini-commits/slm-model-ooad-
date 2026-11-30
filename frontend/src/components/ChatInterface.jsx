import { useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import MessageBubble from './MessageBubble'
import ChatInput from './ChatInput'
import LoadingIndicator from './LoadingIndicator'
import { RefreshCw, MessageSquarePlus, Square } from 'lucide-react'

export default function ChatInterface({
  conversation,
  loading,
  onSend,
  onRegenerate,
  onStop,
  onNewChat,
}) {
  const bottomRef = useRef(null)
  const msgs = conversation?.messages || []

  // Auto-scroll to bottom on new messages
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [msgs.length, loading])

  return (
    <div className="flex flex-col h-full">
      {/* Messages area */}
      <div className="flex-1 overflow-y-auto">
        <div className="max-w-2xl mx-auto px-4 py-6 space-y-6">
          <AnimatePresence initial={false}>
            {msgs.map((msg) => (
              <motion.div
                key={msg.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25, ease: [0.4, 0, 0.2, 1] }}
              >
                <MessageBubble msg={msg} />
              </motion.div>
            ))}
          </AnimatePresence>

          {loading && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="flex items-start gap-3"
            >
              <div className="flex items-center justify-center w-8 h-8 rounded-full bg-navy-900 shrink-0">
                <span className="text-white text-xs font-700">S</span>
              </div>
              <div className="mt-1.5">
                <LoadingIndicator />
              </div>
            </motion.div>
          )}

          <div ref={bottomRef} />
        </div>
      </div>

      {/* Bottom action bar */}
      <div className="border-t border-navy-100/50 bg-white/80 backdrop-blur-sm">
        <div className="max-w-2xl mx-auto px-4 py-3">
          {/* Action buttons */}
          <div className="flex items-center gap-2 mb-2.5">
            {loading ? (
              <button
                onClick={onStop}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-red-200 bg-red-50 text-red-600 text-xs font-500 hover:bg-red-100 transition-colors"
              >
                <Square size={11} fill="currentColor" />
                Stop
              </button>
            ) : (
              <>
                <button
                  onClick={onRegenerate}
                  disabled={msgs.length === 0}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-navy-200 text-navy-500 text-xs font-500 hover:bg-navy-50 hover:border-navy-300 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <RefreshCw size={11} />
                  Regenerate
                </button>
                <button
                  onClick={onNewChat}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-navy-200 text-navy-500 text-xs font-500 hover:bg-navy-50 hover:border-navy-300 transition-colors"
                >
                  <MessageSquarePlus size={11} />
                  New Chat
                </button>
              </>
            )}
          </div>

          <ChatInput onSend={onSend} loading={loading} />
        </div>
      </div>
    </div>
  )
}
