import { useState } from 'react'
import { motion } from 'framer-motion'
import { BookOpen, Sparkles } from 'lucide-react'
import ChatInput from './ChatInput'

const SUGGESTED = [
  'What is the difference between aggregation and composition in UML?',
  'Explain the concept of polymorphism with a UML class diagram example.',
  'What are the five phases of object-oriented development?',
  'How is a use case diagram used in object-oriented modeling?',
]

export default function WelcomeScreen({ onSend, loading }) {
  return (
    <div className="flex flex-col items-center justify-center h-full px-4 overflow-y-auto py-8">
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.4, 0, 0.2, 1] }}
        className="w-full max-w-2xl flex flex-col items-center"
      >
        {/* Logo mark */}
        <div className="flex items-center justify-center w-14 h-14 rounded-2xl bg-navy-900 shadow-lg shadow-navy-900/20 mb-6">
          <BookOpen size={26} className="text-white" strokeWidth={1.75} />
        </div>

        {/* Heading */}
        <h1 className="text-3xl font-700 text-navy-950 tracking-tight text-center leading-tight mb-2">
          Your textbook.{' '}
          <span className="text-navy-500">Reimagined.</span>
        </h1>
        <p className="text-sm text-navy-400 text-center max-w-md leading-relaxed mb-10">
          Ask anything about{' '}
          <span className="text-navy-600 font-500">Object-Oriented Modeling &amp; Design with UML</span>.
          Powered entirely by local AI — no cloud, no data sharing.
        </p>

        {/* Suggested questions */}
        <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-2.5 mb-8">
          {SUGGESTED.map((q, i) => (
            <SuggestedCard key={i} question={q} onSend={onSend} disabled={loading} />
          ))}
        </div>

        {/* Chat input */}
        <div className="w-full">
          <ChatInput onSend={onSend} loading={loading} autoFocus />
        </div>

        {/* Keyboard hint */}
        <p className="mt-4 text-[11px] text-navy-300">
          Press <kbd className="px-1.5 py-0.5 rounded bg-navy-100 text-navy-500 font-mono text-[10px]">⌘K</kbd> to start a new chat · <kbd className="px-1.5 py-0.5 rounded bg-navy-100 text-navy-500 font-mono text-[10px]">Esc</kbd> to cancel
        </p>
      </motion.div>
    </div>
  )
}

function SuggestedCard({ question, onSend, disabled }) {
  return (
    <motion.button
      whileHover={{ scale: 1.01, y: -1 }}
      whileTap={{ scale: 0.98 }}
      disabled={disabled}
      onClick={() => onSend(question)}
      className="text-left px-4 py-3.5 rounded-xl border border-navy-100 bg-white hover:border-navy-300 hover:bg-navy-50 hover:shadow-sm transition-all duration-150 group disabled:opacity-50 disabled:cursor-not-allowed"
    >
      <div className="flex items-start gap-2.5">
        <Sparkles size={13} className="text-navy-300 group-hover:text-navy-400 mt-0.5 shrink-0 transition-colors" />
        <span className="text-xs text-navy-700 group-hover:text-navy-900 leading-relaxed transition-colors">
          {question}
        </span>
      </div>
    </motion.button>
  )
}
