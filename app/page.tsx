'use client'

import React, { useState, useEffect, useRef, useCallback } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import parseLLMJson from '@/lib/jsonParser'
import { KnowledgeBaseUpload } from '@/components/KnowledgeBaseUpload'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { cn } from '@/lib/utils'
import {
  HiChatBubbleLeftRight,
  HiTicket,
  HiPaperAirplane,
  HiPlus,
  HiChevronDown,
  HiChevronUp,
  HiCheck,
  HiXMark,
  HiArrowTrendingUp,
  HiArrowTrendingDown,
  HiClock,
  HiExclamationTriangle,
  HiBookOpen,
  HiArrowPath,
  HiChevronRight,
  HiInformationCircle,
  HiFunnel,
  HiMagnifyingGlass
} from 'react-icons/hi2'
import {
  BiSupport,
  BiConversation,
  BiChart,
  BiCheckCircle,
  BiErrorCircle,
  BiBot,
  BiFile
} from 'react-icons/bi'

// ============================================================
// CONSTANTS
// ============================================================
const MANAGER_AGENT_ID = '699c10827f7b28da0b8f81e7'
const KB_AGENT_ID = '699c105d7f7b28da0b8f81d3'
const TICKET_AGENT_ID = '699c106d7f7b28da0b8f81db'
const RAG_ID = '699c1043b45a5c2df18cc96b'

// ============================================================
// TYPES
// ============================================================
interface ChatMessage {
  id: string
  role: 'user' | 'agent'
  content: string
  timestamp: string
  responseType?: string
  ticketId?: string
  priority?: string
  source?: string
  resolved?: boolean
}

interface Conversation {
  id: string
  sessionId: string
  messages: ChatMessage[]
  status: 'resolved' | 'escalated' | 'pending'
  createdAt: string
  title: string
  lastActivity: string
}

// ============================================================
// SAMPLE DATA
// ============================================================
function generateSampleConversations(): Conversation[] {
  return [
    {
      id: 'conv-sample-1',
      sessionId: 'session-sample-1',
      messages: [
        { id: 'msg-s1a', role: 'user', content: 'How do I reset my password?', timestamp: '2026-02-23T09:15:00Z' },
        { id: 'msg-s1b', role: 'agent', content: 'To reset your password, go to Settings > Account > Security and click "Reset Password". You will receive a confirmation email with a reset link. The link expires after 24 hours.\n\n**Steps:**\n1. Navigate to Settings\n2. Click Account\n3. Select Security\n4. Click "Reset Password"\n5. Check your email for the reset link', timestamp: '2026-02-23T09:15:05Z', responseType: 'kb_answer', source: 'Account Management', resolved: true },
      ],
      status: 'resolved',
      createdAt: '2026-02-23T09:15:00Z',
      title: 'Password Reset',
      lastActivity: '2026-02-23T09:15:05Z',
    },
    {
      id: 'conv-sample-2',
      sessionId: 'session-sample-2',
      messages: [
        { id: 'msg-s2a', role: 'user', content: 'My account has been charged twice for the same order #ORD-4521', timestamp: '2026-02-23T10:30:00Z' },
        { id: 'msg-s2b', role: 'agent', content: 'I understand your concern about the double charge for order #ORD-4521. I have created a support ticket for our billing team to investigate and process a refund for the duplicate charge. You should receive an update within 24-48 hours.', timestamp: '2026-02-23T10:30:08Z', responseType: 'ticket_created', ticketId: 'TKT-78234', priority: 'high', source: 'Billing System', resolved: false },
      ],
      status: 'escalated',
      createdAt: '2026-02-23T10:30:00Z',
      title: 'Double Charge Issue',
      lastActivity: '2026-02-23T10:30:08Z',
    },
    {
      id: 'conv-sample-3',
      sessionId: 'session-sample-3',
      messages: [
        { id: 'msg-s3a', role: 'user', content: 'What are your business hours?', timestamp: '2026-02-23T11:00:00Z' },
        { id: 'msg-s3b', role: 'agent', content: 'Our business hours are:\n\n- **Monday to Friday:** 9:00 AM - 6:00 PM (EST)\n- **Saturday:** 10:00 AM - 2:00 PM (EST)\n- **Sunday:** Closed\n\nFor urgent issues outside business hours, our AI support is available 24/7.', timestamp: '2026-02-23T11:00:03Z', responseType: 'kb_answer', source: 'General Info', resolved: true },
      ],
      status: 'resolved',
      createdAt: '2026-02-23T11:00:00Z',
      title: 'Business Hours Inquiry',
      lastActivity: '2026-02-23T11:00:03Z',
    },
    {
      id: 'conv-sample-4',
      sessionId: 'session-sample-4',
      messages: [
        { id: 'msg-s4a', role: 'user', content: 'I cannot access the API documentation. Getting 403 errors.', timestamp: '2026-02-23T13:45:00Z' },
        { id: 'msg-s4b', role: 'agent', content: 'I have escalated this API access issue to our technical team. A ticket has been created for immediate investigation. Our engineering team will check your API key permissions and resolve the 403 error.', timestamp: '2026-02-23T13:45:10Z', responseType: 'ticket_created', ticketId: 'TKT-78240', priority: 'urgent', source: 'Technical Support', resolved: false },
      ],
      status: 'escalated',
      createdAt: '2026-02-23T13:45:00Z',
      title: 'API Access Error',
      lastActivity: '2026-02-23T13:45:10Z',
    },
    {
      id: 'conv-sample-5',
      sessionId: 'session-sample-5',
      messages: [
        { id: 'msg-s5a', role: 'user', content: 'How do I upgrade my subscription plan?', timestamp: '2026-02-23T14:20:00Z' },
        { id: 'msg-s5b', role: 'agent', content: 'To upgrade your subscription plan:\n\n1. Go to **Account Settings**\n2. Click on **Billing & Plans**\n3. Select your desired plan\n4. Click **Upgrade**\n5. Confirm payment details\n\nThe upgrade takes effect immediately. You will be charged a prorated amount for the remainder of the current billing cycle.', timestamp: '2026-02-23T14:20:04Z', responseType: 'kb_answer', source: 'Billing FAQ', resolved: true },
      ],
      status: 'resolved',
      createdAt: '2026-02-23T14:20:00Z',
      title: 'Subscription Upgrade',
      lastActivity: '2026-02-23T14:20:04Z',
    },
  ]
}

