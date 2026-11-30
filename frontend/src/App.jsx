import { useState, useEffect, useCallback, useRef } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import Sidebar from './components/Sidebar'
import Header from './components/Header'
import WelcomeScreen from './components/WelcomeScreen'
import ChatInterface from './components/ChatInterface'
import { askQuestion, checkHealth } from './api'
import { loadConversations, saveConversations, createConversation, createMessage } from './storage'

export default function App() {
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [conversations, setConversations] = useState([])
  const [activeId, setActiveId] = useState(null)
  const [health, setHealth] = useState({ query: null, chromadb: null, ollama: null })
  const [loading, setLoading] = useState(false)
  const abortRef = useRef(null)

  // Load persisted conversations on mount
  useEffect(() => {
    const saved = loadConversations()
    setConversations(saved)
    if (saved.length > 0) setActiveId(saved[0].id)
  }, [])

  // Persist on change
  useEffect(() => {
    if (conversations.length > 0) saveConversations(conversations)
  }, [conversations])

  // Health check on mount and every 30s
  useEffect(() => {
    const run = async () => {
      const result = await checkHealth()
      setHealth(result)
    }
    run()
    const id = setInterval(run, 30000)
    return () => clearInterval(id)
  }, [])

  const activeConversation = conversations.find((c) => c.id === activeId) || null

  const updateConversation = useCallback((id, updater) => {
    setConversations((prev) =>
      prev.map((c) => (c.id === id ? updater(c) : c))
    )
  }, [])

  const startNewChat = useCallback(() => {
    const conv = createConversation()
    setConversations((prev) => [conv, ...prev])
    setActiveId(conv.id)
  }, [])

  const selectConversation = useCallback((id) => {
    setActiveId(id)
  }, [])

  const deleteConversation = useCallback((id) => {
    setConversations((prev) => {
      const next = prev.filter((c) => c.id !== id)
      if (id === activeId) {
        setActiveId(next.length > 0 ? next[0].id : null)
      }
      if (next.length === 0) saveConversations([])
      return next
    })
  }, [activeId])

  const sendMessage = useCallback(async (question, conversationId) => {
    // Determine or create conversation
    let convId = conversationId
    if (!convId) {
      const conv = createConversation(question)
      convId = conv.id
      setConversations((prev) => [conv, ...prev])
      setActiveId(conv.id)
    }

    const userMsg = createMessage('user', question)
    updateConversation(convId, (c) => ({
      ...c,
      title: c.messages.length === 0 ? question.slice(0, 60) : c.title,
      messages: [...c.messages, userMsg],
    }))

    setLoading(true)
    abortRef.current = new AbortController()

    try {
      const data = await askQuestion(question, abortRef.current.signal)

      const assistantMsg = createMessage(
        data.not_found ? 'not_found' : 'assistant',
        data.answer,
        {
          sources: data.sources || [],
          latency_ms: data.latency_ms,
          model: data.model,
          not_found: data.not_found,
        }
      )

      updateConversation(convId, (c) => ({
        ...c,
        messages: [...c.messages, assistantMsg],
      }))
    } catch (err) {
      if (err.name === 'AbortError') return
      const errMsg = createMessage('error', err.message || 'Request failed. Check that all services are running.')
      updateConversation(convId, (c) => ({
        ...c,
        messages: [...c.messages, errMsg],
      }))
    } finally {
      setLoading(false)
      abortRef.current = null
    }
  }, [updateConversation])

  const regenerateLastMessage = useCallback(async () => {
    if (!activeConversation) return
    const msgs = activeConversation.messages
    // Find last user message
    const lastUser = [...msgs].reverse().find((m) => m.role === 'user')
    if (!lastUser) return

    // Remove last assistant/error message if it exists
    const lastMsg = msgs[msgs.length - 1]
    if (lastMsg && lastMsg.role !== 'user') {
      updateConversation(activeId, (c) => ({
        ...c,
        messages: c.messages.slice(0, -1),
      }))
    }

    await sendMessage(lastUser.content, activeId)
  }, [activeConversation, activeId, sendMessage, updateConversation])

  const stopGeneration = useCallback(() => {
    if (abortRef.current) {
      abortRef.current.abort()
      setLoading(false)
    }
  }, [])

  // Keyboard shortcuts
  useEffect(() => {
    const handler = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault()
        startNewChat()
      }
      if (e.key === 'Escape' && loading) {
        stopGeneration()
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [startNewChat, loading, stopGeneration])

  return (
    <div className="flex h-full overflow-hidden bg-slate-25">
      {/* Sidebar */}
      <AnimatePresence initial={false}>
        {sidebarOpen && (
          <motion.div
            key="sidebar"
            initial={{ width: 0, opacity: 0 }}
            animate={{ width: 268, opacity: 1 }}
            exit={{ width: 0, opacity: 0 }}
            transition={{ duration: 0.22, ease: [0.4, 0, 0.2, 1] }}
            className="flex-shrink-0 overflow-hidden"
          >
            <Sidebar
              conversations={conversations}
              activeId={activeId}
              onNewChat={startNewChat}
              onSelect={selectConversation}
              onDelete={deleteConversation}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main area */}
      <div className="flex flex-col flex-1 min-w-0">
        <Header
          sidebarOpen={sidebarOpen}
          onToggleSidebar={() => setSidebarOpen((v) => !v)}
          health={health}
        />

        <main className="flex-1 overflow-hidden">
          {!activeConversation || activeConversation.messages.length === 0 ? (
            <WelcomeScreen
              onSend={(q) => sendMessage(q, activeConversation?.id ?? null)}
              loading={loading}
            />
          ) : (
            <ChatInterface
              conversation={activeConversation}
              loading={loading}
              onSend={(q) => sendMessage(q, activeId)}
              onRegenerate={regenerateLastMessage}
              onStop={stopGeneration}
              onNewChat={startNewChat}
            />
          )}
        </main>
      </div>
    </div>
  )
}
