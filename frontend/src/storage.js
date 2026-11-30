// Local storage helpers for chat history persistence

const STORAGE_KEY = 'scholar_ai_conversations'

export function loadConversations() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    return JSON.parse(raw)
  } catch {
    return []
  }
}

export function saveConversations(conversations) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(conversations))
  } catch {
    // Storage full or unavailable — fail silently
  }
}

export function createConversation(firstMessage = null) {
  return {
    id: `conv_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    title: firstMessage ? firstMessage.slice(0, 60) : 'New conversation',
    createdAt: Date.now(),
    messages: [],
  }
}

export function createMessage(role, content, meta = {}) {
  return {
    id: `msg_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    role, // 'user' | 'assistant' | 'error'
    content,
    timestamp: Date.now(),
    ...meta,
  }
}
