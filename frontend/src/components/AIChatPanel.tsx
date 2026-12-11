import { useState, useEffect, useRef } from 'react'
import { Send, Loader2, Bot, User, Sparkles, MessageSquare } from 'lucide-react'
import { sendChatMessage, getChatHistory } from '../services/api'
import type { ChatMessage, NodeDetail } from '../types'

const SUGGESTED = [
  'Explain the architecture of this project',
  'Which functions depend on each other?',
  'What happens when a user logs in?',
  'Show the execution flow of start()',
  'What could break if I modify check_user?',
  'Explain the login function',
]

interface Props {
  projectId: number
  onHighlight: (nodes: string[]) => void
  selectedNode: NodeDetail | null
}

function MarkdownText({ text }: { text: string }) {
  // Simple inline markdown: bold, inline code, line breaks
  const parts = text.split(/(`[^`]+`|\*\*[^*]+\*\*)/g)
  return (
    <span>
      {parts.map((p, i) => {
        if (p.startsWith('**') && p.endsWith('**'))
          return <strong key={i} className="text-textMain font-semibold">{p.slice(2, -2)}</strong>
        if (p.startsWith('`') && p.endsWith('`'))
          return <code key={i} className="bg-bg px-1 py-0.5 rounded text-primary font-mono text-xs">{p.slice(1, -1)}</code>
        return <span key={i}>{p}</span>
      })}
    </span>
  )
}

function MessageBubble({ msg }: { msg: ChatMessage }) {
  return (
    <div className="space-y-3">
      {/* Question */}
      <div className="flex gap-2 justify-end">
        <div className="max-w-[85%] bg-primary/20 border border-primary/30 rounded-xl rounded-tr-sm px-3 py-2 text-sm">
          {msg.question}
        </div>
        <div className="w-7 h-7 rounded-full bg-primary/20 flex items-center justify-center flex-shrink-0 mt-0.5">
          <User size={13} className="text-primary" />
        </div>
      </div>
      {/* Answer */}
      <div className="flex gap-2">
        <div className="w-7 h-7 rounded-full bg-secondary/20 flex items-center justify-center flex-shrink-0 mt-0.5">
          <Bot size={13} className="text-secondary" />
        </div>
        <div className="max-w-[90%] bg-card border border-white/5 rounded-xl rounded-tl-sm px-3 py-2 text-sm text-textSecondary space-y-2">
          <div className="whitespace-pre-wrap leading-relaxed">
            {msg.answer.split('\n').map((line, i) => (
              <div key={i}><MarkdownText text={line} /></div>
            ))}
          </div>
          {msg.references && msg.references.length > 0 && (
            <div className="pt-1 border-t border-white/5 space-y-1">
              {msg.references.map((ref, i) => (
                <div key={i} className="flex items-center gap-1.5 text-xs text-textSecondary/60">
                  <span className="w-1 h-1 rounded-full bg-primary/60 flex-shrink-0" />
                  <span className="font-mono text-primary/70">{ref.name}</span>
                  <span>in {ref.file}:{ref.line}</span>
                </div>
              ))}
            </div>
          )}
          {msg.mode && (
            <div className="text-[10px] text-textSecondary/30 flex items-center gap-1">
              <Sparkles size={9} />
              {msg.mode === 'ai' ? 'AI response' : 'Rule-based analysis'}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default function AIChatPanel({ projectId, onHighlight, selectedNode }: Props) {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [loadingHistory, setLoadingHistory] = useState(true)
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    getChatHistory(projectId)
      .then(setMessages)
      .catch(() => {})
      .finally(() => setLoadingHistory(false))
  }, [projectId])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, loading])

  const send = async (question: string) => {
    if (!question.trim() || loading) return
    setInput('')
    setLoading(true)
    const tempMsg: ChatMessage = {
      id: Date.now().toString(),
      question,
      answer: '',
    }
    setMessages((prev) => [...prev, tempMsg])
    try {
      const resp = await sendChatMessage(projectId, question)
      setMessages((prev) =>
        prev.map((m) => (m.id === tempMsg.id ? { ...m, ...resp } : m)),
      )
      if (resp.highlight_nodes?.length) {
        onHighlight(resp.highlight_nodes)
      }
    } catch (e: Error | unknown) {
      setMessages((prev) =>
        prev.map((m) =>
          m.id === tempMsg.id
            ? { ...m, answer: `Error: ${(e as Error).message}` }
            : m,
        ),
      )
    } finally {
      setLoading(false)
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      send(input)
    }
  }

  // Suggest a question about the selected node
  const nodeQuestion = selectedNode
    ? `Explain ${selectedNode.name}() in ${selectedNode.file_path}`
    : null

  return (
    <div className="flex flex-col h-full">
      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {loadingHistory ? (
          <div className="flex justify-center py-8">
            <Loader2 size={20} className="animate-spin text-primary" />
          </div>
        ) : messages.length === 0 ? (
          <div className="space-y-4">
            <div className="text-center pt-6">
              <MessageSquare size={28} className="text-primary/40 mx-auto mb-2" />
              <p className="text-sm text-textSecondary">Ask anything about your codebase.</p>
            </div>
            {/* Suggestions */}
            <div className="space-y-2">
              <p className="text-xs text-textSecondary uppercase tracking-wider">Suggestions</p>
              {(nodeQuestion ? [nodeQuestion, ...SUGGESTED.slice(0, 4)] : SUGGESTED).map((s) => (
                <button
                  key={s}
                  onClick={() => send(s)}
                  className="w-full text-left text-xs px-3 py-2 rounded-lg border border-white/5 bg-card hover:border-primary/30 hover:text-textMain text-textSecondary transition-colors"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((msg) => (
            <MessageBubble key={msg.id} msg={msg} />
          ))
        )}

        {loading && (
          <div className="flex gap-2">
            <div className="w-7 h-7 rounded-full bg-secondary/20 flex items-center justify-center flex-shrink-0">
              <Bot size={13} className="text-secondary" />
            </div>
            <div className="bg-card border border-white/5 rounded-xl rounded-tl-sm px-3 py-2">
              <div className="flex gap-1">
                <div className="w-1.5 h-1.5 rounded-full bg-primary animate-bounce" style={{ animationDelay: '0ms' }} />
                <div className="w-1.5 h-1.5 rounded-full bg-primary animate-bounce" style={{ animationDelay: '150ms' }} />
                <div className="w-1.5 h-1.5 rounded-full bg-primary animate-bounce" style={{ animationDelay: '300ms' }} />
              </div>
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className="border-t border-white/5 p-3">
        {nodeQuestion && messages.length > 0 && (
          <button
            onClick={() => send(nodeQuestion)}
            className="w-full text-left text-xs px-3 py-2 rounded-lg border border-white/5 bg-card hover:border-primary/30 text-textSecondary mb-2 truncate transition-colors"
          >
            💡 {nodeQuestion}
          </button>
        )}
        <div className="flex gap-2">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask about your codebase…"
            rows={2}
            className="flex-1 resize-none bg-card border border-white/10 rounded-xl px-3 py-2 text-sm text-textMain placeholder-textSecondary/50 focus:outline-none focus:border-primary/50 transition-colors"
            disabled={loading}
          />
          <button
            onClick={() => send(input)}
            disabled={!input.trim() || loading}
            className="p-3 rounded-xl bg-primary hover:bg-secondary text-white disabled:opacity-40 transition-colors self-end"
          >
            {loading ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
          </button>
        </div>
      </div>
    </div>
  )
}