// ============================================================
// MARKDOWN RENDERER
// ============================================================
function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    i % 2 === 1 ? (
      <strong key={i} className="font-semibold">
        {part}
      </strong>
    ) : (
      part
    )
  )
}

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-1.5">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### '))
          return (
            <h4 key={i} className="font-semibold text-sm mt-3 mb-1">
              {line.slice(4)}
            </h4>
          )
        if (line.startsWith('## '))
          return (
            <h3 key={i} className="font-semibold text-base mt-3 mb-1">
              {line.slice(3)}
            </h3>
          )
        if (line.startsWith('# '))
          return (
            <h2 key={i} className="font-bold text-lg mt-4 mb-2">
              {line.slice(2)}
            </h2>
          )
        if (line.startsWith('- ') || line.startsWith('* '))
          return (
            <li key={i} className="ml-4 list-disc text-sm leading-relaxed">
              {formatInline(line.slice(2))}
            </li>
          )
        if (/^\d+\.\s/.test(line))
          return (
            <li key={i} className="ml-4 list-decimal text-sm leading-relaxed">
              {formatInline(line.replace(/^\d+\.\s/, ''))}
            </li>
          )
        if (!line.trim()) return <div key={i} className="h-1" />
        return (
          <p key={i} className="text-sm leading-relaxed">
            {formatInline(line)}
          </p>
        )
      })}
    </div>
  )
}

// ============================================================
// ERROR BOUNDARY
// ============================================================
class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-muted-foreground mb-4 text-sm">{this.state.error}</p>
            <button
              onClick={() => this.setState({ hasError: false, error: '' })}
              className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm"
            >
              Try again
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// ============================================================
// HELPER: format timestamps
// ============================================================
function formatTime(ts: string): string {
  try {
    const d = new Date(ts)
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  } catch {
    return ''
  }
}

function formatDateTime(ts: string): string {
  try {
    const d = new Date(ts)
    return d.toLocaleDateString([], { month: 'short', day: 'numeric' }) + ' ' + d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  } catch {
    return ''
  }
}

// ============================================================
// SUB-COMPONENTS
// ============================================================

function PulsingDots() {
  return (
    <div className="flex items-center gap-1.5 py-2 px-1">
      <span className="w-2 h-2 rounded-full bg-muted-foreground/60 animate-bounce" style={{ animationDelay: '0ms' }} />
      <span className="w-2 h-2 rounded-full bg-muted-foreground/60 animate-bounce" style={{ animationDelay: '150ms' }} />
      <span className="w-2 h-2 rounded-full bg-muted-foreground/60 animate-bounce" style={{ animationDelay: '300ms' }} />
    </div>
  )
}

function StatusBadge({ status }: { status: string }) {
  if (status === 'resolved') {
    return <Badge className="bg-emerald-100 text-emerald-700 border-emerald-200 hover:bg-emerald-100 text-xs font-medium">Resolved</Badge>
  }
  if (status === 'escalated') {
    return <Badge className="bg-amber-100 text-amber-700 border-amber-200 hover:bg-amber-100 text-xs font-medium">Escalated</Badge>
  }
  return <Badge className="bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-100 text-xs font-medium">Pending</Badge>
}

function PriorityBadge({ priority }: { priority: string }) {
  const p = (priority ?? '').toLowerCase()
  if (p === 'urgent') {
    return <Badge className="bg-red-100 text-red-700 border-red-200 hover:bg-red-100 text-xs font-medium">Urgent</Badge>
  }
  if (p === 'high') {
    return <Badge className="bg-orange-100 text-orange-700 border-orange-200 hover:bg-orange-100 text-xs font-medium">High</Badge>
  }
  if (p === 'medium') {
    return <Badge className="bg-yellow-100 text-yellow-700 border-yellow-200 hover:bg-yellow-100 text-xs font-medium">Medium</Badge>
  }
  if (p === 'low') {
    return <Badge className="bg-blue-100 text-blue-700 border-blue-200 hover:bg-blue-100 text-xs font-medium">Low</Badge>
  }
  return <Badge variant="outline" className="text-xs font-medium">{priority || 'N/A'}</Badge>
}

