import { motion } from 'framer-motion'
import { PanelLeftClose, PanelLeftOpen, Cpu, Database, Zap } from 'lucide-react'

function StatusDot({ ok, label }) {
  return (
    <div className="flex items-center gap-1.5">
      <motion.div
        animate={{ opacity: ok === null ? [1, 0.3, 1] : 1 }}
        transition={{ repeat: ok === null ? Infinity : 0, duration: 1.4 }}
        className={`w-1.5 h-1.5 rounded-full ${
          ok === null ? 'bg-amber-400' : ok ? 'bg-emerald-400' : 'bg-red-400'
        }`}
      />
      <span className={`text-[11px] font-500 ${
        ok === null ? 'text-amber-500' : ok ? 'text-emerald-600' : 'text-red-500'
      }`}>
        {label}
      </span>
    </div>
  )
}

export default function Header({ sidebarOpen, onToggleSidebar, health }) {
  const allOk = health.query && health.chromadb && health.ollama
  const anyNull = health.query === null || health.chromadb === null || health.ollama === null

  return (
    <header className="flex items-center justify-between px-4 py-3 bg-white border-b border-navy-100/50 shrink-0">
      {/* Left: sidebar toggle */}
      <button
        onClick={onToggleSidebar}
        className="p-1.5 rounded-lg text-navy-400 hover:text-navy-700 hover:bg-navy-50 transition-colors"
        title={sidebarOpen ? 'Close sidebar' : 'Open sidebar'}
      >
        {sidebarOpen ? <PanelLeftClose size={18} /> : <PanelLeftOpen size={18} />}
      </button>

      {/* Center: title on mobile */}
      <div className="text-sm font-600 text-navy-900 md:hidden">Scholar AI</div>

      {/* Right: service status */}
      <div className="flex items-center gap-4">
        <div className="hidden sm:flex items-center gap-4 mr-2">
          <div className="flex items-center gap-1.5">
            <Zap size={12} className="text-navy-300" />
            <StatusDot ok={health.query} label="Query" />
          </div>
          <div className="flex items-center gap-1.5">
            <Database size={12} className="text-navy-300" />
            <StatusDot ok={health.chromadb} label="ChromaDB" />
          </div>
          <div className="flex items-center gap-1.5">
            <Cpu size={12} className="text-navy-300" />
            <StatusDot ok={health.ollama} label="Ollama" />
          </div>
        </div>

        {/* Summary pill */}
        <div className={`hidden md:flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-500 border ${
          anyNull
            ? 'border-amber-200 bg-amber-50 text-amber-600'
            : allOk
            ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
            : 'border-red-200 bg-red-50 text-red-600'
        }`}>
          <div className={`w-1.5 h-1.5 rounded-full ${
            anyNull ? 'bg-amber-400' : allOk ? 'bg-emerald-400' : 'bg-red-400'
          }`} />
          {anyNull ? 'Connecting…' : allOk ? 'All systems online' : 'Service offline'}
        </div>
      </div>
    </header>
  )
}
