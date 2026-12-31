
import { useEffect, useRef, useState } from 'react'
import ReactMarkdown from 'react-markdown'

import {
  BrainCircuit,
  Plus,
  MessageSquare,
  Trash2,
  Menu,
  X,
  Send,
  Bot,
  User,
  LoaderCircle,
  Sparkles,
  WandSparkles,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  Target
} from 'lucide-react'

import './App.css'

const API_URL = 'http://127.0.0.1:8000'
const STORAGE_KEY = 'aaroh_chat_history'
const ACTIVE_CHAT_KEY = 'aaroh_active_chat'

const createId = () => {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID()
  }

  return `${Date.now()}-${Math.random().toString(36).slice(2)}`
}

const createChat = () => ({
  id: createId(),
  title: 'New chat',
  messages: [],
  updatedAt: Date.now()
})

const loadChats = () => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)

    if (saved) {
      const parsed = JSON.parse(saved)

      if (Array.isArray(parsed)) {
        return parsed.filter(
          chat =>
            chat &&
            typeof chat.id === 'string' &&
            Array.isArray(chat.messages)
        )
      }
    }
  } catch (error) {
    console.error('Unable to load chat history:', error)
  }

  return [createChat()]
}

const loadActiveChatId = () => {
  try {
    return localStorage.getItem(ACTIVE_CHAT_KEY)
  } catch {
    return null
  }
}

