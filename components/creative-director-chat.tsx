'use client'

import { FormEvent, KeyboardEvent, useState } from 'react'
import { ArrowUp, LoaderCircle, Sparkles, X } from 'lucide-react'
import type { Deck } from '@/components/dashboard-studio'

type Message = { role: 'user' | 'assistant'; content: string }
type CreativeDirectorChatProps = {
  mode: 'embedded' | 'drawer'
  deck: Deck
  onApply: (deck: Partial<Deck>) => void
  open?: boolean
  onToggle?: () => void
}

const starterPrompts = [
  'Create a luxury beauty & lifestyle media kit from scratch',
  'Make my bio sound more exclusive & raise my package rates',
  'Switch my vibe to moody dark luxury with sharp editorial framing',
]

export default function CreativeDirectorChat({ mode, deck, onApply, open = false, onToggle }: CreativeDirectorChatProps) {
  const [messages, setMessages] = useState<Message[]>([])
  const [draft, setDraft] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const submitPrompt = async (prompt: string) => {
    const cleanPrompt = prompt.trim()
    if (!cleanPrompt || busy) return
    setMessages((current) => [...current, { role: 'user', content: cleanPrompt }])
    setDraft('')
    setBusy(true)
    setError('')
    try {
      const response = await fetch('/api/ai-assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: cleanPrompt, deck }),
      })
      const result = await response.json().catch(() => null)
      if (!response.ok || !result?.deck || typeof result?.reply !== 'string') {
        throw new Error(typeof result?.error === 'string' ? result.error : 'I could not update your deck just now. Please try again.')
      }
      onApply(result.deck as Partial<Deck>)
      setMessages((current) => [...current, { role: 'assistant', content: result.reply }])
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : 'I could not update your deck just now. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    void submitPrompt(draft)
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing && event.keyCode !== 229) {
      event.preventDefault()
      void submitPrompt(draft)
    }
  }

  const chat = <section id={mode === 'drawer' ? 'creative-director-panel' : undefined} className={`creative-chat creative-chat-${mode}`} aria-label="AI Creative Director conversation">
    <div className="creative-chat-heading">
      <span className="creative-chat-mark"><Sparkles aria-hidden="true" /></span>
      <div><h3>Ask AI Creative Director</h3><p>Tell me the vibe. I’ll shape the whole deck.</p></div>
      {mode === 'drawer' && <button type="button" className="creative-chat-close" onClick={onToggle} aria-label="Close AI Creative Director"><X aria-hidden="true" /></button>}
    </div>
    <div className="creative-chat-transcript" role="log" aria-live="polite" aria-relevant="additions text" aria-label="Conversation">
      {messages.map((message, index) => <article className={`creative-chat-message ${message.role}`} key={`${message.role}-${index}`}>
        <span>{message.role === 'assistant' ? 'CREATIVE DIRECTOR' : 'YOU'}</span>
        <p>{message.content}</p>
      </article>)}
      {busy && <div className="creative-chat-thinking" role="status"><LoaderCircle className="spin" aria-hidden="true" /> Reworking your deck…</div>}
    </div>
    {messages.every((message) => message.role !== 'user') && <div className="creative-chat-starters" aria-label="Starter prompts">
      <span>TRY A STARTER</span>
      {starterPrompts.map((prompt) => <button key={prompt} type="button" onClick={() => void submitPrompt(prompt)} disabled={busy}>{prompt}</button>)}
    </div>}
    {error && <p className="creative-chat-error" role="alert">{error}</p>}
    <form className="creative-chat-composer" onSubmit={handleSubmit}>
      <label className="sr-only" htmlFor={`creative-prompt-${mode}`}>Describe how you want to create or customize your deck</label>
      <textarea id={`creative-prompt-${mode}`} value={draft} onChange={(event) => setDraft(event.target.value)} onKeyDown={handleKeyDown} maxLength={1600} rows={2} placeholder="Describe the creator you are, your audience, or the vibe you want…" disabled={busy} />
      <button type="submit" disabled={busy || !draft.trim()} aria-label="Send prompt"><ArrowUp aria-hidden="true" />{busy ? <span className="sr-only">Sending</span> : null}</button>
      <small>Enter to send · Shift + Enter for a new line</small>
    </form>
  </section>

  if (mode === 'embedded') return chat

  return <div className="creative-director-dock">
    {open && chat}
    <button type="button" className="creative-director-trigger" onClick={onToggle} aria-expanded={open} aria-controls="creative-director-panel">
      {open ? <X aria-hidden="true" /> : <Sparkles aria-hidden="true" />}
      <span>{open ? 'Close Creative Director' : 'Ask AI Creative Director'}</span>
    </button>
  </div>
}
