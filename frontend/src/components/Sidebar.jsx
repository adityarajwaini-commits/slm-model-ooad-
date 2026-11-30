import { motion } from 'framer-motion'
import { BookOpen, MessageSquarePlus, Trash2, Clock } from 'lucide-react'

function timeAgo(ts) {
  const diff = Date.now() - ts
  const m = Math.floor(diff / 60000)
  if (m < 1) return 'Just now'
  if (m < 60) return `${m}m ago`
  const h = Math.floor(m / 60)
  if (h < 24) return `${h}h ago`
  return `${Math.floor(h / 24)}d ago`
}

export default function Sidebar({ conversations, activeId, onNewChat, onSelect, onDelete }) {
  return (
    <div className="flex flex-col h-full bg-white border-r border-navy-100/60 w-[268px]">
      {/* Brand */}
      <div className="flex items-center gap-3 px-5 py-5 border-b border-navy-100/40">
        <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-navy-900">
          <BookOpen size={16} className="text-white" strokeWidth={2} />
        </div>
        <div>
          <div className="text-sm font-700 text-navy-950 tracking-tight leading-none">Scholar AI</div>
          <div className="text-[11px] text-navy-400 mt-0.5 font-400">Textbook Assistant</div>
        </div>
      </div>

      {/* New Chat */}
      <div className="px-3 pt-4 pb-2">
        <motion.button
          whileHover={{ scale: 1.01 }}
          whileTap={{ scale: 0.98 }}
          onClick={onNewChat}
          className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg border border-navy-200 hover:border-navy-400 hover:bg-navy-50 text-navy-700 text-sm font-500 transition-all duration-150"
        >
          <MessageSquarePlus size={15} strokeWidth={2} />
          New Chat
          <span className="ml-auto text-[10px] text-navy-300 font-400">⌘K</span>
        </motion.button>
      </div>

      {/* Conversations */}
      <div className="flex-1 overflow-y-auto px-3 py-1 space-y-0.5">
        {conversations.length === 0 && (
          <div className="text-center text-navy-300 text-xs py-8 leading-relaxed">
            Your conversations<br/>will appear here
          </div>
        )}
        {conversations.map((conv) => (
          <ConversationItem
            key={conv.id}
            conv={conv}
            isActive={conv.id === activeId}
            onSelect={onSelect}
            onDelete={onDelete}
          />
        ))}
      </div>

      {/* Footer */}
      <div className="px-5 py-4 border-t border-navy-100/40">
        <div className="flex items-center gap-2 text-[11px] text-navy-300">
          <div className="w-1.5 h-1.5 rounded-full bg-green-400" />
          <span>100% Local · No Cloud</span>
        </div>
      </div>
    </div>
  )
}

function ConversationItem({ conv, isActive, onSelect, onDelete }) {
  const preview = conv.messages.find((m) => m.role === 'user')?.content || conv.title

  return (
    <motion.div
      layout
      initial={{ opacity: 0, x: -8 }}
      animate={{ opacity: 1, x: 0 }}
      className={`group relative flex items-start gap-2 px-3 py-2.5 rounded-lg cursor-pointer transition-all duration-150 ${
        isActive
          ? 'bg-navy-50 border border-navy-200'
          : 'hover:bg-slate-25 border border-transparent hover:border-navy-100'
      }`}
      onClick={() => onSelect(conv.id)}
    >
      <div className="flex-1 min-w-0">
        <div className={`text-xs font-500 truncate ${isActive ? 'text-navy-900' : 'text-navy-700'}`}>
          {preview.length > 55 ? preview.slice(0, 55) + '…' : preview}
        </div>
        <div className="flex items-center gap-1 mt-1 text-[10px] text-navy-300">
          <Clock size={9} />
          {timeAgo(conv.createdAt)}
          <span className="ml-1">· {conv.messages.length} msgs</span>
        </div>
      </div>
      <button
        onClick={(e) => { e.stopPropagation(); onDelete(conv.id) }}
        className="opacity-0 group-hover:opacity-100 p-1 rounded hover:text-red-400 text-navy-300 transition-all"
      >
        <Trash2 size={12} />
      </button>
    </motion.div>
  )
}
