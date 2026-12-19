"use client"

import React, { useState, useEffect, useRef } from "react"
import { DashboardLayout } from "@/components/layout/DashboardLayout"
import { useAuthStore } from "@/store/auth"
import { Button } from "@/components/ui/Button"
import { Input } from "@/components/ui/Input"
import { Send, Bot, User as UserIcon, AlertCircle, Sparkles, Mic } from "lucide-react"
import { fetchApi } from "@/lib/api"

export default function ChatPage() {
  const { token, user } = useAuthStore()
  const [messages, setMessages] = useState<any[]>([])
  const [input, setInput] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [isConfigured, setIsConfigured] = useState(true)
  const [detectedLang, setDetectedLang] = useState<string | null>(null)
  const [langPreference, setLangPreference] = useState("auto")
  const [isListening, setIsListening] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const recognitionRef = useRef<any>(null)

  const quickPrompts = [
    "ಅಡಿಕೆ ಗಿಡದ ಎಲೆಗಳು ಹಳದಿಯಾಗುತ್ತಿವೆ ಏನು ಮಾಡಬೇಕು?",
    "ಭತ್ತದ ಬ್ಲಾಸ್ಟ್ ರೋಗವನ್ನು ಹೇಗೆ ನಿಯಂತ್ರಿಸಬೇಕು?",
    "ರೈತರಿಗೆ ಯಾವ ಸರ್ಕಾರಿ ಯೋಜನೆಗಳು ಲಭ್ಯವಿವೆ?",
    "What should I do if my arecanut leaves turn yellow?",
    "How can I control blast disease in paddy?"
  ]

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }

  useEffect(() => {
    async function fetchHistory() {
      if (!token) return
      try {
        const data = await fetchApi("/api/chat/history")
        setMessages(data.messages)
        setIsConfigured(data.is_model_configured)
        setTimeout(scrollToBottom, 100)
      } catch (err) {
        console.error(err)
      }
    }
    fetchHistory()
  }, [token])

  const toggleListening = () => {
    if (isListening) {
      if (recognitionRef.current) {
        recognitionRef.current.stop()
      }
      setIsListening(false)
      return
    }

    // @ts-ignore
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!SpeechRecognition) {
      alert("Speech recognition is not supported in this browser.")
      return
    }

    const recognition = new SpeechRecognition()
    recognitionRef.current = recognition
    
    recognition.lang = langPreference === "kn" ? "kn-IN" : "en-IN"
    recognition.continuous = false
    recognition.interimResults = true

    recognition.onstart = () => {
      setIsListening(true)
    }

    recognition.onresult = (event: any) => {
      const transcript = Array.from(event.results)
        .map((result: any) => result[0])
        .map((result: any) => result.transcript)
        .join("")
      setInput(transcript)
    }

    recognition.onerror = (event: any) => {
      console.error("Speech recognition error", event.error)
      setIsListening(false)
    }

    recognition.onend = () => {
      setIsListening(false)
    }

    recognition.start()
  }

  const handleSend = async (e?: React.FormEvent, presetMsg?: string) => {
    if (e) e.preventDefault()
    const msgToSend = presetMsg || input
    if (!msgToSend.trim()) return

    if (isListening && recognitionRef.current) {
      recognitionRef.current.stop()
      setIsListening(false)
    }

    const userMessage = { id: Date.now(), role: "User", content: msgToSend, created_at: new Date().toISOString() }
    setMessages(prev => [...prev, userMessage])
    if (!presetMsg) setInput("")
    setIsLoading(true)
    setDetectedLang(null)
    setTimeout(scrollToBottom, 100)

    let finalMsg = msgToSend
    if (langPreference === "kn") {
      finalMsg = "(Please answer in Kannada) " + msgToSend
    } else if (langPreference === "en") {
      finalMsg = "(Please answer in English) " + msgToSend
    }

    try {
      const data = await fetchApi("/api/chat/send", {
        method: "POST",
        body: JSON.stringify({ message: finalMsg })
      })
      
      setDetectedLang(data.language)
      const assistantMessage = { 
        id: Date.now() + 1, 
        role: "Assistant", 
        content: data.response,
        source: data.source
      }
      setMessages(prev => [...prev, assistantMessage])
    } catch (err) {
      console.error(err)
      setMessages(prev => [...prev, { 
        id: Date.now() + 1, 
        role: "Assistant", 
        content: "Sorry, I couldn't process that request right now. Please try again." 
      }])
    } finally {
      setIsLoading(false)
      setTimeout(scrollToBottom, 100)
    }
  }

  return (
    <DashboardLayout>
      <div className="flex flex-col h-[calc(100vh-8rem)] max-w-3xl mx-auto w-full">
        {/* Header - Compact */}
        <div className="mb-3 flex justify-between items-end">
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2 text-primary">
              🌿 ASTRA AI Assistant
            </h1>
            <p className="text-sm text-muted-foreground mt-1">
              Ask anything about farming, prices, diseases, schemes or best practices.
            </p>
          </div>
          <div className="flex gap-1 bg-muted p-1 rounded-lg border">
            <button 
              onClick={() => setLangPreference("auto")}
              className={`px-2 py-1 text-xs rounded-md transition-colors ${langPreference === 'auto' ? 'bg-background shadow-sm font-medium' : 'text-muted-foreground'}`}
            >
              Auto
            </button>
            <button 
              onClick={() => setLangPreference("kn")}
              className={`px-2 py-1 text-xs rounded-md transition-colors ${langPreference === 'kn' ? 'bg-background shadow-sm font-medium' : 'text-muted-foreground'}`}
            >
              ಕನ್ನಡ
            </button>
            <button 
              onClick={() => setLangPreference("en")}
              className={`px-2 py-1 text-xs rounded-md transition-colors ${langPreference === 'en' ? 'bg-background shadow-sm font-medium' : 'text-muted-foreground'}`}
            >
              English
            </button>
          </div>
        </div>

        {!isConfigured && (
          <div className="mb-4 p-3 bg-red-50 text-red-900 text-sm rounded-lg border border-red-200 flex items-start gap-3">
            <AlertCircle className="h-5 w-5 shrink-0" />
            <div>
              <span className="font-semibold">AI service is not configured correctly.</span>
              <p>Please contact the administrator to provide the GEMINI_API_KEY.</p>
            </div>
          </div>
        )}

        <div className="flex-1 bg-card border rounded-2xl shadow-sm flex flex-col overflow-hidden relative">
          
          {/* Chat Messages */}
          <div className="flex-1 p-4 overflow-y-auto space-y-4">
            {messages.length === 0 && (
              <div className="flex flex-col items-center justify-center h-full text-center space-y-4 max-w-md mx-auto">
                <div className="h-12 w-12 bg-primary/10 rounded-full flex items-center justify-center text-primary">
                  <Bot size={24} />
                </div>
                <div>
                  <h3 className="font-semibold text-base">How can I help with your farm today?</h3>
                  <p className="text-muted-foreground text-xs mt-1">Try asking in Kannada or English</p>
                </div>
                <div className="flex flex-wrap justify-center gap-2 mt-2">
                  {quickPrompts.map((p, i) => (
                    <button 
                      key={i} 
                      onClick={() => handleSend(undefined, p)}
                      className="text-[11px] bg-muted hover:bg-muted/80 border px-3 py-1.5 rounded-full transition-colors text-left"
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {messages.map((msg, index) => {
              const isUser = msg.role === "User"
              return (
                <div key={msg.id || index} className={`flex gap-3 ${isUser ? 'flex-row-reverse' : ''}`}>
                  <div className={`h-8 w-8 shrink-0 rounded-full flex items-center justify-center ${isUser ? 'bg-primary text-primary-foreground' : 'bg-secondary text-secondary-foreground'}`}>
                    {isUser ? <UserIcon size={16} /> : <Bot size={16} />}
                  </div>
                  <div className={`flex flex-col ${isUser ? 'items-end' : 'items-start'} max-w-[85%]`}>
                    <span className="text-[10px] text-muted-foreground mb-1 mx-1 flex items-center gap-1.5">
                      {isUser ? user?.full_name : "ASTRA AI"}
                      {!isUser && msg.source === "gemini" && (
                        <span className="flex items-center gap-1 text-primary/80 bg-primary/10 px-1 py-0.5 rounded text-[9px] font-medium">
                          <Sparkles size={8} /> Gemini
                        </span>
                      )}
                    </span>
                    <div className={`p-3 rounded-2xl whitespace-pre-wrap text-sm shadow-sm ${
                      isUser 
                        ? 'bg-primary text-primary-foreground rounded-tr-sm' 
                        : 'bg-muted rounded-tl-sm border'
                    }`}>
                      {msg.content}
                    </div>
                  </div>
                </div>
              )
            })}
            
            {isLoading && (
              <div className="flex gap-3">
                <div className="h-8 w-8 shrink-0 rounded-full flex items-center justify-center bg-secondary text-secondary-foreground">
                  <Bot size={16} />
                </div>
                <div className="bg-muted p-3 rounded-2xl rounded-tl-sm flex items-center gap-1.5 border shadow-sm text-sm text-muted-foreground">
                  <span className="flex items-center gap-1">
                    ASTRA AI is thinking
                    <span className="flex gap-0.5 ml-1">
                      <span className="h-1.5 w-1.5 bg-primary/50 rounded-full animate-bounce"></span>
                      <span className="h-1.5 w-1.5 bg-primary/50 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></span>
                      <span className="h-1.5 w-1.5 bg-primary/50 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></span>
                    </span>
                  </span>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {detectedLang && !isLoading && (
            <div className="absolute bottom-20 left-1/2 -translate-x-1/2 bg-background/80 backdrop-blur text-[10px] px-2 py-0.5 rounded-full border shadow-sm text-muted-foreground">
              Detected language: {detectedLang === 'kn' ? 'Kannada' : 'English'}
            </div>
          )}

          {/* Input Area */}
          <div className="p-3 bg-background border-t z-10">
            <form onSubmit={handleSend} className="flex gap-2 w-full relative">
              <Button 
                type="button" 
                variant="outline"
                size="icon" 
                className={`h-10 w-10 shrink-0 rounded-full transition-colors ${isListening ? 'bg-red-50 text-red-500 border-red-200 animate-pulse' : 'text-muted-foreground hover:text-primary'}`} 
                onClick={toggleListening}
                title={isListening ? "Stop listening" : "Start voice input"}
              >
                <Mic className="h-5 w-5" />
              </Button>
              <div className="flex-1 relative">
                <Input 
                  value={input}
                  onChange={e => setInput(e.target.value)}
                  placeholder={isListening ? "🎤 Listening..." : "Type your question here..."}
                  className="w-full pr-12 h-10 rounded-full border-primary/20 focus-visible:ring-primary/50 bg-muted/50"
                  disabled={isLoading}
                />
                <Button 
                  type="submit" 
                  size="icon" 
                  className="absolute right-1 top-1 h-8 w-8 rounded-full bg-primary text-primary-foreground hover:bg-primary/90" 
                  disabled={isLoading || !input.trim()}
                >
                  <Send className="h-4 w-4" />
                </Button>
              </div>
            </form>
          </div>

        </div>
      </div>
    </DashboardLayout>
  )
}