function App() {
  const [chats, setChats] = useState(loadChats)
  const [activeChatId, setActiveChatId] = useState(loadActiveChatId)
  const [input, setInput] = useState('')
  const [status, setStatus] = useState('Checking...')
  const [isSending, setIsSending] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [expandedPrompts, setExpandedPrompts] = useState({})

  const messagesEndRef = useRef(null)
  const textareaRef = useRef(null)

  const activeChat =
    chats.find(chat => chat.id === activeChatId) || chats[0]

  const messages = activeChat?.messages || []

  // Save conversations automatically.
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(chats))
    } catch (error) {
      console.error('Unable to save chat history:', error)
    }
  }, [chats])

  // Restore the active conversation.
  useEffect(() => {
    if (!chats.length) {
      const newChat = createChat()
      setChats([newChat])
      setActiveChatId(newChat.id)
      return
    }

    const activeExists = chats.some(
      chat => chat.id === activeChatId
    )

    if (!activeExists) {
      const savedId = loadActiveChatId()
      const savedChat = chats.find(chat => chat.id === savedId)

      setActiveChatId(
        savedChat?.id || chats[0].id
      )
    }
  }, [chats, activeChatId])

  // Remember the selected conversation.
  useEffect(() => {
    if (!activeChatId) return

    try {
      localStorage.setItem(ACTIVE_CHAT_KEY, activeChatId)
    } catch (error) {
      console.error('Unable to save active chat:', error)
    }
  }, [activeChatId])

  // Check backend connection.
  useEffect(() => {
    const checkBackend = () => {
      fetch(`${API_URL}/api/status`)
        .then(response => {
          if (!response.ok) {
            throw new Error('Backend unavailable')
          }

          return response.json()
        })
        .then(data => {
          setStatus(
            data.status === 'Connected'
              ? 'Connected'
              : 'Offline'
          )
        })
        .catch(() => setStatus('Disconnected'))
    }

    checkBackend()

    const interval = setInterval(checkBackend, 15000)

    return () => clearInterval(interval)
  }, [])

  // Scroll to the latest message.
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: 'smooth'
    })
  }, [messages, isSending])

  // Update messages in a specific conversation.
  const updateChat = (chatId, callback) => {
    setChats(previous =>
      previous.map(chat => {
        if (chat.id !== chatId) return chat

        const updatedMessages = callback(chat.messages)

        const firstUserMessage = updatedMessages.find(
          message => message.role === 'user'
        )

        return {
          ...chat,
          messages: updatedMessages,
          title: firstUserMessage
            ? firstUserMessage.content.slice(0, 42) +
              (firstUserMessage.content.length > 42 ? '...' : '')
            : chat.title,
          updatedAt: Date.now()
        }
      })
    )
  }

  // Create a new conversation.
  const startNewChat = () => {
    if (isSending) return

    const newChat = createChat()

    setChats(previous => [newChat, ...previous])
    setActiveChatId(newChat.id)
    setInput('')
    setExpandedPrompts({})
    setMenuOpen(false)

    setTimeout(() => textareaRef.current?.focus(), 100)
  }

  // Switch between saved conversations.
  const openChat = chatId => {
    setActiveChatId(chatId)
    setExpandedPrompts({})
    setMenuOpen(false)
    setInput('')
  }

  // Delete one conversation.
  const deleteChat = (event, chatId) => {
    event.stopPropagation()

    if (isSending && chatId === activeChatId) return

    const remainingChats = chats.filter(
      chat => chat.id !== chatId
    )

    if (remainingChats.length === 0) {
      const newChat = createChat()
      setChats([newChat])
      setActiveChatId(newChat.id)
      return
    }

    setChats(remainingChats)

    if (chatId === activeChatId) {
      setActiveChatId(remainingChats[0].id)
    }
  }

  // Automatic Prompt Architect + Evaluator + Optimizer + Gemini.
  const sendMessage = async () => {
    const message = input.trim()

    if (!message || isSending || !activeChat) return

    const chatId = activeChat.id

    updateChat(chatId, previous => [
      ...previous,
      {
        role: 'user',
        content: message
      }
    ])

    setInput('')
    setIsSending(true)
    setExpandedPrompts({})

    try {
      // STAGE 1: Enhance, evaluate and optimize the prompt.
      const promptResponse = await fetch(
        `${API_URL}/api/prompt/enhance`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            prompt: message
          })
        }
      )

      const promptData = await promptResponse.json()

      if (!promptResponse.ok) {
        throw new Error(
          typeof promptData.detail === 'string'
            ? promptData.detail
            : 'Prompt enhancement failed.'
        )
      }

      if (!promptData.enhanced_prompt) {
        throw new Error('The Prompt Architect returned an empty prompt.')
      }

      // STAGE 2: Execute the enhanced prompt using Gemini.
      const chatResponse = await fetch(
        `${API_URL}/api/chat`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            message: promptData.enhanced_prompt
          })
        }
      )

      const chatData = await chatResponse.json()

      if (!chatResponse.ok) {
        throw new Error(
          typeof chatData.detail === 'string'
            ? chatData.detail
            : 'Unable to get an AI response.'
        )
      }

      // STAGE 3: Display the answer and prompt results.
      updateChat(chatId, previous => [
        ...previous,
        {
          role: 'assistant',
          content: chatData.reply,
          model: chatData.model,
          promptDetails: {
            enhancedPrompt: promptData.enhanced_prompt,
            score: promptData.evaluation?.overall_score ?? 0,
            classification:
              promptData.evaluation?.classification ?? 'Not evaluated',
            attempts: promptData.optimization_attempts ?? 0,
            targetReached:
              promptData.quality_target_reached ?? false,
            detectedIntent: promptData.detected_intent ?? '',
            improvements: promptData.enhancement_summary ?? []
          }
        }
      ])

    } catch (error) {
      updateChat(chatId, previous => [
        ...previous,
        {
          role: 'error',
          content:
            error.message || 'Something went wrong. Please try again.'
        }
      ])
    } finally {
      setIsSending(false)
    }
  }

  // Enter sends; Shift + Enter creates a new line.
  const handleKeyDown = event => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault()
      sendMessage()
    }
  }

  // Expand or collapse enhanced prompt.
  const togglePrompt = messageKey => {
    setExpandedPrompts(previous => ({
      ...previous,
      [messageKey]: !previous[messageKey]
    }))
  }

  // Most recently updated chats appear first.
  const sortedChats = [...chats].sort(
    (a, b) => b.updatedAt - a.updatedAt
  )

  return (
    <div className="app-shell">

      {/* MOBILE SIDEBAR BACKDROP */}
      {menuOpen && (
        <button
          className="sidebar-backdrop"
          aria-label="Close sidebar"
          onClick={() => setMenuOpen(false)}
        />
      )}

      {/* SIDEBAR */}
      <aside className={`sidebar ${menuOpen ? 'sidebar-open' : ''}`}>

        <div className="sidebar-header">
          <div className="brand">
            <BrainCircuit size={29} />
            <span>AAROH</span>
          </div>

          <button
            className="sidebar-close"
            onClick={() => setMenuOpen(false)}
            aria-label="Close sidebar"
          >
            <X size={19} />
          </button>
        </div>

        <button
          className="new-chat-button"
          onClick={startNewChat}
          disabled={isSending}
        >
          <Plus size={18} />
          <span>New Chat</span>
        </button>

        <div className="history-section">
          <div className="history-heading">
            <span>YOUR HISTORY</span>
            <span className="history-count">{chats.length}</span>
          </div>

          <div className="history-list">

            {sortedChats.map(chat => (
              <div
                key={chat.id}
                className={`history-item ${
                  activeChatId === chat.id ? 'history-active' : ''
                }`}
              >
                <button
                  className="history-chat-button"
                  onClick={() => openChat(chat.id)}
                  title={chat.title}
                >
                  <MessageSquare size={16} />
                  <span>{chat.title}</span>
                </button>

                <button
                  className="history-delete-button"
                  onClick={event => deleteChat(event, chat.id)}
                  disabled={isSending && chat.id === activeChatId}
                  title="Delete conversation"
                  aria-label="Delete conversation"
                >
                  <Trash2 size={15} />
                </button>
              </div>
            ))}

            {chats.length === 0 && (
              <p className="history-empty">
                Your conversations will appear here.
              </p>
            )}

          </div>
        </div>

        <div className="sidebar-footer">
          <div className="profile">
            <div className="avatar">A</div>

            <div className="profile-details">
              <strong>AAROH User</strong>
              <small>Personal Workspace</small>
            </div>

            <span className="profile-status" />
          </div>
        </div>

      </aside>

      {/* MAIN CHAT AREA */}
      <main className="main-area">

        <header className="topbar">

          <div className="topbar-left">
            <button
              className="mobile-menu"
              onClick={() => setMenuOpen(true)}
              aria-label="Open sidebar"
            >
              <Menu size={21} />
            </button>

            <div className="topbar-title">
              <span>AAROH</span>
              <span className="topbar-divider">/</span>
              <span className="topbar-current">
                {activeChat?.title || 'New Chat'}
              </span>
            </div>
          </div>

          <div className="system-status">
            <span
              className={
                status === 'Connected'
                  ? 'online-dot'
                  : 'offline-dot'
              }
            />
            {status === 'Connected' ? 'AI Connected' : status}
          </div>

        </header>

        <section className="chat-page">

          {/* EMPTY CHAT / WELCOME SCREEN */}
          {messages.length === 0 ? (

            <div className="empty-chat">

              <div className="empty-chat-icon">
                <BrainCircuit size={34} />
              </div>

              <h1>What can I help with?</h1>

              <p>
                I'm AAROH, your AI learning and reasoning assistant.
                Ask me anything, and I'll improve your prompt before
                generating a response.
              </p>

              <div className="suggestion-grid">

                <button
                  className="suggestion-card"
                  onClick={() =>
                    setInput('Teach me Python from beginner to advanced with practical projects.')
                  }
                >
                  <span className="suggestion-icon">
                    <GraduationCapFallback />
                  </span>
                  <span>
                    <strong>Learn something</strong>
                    <small>Explore a topic step by step</small>
                  </span>
                </button>

                <button
                  className="suggestion-card"
                  onClick={() =>
                    setInput('Help me plan and build a full-stack web application.')
                  }
                >
                  <span className="suggestion-icon">
                    <MessageSquare size={19} />
                  </span>
                  <span>
                    <strong>Build a project</strong>
                    <small>Plan, develop and solve problems</small>
                  </span>
                </button>

                <button
                  className="suggestion-card"
                  onClick={() =>
                    setInput('Explain artificial intelligence with real-world examples.')
                  }
                >
                  <span className="suggestion-icon">
                    <Sparkles size={19} />
                  </span>
                  <span>
                    <strong>Understand a concept</strong>
                    <small>Get clear explanations and examples</small>
                  </span>
                </button>

                <button
                  className="suggestion-card"
                  onClick={() =>
                    setInput('Review my code, identify errors and suggest improvements.')
                  }
                >
                  <span className="suggestion-icon">
                    <WandSparkles size={19} />
                  </span>
                  <span>
                    <strong>Improve my work</strong>
                    <small>Review, debug and optimize</small>
                  </span>
                </button>

              </div>
            </div>

          ) : (

            /* CONVERSATION */
            <div className="chat-messages">

              {messages.map((message, index) => {
                const messageKey = `${activeChatId}-${index}`

                return (
                  <div
                    className={`chat-message ${message.role}`}
                    key={messageKey}
                  >

                    <div className="message-avatar">
                      {message.role === 'user'
                        ? <User size={18} />
                        : <Bot size={19} />}
                    </div>

                    <div className="message-content">

                      <div className="message-author">
                        {message.role === 'user'
                          ? 'You'
                          : message.role === 'error'
                            ? 'AAROH Error'
                            : 'AAROH'}
                      </div>

                      <div className="message-text">
                        {message.role === 'user' ? (
                          message.content
                        ) : (
                          <ReactMarkdown>
                            {message.content}
                          </ReactMarkdown>
                        )}
                      </div>

                      {/* PROMPT ENGINEERING RESULTS */}
                      {message.promptDetails && (

                        <div className="prompt-results">

                          <div className="prompt-results-heading">
                            <WandSparkles size={17} />
                            <strong>Prompt Engineering Results</strong>
                          </div>

                          <div className="prompt-score">

                            <div>
                              <span>Prompt Quality Score</span>
                              <strong>
                                {message.promptDetails.score}/100
                              </strong>
                            </div>

                            <div>
                              <span className="quality-classification">
                                {message.promptDetails.classification}
                              </span>

                              <span>
                                {message.promptDetails.attempts} optimization
                                attempt(s)
                              </span>
                            </div>

                          </div>

                          <div className="prompt-progress">
                            <div
                              className="prompt-progress-fill"
                              style={{
                                width: `${Math.min(
                                  100,
                                  Math.max(0, message.promptDetails.score)
                                )}%`
                              }}
                            />
                          </div>

                          <div className="prompt-target">
                            {message.promptDetails.targetReached ? (
                              <>
                                <CheckCircle2 size={16} />
                                Quality target achieved
                              </>
                            ) : (
                              <>
                                <Target size={16} />
                                Best available prompt returned
                              </>
                            )}
                          </div>

                          <button
                            className="enhanced-prompt-toggle"
                            onClick={() => togglePrompt(messageKey)}
                          >
                            <span>
                              <Sparkles size={16} />
                              View Enhanced Prompt
                            </span>

                            {expandedPrompts[messageKey]
                              ? <ChevronUp size={17} />
                              : <ChevronDown size={17} />}
                          </button>

                          {expandedPrompts[messageKey] && (

                            <div className="enhanced-prompt-content">

                              <div className="enhanced-prompt-intent">
                                <strong>Detected Intent</strong>
                                <p>
                                  {message.promptDetails.detectedIntent}
                                </p>
                              </div>

                              <div className="enhanced-prompt-text">
                                <ReactMarkdown>
                                  {message.promptDetails.enhancedPrompt}
                                </ReactMarkdown>
                              </div>

                              <div className="enhancement-summary">
                                <strong>Improvements Made</strong>

                                <ul>
                                  {message.promptDetails.improvements.map(
                                    (improvement, improvementIndex) => (
                                      <li key={improvementIndex}>
                                        {improvement}
                                      </li>
                                    )
                                  )}
                                </ul>
                              </div>

                              <button
                                className="copy-prompt-button"
                                onClick={() => {
                                  navigator.clipboard.writeText(
                                    message.promptDetails.enhancedPrompt
                                  )
                                }}
                              >
                                Copy Enhanced Prompt
                              </button>

                            </div>
                          )}

                        </div>
                      )}

                      {message.model && (
                        <div className="model-label">
                          {message.model}
                        </div>
                      )}

                    </div>
                  </div>
                )
              })}

              {/* LOADING INDICATOR */}
              {isSending && (

                <div className="chat-message assistant">

                  <div className="message-avatar">
                    <Bot size={19} />
                  </div>

                  <div className="message-content">
                    <div className="message-author">AAROH</div>

                    <div className="typing-indicator">
                      <LoaderCircle size={17} />
                      Enhancing prompt and generating response...
                    </div>
                  </div>

                </div>
              )}

              <div ref={messagesEndRef} />

            </div>
          )}

          {/* CHAT COMPOSER */}
          <div className="chat-input-area">

            <div className="chat-input-box">

              <textarea
                ref={textareaRef}
                value={input}
                onChange={event => setInput(event.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Message AAROH..."
                rows={1}
                disabled={isSending}
              />

              <button
                className="send-button"
                onClick={sendMessage}
                disabled={!input.trim() || isSending}
                title="Send message"
                aria-label="Send message"
              >
                {isSending
                  ? <LoaderCircle size={19} className="spin-icon" />
                  : <Send size={19} />}
              </button>

            </div>

            <div className="chat-disclaimer">
              AAROH automatically enhances your prompts before execution.
              Press Enter to send · Shift + Enter for a new line.
            </div>

          </div>

        </section>
      </main>
    </div>
  )
}

// Small icon component for the learning suggestion.
function GraduationCapFallback() {
  return <Sparkles size={19} />
}

export default App