function TicketConfirmationCard({ message }: { message: ChatMessage }) {
  return (
    <Card className="border-emerald-200 bg-emerald-50/50 mt-2 overflow-hidden">
      <div className="h-1 bg-gradient-to-r from-emerald-400 to-teal-400" />
      <CardContent className="p-4 space-y-3">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-emerald-100 flex items-center justify-center">
            <HiCheck className="w-4 h-4 text-emerald-600" />
          </div>
          <div>
            <p className="text-sm font-semibold text-emerald-800">Ticket Created</p>
            <p className="text-xs text-emerald-600">Support ticket has been filed</p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-0.5">
            <p className="text-xs text-muted-foreground">Ticket ID</p>
            <p className="text-sm font-mono font-medium">{message?.ticketId || 'N/A'}</p>
          </div>
          <div className="space-y-0.5">
            <p className="text-xs text-muted-foreground">Priority</p>
            <PriorityBadge priority={message?.priority || ''} />
          </div>
          {message?.source ? (
            <div className="space-y-0.5">
              <p className="text-xs text-muted-foreground">Source</p>
              <p className="text-sm">{message.source}</p>
            </div>
          ) : null}
          <div className="space-y-0.5">
            <p className="text-xs text-muted-foreground">Status</p>
            <Badge className="bg-amber-100 text-amber-700 border-amber-200 hover:bg-amber-100 text-xs">In Progress</Badge>
          </div>
        </div>
        {message?.content ? (
          <div className="pt-2 border-t border-emerald-200">
            <div className="text-sm text-foreground">{renderMarkdown(message.content)}</div>
          </div>
        ) : null}
      </CardContent>
    </Card>
  )
}

function StatCard({ icon, label, value, trend, trendUp }: { icon: React.ReactNode; label: string; value: string | number; trend?: string; trendUp?: boolean }) {
  return (
    <Card className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] shadow-md">
      <CardContent className="p-5">
        <div className="flex items-start justify-between">
          <div className="space-y-2">
            <p className="text-sm text-muted-foreground font-medium tracking-tight">{label}</p>
            <p className="text-2xl font-semibold tracking-tight">{value}</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
            {icon}
          </div>
        </div>
        {trend ? (
          <div className="flex items-center gap-1 mt-3">
            {trendUp ? (
              <HiArrowTrendingUp className="w-3.5 h-3.5 text-emerald-600" />
            ) : (
              <HiArrowTrendingDown className="w-3.5 h-3.5 text-red-500" />
            )}
            <span className={cn('text-xs font-medium', trendUp ? 'text-emerald-600' : 'text-red-500')}>{trend}</span>
          </div>
        ) : null}
      </CardContent>
    </Card>
  )
}

// ============================================================
// MAIN PAGE COMPONENT
// ============================================================
export default function Page() {
  // --- Navigation ---
  const [activeScreen, setActiveScreen] = useState<'chat' | 'dashboard' | 'kb'>('chat')

  // --- Sample Data Toggle ---
  const [showSample, setShowSample] = useState(false)

  // --- Chat State ---
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null)
  const [inputValue, setInputValue] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [chatError, setChatError] = useState<string | null>(null)
  const [showHistory, setShowHistory] = useState(true)
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  // --- Dashboard State ---
  const [dashFilter, setDashFilter] = useState<'all' | 'resolved' | 'escalated' | 'pending'>('all')
  const [expandedRow, setExpandedRow] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')

  // --- Computed data (merged sample + real) ---
  const sampleConversations = React.useMemo(() => generateSampleConversations(), [])
  const allConversations = showSample
    ? [...sampleConversations, ...conversations]
    : conversations

  const activeConversation = allConversations.find(c => c.id === activeConversationId) || null

  // --- Scroll to bottom on new message ---
  const msgCount = activeConversation?.messages?.length ?? 0
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [msgCount, isLoading])

  // --- Create new conversation ---
  const createNewConversation = useCallback(() => {
    const id = `conv-${Date.now()}`
    const sessionId = crypto.randomUUID()
    const newConv: Conversation = {
      id,
      sessionId,
      messages: [],
      status: 'pending',
      createdAt: new Date().toISOString(),
      title: 'New Conversation',
      lastActivity: new Date().toISOString(),
    }
    setConversations(prev => [newConv, ...prev])
    setActiveConversationId(id)
    setChatError(null)
  }, [])

  // --- Send message ---
  const handleSendMessage = useCallback(async () => {
    if (!inputValue.trim() || isLoading) return

    let convId = activeConversationId
    let sessionId = ''

    // Check if the active conversation is a real conversation (not sample)
    const existingConv = conversations.find(c => c.id === convId)

    if (!convId || !existingConv) {
      const id = `conv-${Date.now()}`
      sessionId = crypto.randomUUID()
      const newConv: Conversation = {
        id,
        sessionId,
        messages: [],
        status: 'pending',
        createdAt: new Date().toISOString(),
        title: inputValue.trim().slice(0, 50),
        lastActivity: new Date().toISOString(),
      }
      setConversations(prev => [newConv, ...prev])
      setActiveConversationId(id)
      convId = id
    } else {
      sessionId = existingConv.sessionId || crypto.randomUUID()
    }

    const userMsg: ChatMessage = {
      id: `msg-${Date.now()}`,
      role: 'user',
      content: inputValue.trim(),
      timestamp: new Date().toISOString(),
    }

    const messageText = inputValue.trim()
    setInputValue('')
    setChatError(null)

    const finalConvId = convId

    // Add user message
    setConversations(prev =>
      prev.map(c => {
        if (c.id === finalConvId) {
          const updatedMessages = [...c.messages, userMsg]
          return {
            ...c,
            messages: updatedMessages,
            title: c.messages.length === 0 ? messageText.slice(0, 50) : c.title,
            lastActivity: new Date().toISOString(),
          }
        }
        return c
      })
    )

    // Call agent
    setIsLoading(true)
    setActiveAgentId(MANAGER_AGENT_ID)

    try {
      const result = await callAIAgent(messageText, MANAGER_AGENT_ID, { session_id: sessionId })

      if (result.success) {
        let parsed = result?.response?.result
        if (typeof parsed === 'string') {
          parsed = parseLLMJson(parsed)
        }

        const responseType = parsed?.response_type || 'kb_answer'
        const answer = parsed?.answer || result?.response?.message || 'No response received.'
        const ticketId = parsed?.ticket_id || ''
        const priority = parsed?.priority || ''
        const source = parsed?.source || ''
        const resolved = parsed?.resolved ?? true

        const agentMsg: ChatMessage = {
          id: `msg-${Date.now()}-agent`,
          role: 'agent',
          content: answer,
          timestamp: new Date().toISOString(),
          responseType,
          ticketId,
          priority,
          source,
          resolved,
        }

        setConversations(prev =>
          prev.map(c => {
            if (c.id === finalConvId) {
              const newStatus: Conversation['status'] = responseType === 'ticket_created'
                ? 'escalated'
                : resolved
                  ? 'resolved'
                  : 'pending'
              return {
                ...c,
                messages: [...c.messages, agentMsg],
                status: newStatus,
                lastActivity: new Date().toISOString(),
              }
            }
            return c
          })
        )
      } else {
        const errorMsg = result?.error || result?.response?.message || 'Failed to get a response.'
        setChatError(errorMsg)
      }
    } catch (err) {
      setChatError(err instanceof Error ? err.message : 'An unexpected error occurred.')
    } finally {
      setIsLoading(false)
      setActiveAgentId(null)
    }
  }, [inputValue, isLoading, activeConversationId, conversations])

  // --- Handle Enter key ---
  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSendMessage()
    }
  }, [handleSendMessage])

  // --- Dashboard metrics ---
  const totalConversations = allConversations.length
  const resolvedCount = allConversations.filter(c => c.status === 'resolved').length
  const resolutionRate = totalConversations > 0 ? Math.round((resolvedCount / totalConversations) * 100) : 0
  const ticketCount = allConversations.filter(c => c.status === 'escalated').length
  const avgResponseTime = '1.2s'

  // --- Filter conversations for dashboard ---
  const filteredConversations = allConversations.filter(c => {
    if (dashFilter !== 'all' && c.status !== dashFilter) return false
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase()
      const matchTitle = c.title.toLowerCase().includes(q)
      const matchMsg = Array.isArray(c?.messages) && c.messages.some(m => (m?.content ?? '').toLowerCase().includes(q))
      return matchTitle || matchMsg
    }
    return true
  })

  // --- Extract tickets from conversations ---
  const tickets = allConversations
    .flatMap(c => Array.isArray(c?.messages) ? c.messages.filter(m => m?.responseType === 'ticket_created' && m?.ticketId) : [])
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())

  // ============================================================
  // RENDER: SIDEBAR
  // ============================================================
  function renderSidebar() {
    return (
      <div className="w-[260px] min-w-[260px] h-full bg-card border-r border-border flex flex-col">
        <div className="p-5 border-b border-border">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-primary flex items-center justify-center">
              <BiSupport className="w-5 h-5 text-primary-foreground" />
            </div>
            <div>
              <h1 className="text-sm font-semibold tracking-tight">Support Hub</h1>
              <p className="text-xs text-muted-foreground">AI-Powered</p>
            </div>
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-1">
          <button
            onClick={() => setActiveScreen('chat')}
            className={cn(
              'w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200',
              activeScreen === 'chat'
                ? 'bg-primary text-primary-foreground shadow-md'
                : 'text-muted-foreground hover:bg-accent hover:text-foreground'
            )}
          >
            <HiChatBubbleLeftRight className="w-5 h-5" />
            Chat
          </button>
          <button
            onClick={() => setActiveScreen('dashboard')}
            className={cn(
              'w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200',
              activeScreen === 'dashboard'
                ? 'bg-primary text-primary-foreground shadow-md'
                : 'text-muted-foreground hover:bg-accent hover:text-foreground'
            )}
          >
            <BiChart className="w-5 h-5" />
            Dashboard
          </button>
          <button
            onClick={() => setActiveScreen('kb')}
            className={cn(
              'w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200',
              activeScreen === 'kb'
                ? 'bg-primary text-primary-foreground shadow-md'
                : 'text-muted-foreground hover:bg-accent hover:text-foreground'
            )}
          >
            <HiBookOpen className="w-5 h-5" />
            Knowledge Base
          </button>
        </nav>

        <div className="p-4 border-t border-border">
          <div className="flex items-center justify-between">
            <label className="text-xs font-medium text-muted-foreground">Sample Data</label>
            <Switch checked={showSample} onCheckedChange={setShowSample} />
          </div>
        </div>

        <div className="p-4 border-t border-border">
          <p className="text-xs font-medium text-muted-foreground mb-3">Agent Status</p>
          <div className="space-y-2.5">
            <div className="flex items-center gap-2">
              <span className={cn('w-2 h-2 rounded-full', activeAgentId === MANAGER_AGENT_ID ? 'bg-emerald-400 animate-pulse' : 'bg-emerald-400')} />
              <span className="text-xs text-muted-foreground truncate flex-1">Support Orchestrator</span>
              {activeAgentId === MANAGER_AGENT_ID && <HiArrowPath className="w-3 h-3 text-muted-foreground animate-spin" />}
            </div>
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-400" />
              <span className="text-xs text-muted-foreground truncate">Knowledge Base Agent</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-400" />
              <span className="text-xs text-muted-foreground truncate">Ticket Creation Agent</span>
            </div>
          </div>
        </div>
      </div>
    )
  }

  // ============================================================
  // RENDER: CHAT SCREEN
  // ============================================================
  function renderChatScreen() {
    const currentMessages = activeConversation?.messages ?? []

    return (
      <div className="flex flex-1 h-full overflow-hidden">
        {showHistory && (
          <div className="w-[280px] min-w-[280px] border-r border-border bg-card/50 flex flex-col">
            <div className="p-4 border-b border-border flex items-center justify-between">
              <h2 className="text-sm font-semibold tracking-tight">Conversations</h2>
              <Button variant="ghost" size="sm" onClick={createNewConversation} className="h-8 w-8 p-0">
                <HiPlus className="w-4 h-4" />
              </Button>
            </div>
            <ScrollArea className="flex-1">
              <div className="p-2 space-y-1">
                {allConversations.length === 0 ? (
                  <div className="p-6 text-center">
                    <BiConversation className="w-8 h-8 text-muted-foreground/40 mx-auto mb-2" />
                    <p className="text-xs text-muted-foreground">No conversations yet</p>
                    <p className="text-xs text-muted-foreground mt-1">Start by typing a question below</p>
                  </div>
                ) : (
                  allConversations.map(conv => {
                    const lastMsg = Array.isArray(conv?.messages) && conv.messages.length > 0 ? conv.messages[conv.messages.length - 1] : null
                    return (
                      <button
                        key={conv.id}
                        onClick={() => { setActiveConversationId(conv.id); setChatError(null); }}
                        className={cn(
                          'w-full text-left p-3 rounded-xl transition-all duration-200',
                          activeConversationId === conv.id
                            ? 'bg-accent border border-border'
                            : 'hover:bg-accent/50'
                        )}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <p className="text-sm font-medium truncate max-w-[150px]">{conv.title}</p>
                          <StatusBadge status={conv.status} />
                        </div>
                        <p className="text-xs text-muted-foreground truncate">
                          {lastMsg ? (lastMsg.content ?? '').slice(0, 60) : 'Start a conversation...'}
                        </p>
                        <p className="text-xs text-muted-foreground/60 mt-1">{formatDateTime(conv.lastActivity)}</p>
                      </button>
                    )
                  })
                )}
              </div>
            </ScrollArea>
          </div>
        )}

        <div className="flex-1 flex flex-col h-full">
          <div className="h-14 border-b border-border flex items-center justify-between px-4 bg-card/30 backdrop-blur-[16px]">
            <div className="flex items-center gap-3">
              <Button variant="ghost" size="sm" onClick={() => setShowHistory(!showHistory)} className="h-8 w-8 p-0">
                <HiChevronRight className={cn('w-4 h-4 transition-transform', showHistory ? 'rotate-180' : '')} />
              </Button>
              <div>
                <p className="text-sm font-semibold tracking-tight">
                  {activeConversation ? activeConversation.title : 'AI Customer Support'}
                </p>
                <p className="text-xs text-muted-foreground">
                  {activeConversation
                    ? `${currentMessages.length} messages`
                    : 'Start a new conversation'}
                </p>
              </div>
            </div>
            {activeConversation && (
              <StatusBadge status={activeConversation.status} />
            )}
          </div>

          <ScrollArea className="flex-1">
            <div className="p-6 space-y-4 max-w-3xl mx-auto">
              {!activeConversation || (currentMessages.length === 0 && !isLoading) ? (
                <div className="flex flex-col items-center justify-center py-20">
                  <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mb-4">
                    <BiBot className="w-8 h-8 text-primary" />
                  </div>
                  <h3 className="text-lg font-semibold tracking-tight mb-1">How can we help?</h3>
                  <p className="text-sm text-muted-foreground text-center max-w-sm leading-relaxed">
                    Ask any question about our products or services. Our AI support agent will help resolve your issue or escalate it to a human agent.
                  </p>
                  <div className="flex gap-2 mt-6 flex-wrap justify-center">
                    {['How do I reset my password?', 'What are your business hours?', 'I need to upgrade my plan'].map((q) => (
                      <Button
                        key={q}
                        variant="outline"
                        size="sm"
                        className="text-xs"
                        onClick={() => setInputValue(q)}
                      >
                        {q}
                      </Button>
                    ))}
                  </div>
                </div>
              ) : (
                <>
                  {currentMessages.map(msg => (
                    <div
                      key={msg.id}
                      className={cn(
                        'flex gap-3',
                        msg.role === 'user' ? 'justify-end' : 'justify-start'
                      )}
                    >
                      {msg.role === 'agent' && (
                        <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0 mt-1">
                          <BiBot className="w-4 h-4 text-primary" />
                        </div>
                      )}
                      <div className={cn('max-w-[75%]')}>
                        {msg.role === 'user' ? (
                          <div className="bg-primary text-primary-foreground rounded-2xl rounded-tr-md px-4 py-3 shadow-md">
                            <p className="text-sm leading-relaxed">{msg.content}</p>
                          </div>
                        ) : msg.responseType === 'ticket_created' ? (
                          <TicketConfirmationCard message={msg} />
                        ) : (
                          <div className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] shadow-md rounded-2xl rounded-tl-md px-4 py-3">
                            <div className="text-foreground">{renderMarkdown(msg.content)}</div>
                            {msg.source ? (
                              <div className="mt-2 pt-2 border-t border-border/50 flex items-center gap-1.5">
                                <HiInformationCircle className="w-3 h-3 text-muted-foreground" />
                                <span className="text-xs text-muted-foreground">Source: {msg.source}</span>
                              </div>
                            ) : null}
                          </div>
                        )}
                        <p className={cn('text-xs text-muted-foreground mt-1', msg.role === 'user' ? 'text-right' : 'text-left')}>
                          {formatTime(msg.timestamp)}
                        </p>
                      </div>
                      {msg.role === 'user' && (
                        <div className="w-8 h-8 rounded-full bg-accent flex items-center justify-center flex-shrink-0 mt-1">
                          <span className="text-xs font-semibold text-foreground">U</span>
                        </div>
                      )}
                    </div>
                  ))}
                  {isLoading && (
                    <div className="flex gap-3 justify-start">
                      <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0 mt-1">
                        <BiBot className="w-4 h-4 text-primary" />
                      </div>
                      <div className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] shadow-md rounded-2xl rounded-tl-md px-4 py-3">
                        <PulsingDots />
                      </div>
                    </div>
                  )}
                </>
              )}
              {chatError && (
                <div className="flex items-center gap-2 p-3 rounded-xl bg-red-50 border border-red-200 max-w-md mx-auto">
                  <BiErrorCircle className="w-4 h-4 text-red-500 flex-shrink-0" />
                  <p className="text-sm text-red-700 flex-1">{chatError}</p>
                  <Button variant="ghost" size="sm" onClick={() => setChatError(null)} className="h-6 w-6 p-0">
                    <HiXMark className="w-3 h-3" />
                  </Button>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>
          </ScrollArea>

          <div className="border-t border-border p-4 bg-card/30 backdrop-blur-[16px]">
            <div className="max-w-3xl mx-auto flex items-end gap-3">
              <div className="flex-1">
                <Textarea
                  placeholder="Ask your question..."
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  onKeyDown={handleKeyDown}
                  className="min-h-[44px] max-h-[120px] resize-none rounded-xl border-border bg-background"
                  rows={1}
                />
              </div>
              <Button
                onClick={handleSendMessage}
                disabled={!inputValue.trim() || isLoading}
                className="h-11 w-11 rounded-xl p-0 flex-shrink-0"
              >
                <HiPaperAirplane className="w-5 h-5" />
              </Button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  // ============================================================
  // RENDER: DASHBOARD SCREEN
  // ============================================================
  function renderDashboardScreen() {
    return (
      <div className="flex-1 overflow-auto">
        <div className="p-6 space-y-6 max-w-7xl mx-auto">
          <div>
            <h2 className="text-xl font-semibold tracking-tight">Support Dashboard</h2>
            <p className="text-sm text-muted-foreground mt-1 leading-relaxed">Overview of customer support activity and metrics</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              icon={<BiConversation className="w-5 h-5 text-primary" />}
              label="Total Conversations"
              value={totalConversations}
              trend="+12% this week"
              trendUp={true}
            />
            <StatCard
              icon={<BiCheckCircle className="w-5 h-5 text-emerald-600" />}
              label="Resolution Rate"
              value={`${resolutionRate}%`}
              trend={resolutionRate >= 70 ? 'On target' : 'Needs attention'}
              trendUp={resolutionRate >= 70}
            />
            <StatCard
              icon={<HiClock className="w-5 h-5 text-blue-600" />}
              label="Avg Response Time"
              value={avgResponseTime}
              trend="-0.3s improvement"
              trendUp={true}
            />
            <StatCard
              icon={<HiTicket className="w-5 h-5 text-amber-600" />}
              label="Open Tickets"
              value={ticketCount}
              trend={ticketCount > 0 ? `${ticketCount} pending` : 'All clear'}
              trendUp={ticketCount === 0}
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2">
              <Card className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] shadow-md">
                <CardHeader className="pb-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <CardTitle className="text-base tracking-tight">Conversation Log</CardTitle>
                    <div className="flex items-center gap-2">
                      <div className="relative">
                        <HiMagnifyingGlass className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
                        <Input
                          placeholder="Search..."
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          className="h-8 w-[160px] pl-8 text-xs"
                        />
                      </div>
                      <Select value={dashFilter} onValueChange={(val: string) => setDashFilter(val as typeof dashFilter)}>
                        <SelectTrigger className="h-8 w-[120px] text-xs">
                          <HiFunnel className="w-3 h-3 mr-1" />
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All</SelectItem>
                          <SelectItem value="resolved">Resolved</SelectItem>
                          <SelectItem value="escalated">Escalated</SelectItem>
                          <SelectItem value="pending">Pending</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="p-0">
                  {filteredConversations.length === 0 ? (
                    <div className="p-8 text-center">
                      <BiConversation className="w-8 h-8 text-muted-foreground/40 mx-auto mb-2" />
                      <p className="text-sm text-muted-foreground">No conversations match the filter</p>
                      {!showSample && (
                        <p className="text-xs text-muted-foreground mt-1">Enable Sample Data to see example conversations</p>
                      )}
                    </div>
                  ) : (
                    <ScrollArea className="max-h-[500px]">
                      <div className="divide-y divide-border">
                        {filteredConversations.map(conv => {
                          const firstUserMsg = Array.isArray(conv?.messages) ? conv.messages.find(m => m?.role === 'user') : null
                          const isExpanded = expandedRow === conv.id
                          const resolutionType = conv.status === 'escalated' ? 'Escalated' : 'AI Resolved'

                          return (
                            <div key={conv.id}>
                              <button
                                onClick={() => setExpandedRow(isExpanded ? null : conv.id)}
                                className="w-full text-left px-5 py-3.5 hover:bg-accent/50 transition-colors"
                              >
                                <div className="flex items-center gap-4">
                                  <div className="flex-1 min-w-0">
                                    <p className="text-sm font-medium truncate">{conv.title}</p>
                                    <p className="text-xs text-muted-foreground truncate mt-0.5">
                                      {firstUserMsg?.content ? firstUserMsg.content.slice(0, 80) : 'No messages'}
                                    </p>
                                  </div>
                                  <div className="flex items-center gap-3 flex-shrink-0">
                                    <StatusBadge status={conv.status} />
                                    <Badge variant="outline" className="text-xs hidden sm:inline-flex">{resolutionType}</Badge>
                                    <span className="text-xs text-muted-foreground whitespace-nowrap hidden md:inline">{formatDateTime(conv.createdAt)}</span>
                                    {isExpanded ? <HiChevronUp className="w-4 h-4 text-muted-foreground" /> : <HiChevronDown className="w-4 h-4 text-muted-foreground" />}
                                  </div>
                                </div>
                              </button>
                              {isExpanded && (
                                <div className="px-5 pb-4 bg-accent/20">
                                  <div className="space-y-3 pt-2">
                                    {Array.isArray(conv?.messages) && conv.messages.map(msg => (
                                      <div key={msg.id} className="flex gap-2">
                                        <Badge variant={msg.role === 'user' ? 'default' : 'secondary'} className="text-xs h-5 flex-shrink-0 mt-0.5">
                                          {msg.role === 'user' ? 'Customer' : 'Agent'}
                                        </Badge>
                                        <div className="flex-1 min-w-0">
                                          <p className="text-sm leading-relaxed">{(msg?.content ?? '').slice(0, 300)}{(msg?.content ?? '').length > 300 ? '...' : ''}</p>
                                          {msg?.ticketId && (
                                            <div className="flex items-center gap-2 mt-1">
                                              <HiTicket className="w-3 h-3 text-muted-foreground" />
                                              <span className="text-xs text-muted-foreground">Ticket: {msg.ticketId}</span>
                                              {msg?.priority && <PriorityBadge priority={msg.priority} />}
                                            </div>
                                          )}
                                        </div>
                                        <span className="text-xs text-muted-foreground flex-shrink-0">{formatTime(msg.timestamp)}</span>
                                      </div>
                                    ))}
                                  </div>
                                  <div className="mt-3 pt-2 border-t border-border/50">
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      className="text-xs"
                                      onClick={() => {
                                        setActiveConversationId(conv.id)
                                        setActiveScreen('chat')
                                      }}
                                    >
                                      Open in Chat
                                    </Button>
                                  </div>
                                </div>
                              )}
                            </div>
                          )
                        })}
                      </div>
                    </ScrollArea>
                  )}
                </CardContent>
              </Card>
            </div>

            <div className="lg:col-span-1">
              <Card className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] shadow-md">
                <CardHeader className="pb-3">
                  <CardTitle className="text-base tracking-tight">Recent Tickets</CardTitle>
                  <CardDescription className="text-xs">Escalated issues with support tickets</CardDescription>
                </CardHeader>
                <CardContent>
                  {tickets.length === 0 ? (
                    <div className="py-8 text-center">
                      <HiTicket className="w-8 h-8 text-muted-foreground/40 mx-auto mb-2" />
                      <p className="text-sm text-muted-foreground">No tickets created yet</p>
                      <p className="text-xs text-muted-foreground mt-1">Escalated issues will appear here</p>
                    </div>
                  ) : (
                    <ScrollArea className="max-h-[400px]">
                      <div className="space-y-3">
                        {tickets.slice(0, 8).map((ticket, idx) => (
                          <div key={`ticket-${ticket?.ticketId ?? ''}-${idx}`} className="p-3 rounded-xl border border-border bg-background/50 space-y-2">
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-mono font-medium">{ticket?.ticketId ?? 'N/A'}</span>
                              <PriorityBadge priority={ticket?.priority || ''} />
                            </div>
                            <p className="text-sm leading-relaxed line-clamp-2">{(ticket?.content ?? '').slice(0, 100)}</p>
                            <div className="flex items-center justify-between">
                              {ticket?.source ? (
                                <span className="text-xs text-muted-foreground">{ticket.source}</span>
                              ) : <span />}
                              <span className="text-xs text-muted-foreground">{formatDateTime(ticket?.timestamp ?? '')}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </ScrollArea>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </div>
    )
  }

  // ============================================================
  // RENDER: KNOWLEDGE BASE SCREEN
  // ============================================================
  function renderKBScreen() {
    return (
      <div className="flex-1 overflow-auto">
        <div className="p-6 space-y-6 max-w-4xl mx-auto">
          <div>
            <h2 className="text-xl font-semibold tracking-tight">Knowledge Base Management</h2>
            <p className="text-sm text-muted-foreground mt-1 leading-relaxed">
              Upload and manage documents that power the AI support agent. Documents are processed and indexed for instant retrieval during customer conversations.
            </p>
          </div>

          <Card className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] shadow-md">
            <CardContent className="p-5">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-100 flex items-center justify-center flex-shrink-0">
                  <HiBookOpen className="w-5 h-5 text-blue-600" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold tracking-tight">How it works</h3>
                  <p className="text-sm text-muted-foreground mt-1 leading-relaxed">
                    Upload product documentation, FAQs, and support guides. The AI agent uses this knowledge base to answer customer questions accurately. Supported formats: PDF, DOCX, and TXT.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] shadow-md">
            <CardHeader>
              <CardTitle className="text-base tracking-tight flex items-center gap-2">
                <BiFile className="w-5 h-5" />
                Documents
              </CardTitle>
              <CardDescription className="text-xs">
                Upload documents to train the knowledge base agent
              </CardDescription>
            </CardHeader>
            <CardContent>
              <KnowledgeBaseUpload ragId={RAG_ID} />
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Card className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] shadow-md">
              <CardContent className="p-4 text-center">
                <div className="w-8 h-8 rounded-lg bg-emerald-100 flex items-center justify-center mx-auto mb-2">
                  <BiCheckCircle className="w-4 h-4 text-emerald-600" />
                </div>
                <p className="text-lg font-semibold tracking-tight">{resolvedCount}</p>
                <p className="text-xs text-muted-foreground">KB Resolved Queries</p>
              </CardContent>
            </Card>
            <Card className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] shadow-md">
              <CardContent className="p-4 text-center">
                <div className="w-8 h-8 rounded-lg bg-amber-100 flex items-center justify-center mx-auto mb-2">
                  <HiExclamationTriangle className="w-4 h-4 text-amber-600" />
                </div>
                <p className="text-lg font-semibold tracking-tight">{ticketCount}</p>
                <p className="text-xs text-muted-foreground">Escalated to Tickets</p>
              </CardContent>
            </Card>
            <Card className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] shadow-md">
              <CardContent className="p-4 text-center">
                <div className="w-8 h-8 rounded-lg bg-blue-100 flex items-center justify-center mx-auto mb-2">
                  <BiBot className="w-4 h-4 text-blue-600" />
                </div>
                <p className="text-lg font-semibold tracking-tight">{resolutionRate}%</p>
                <p className="text-xs text-muted-foreground">AI Resolution Rate</p>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    )
  }

  // ============================================================
  // MAIN RENDER
  // ============================================================
  return (
    <ErrorBoundary>
      <div className="min-h-screen h-screen flex bg-gradient-to-br from-[hsl(210,20%,97%)] via-[hsl(220,25%,95%)] to-[hsl(230,15%,97%)] text-foreground overflow-hidden">
        {renderSidebar()}
        {activeScreen === 'chat' && renderChatScreen()}
        {activeScreen === 'dashboard' && renderDashboardScreen()}
        {activeScreen === 'kb' && renderKBScreen()}
      </div>
    </ErrorBoundary>
  )
}
