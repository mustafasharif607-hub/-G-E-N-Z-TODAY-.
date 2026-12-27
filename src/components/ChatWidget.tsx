import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Bot, MessageCircle, Send, UserRound, X } from 'lucide-react';
import type { ChatMessage } from '../types';
import { api } from '../utils/api';

interface ChatWidgetProps {
  open: boolean;
  onToggle: (next: boolean) => void;
}

function getOrCreateChatSessionId(): string {
  const key = 'genz_live_chat_session';
  try {
    const existing = localStorage.getItem(key);
    if (existing && /^[A-Za-z0-9_-]{8,64}$/.test(existing)) return existing;
    const generated = `chat-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
    localStorage.setItem(key, generated);
    return generated;
  } catch {
    return `chat-${Date.now().toString(36)}`;
  }
}

export function ChatWidget({ open, onToggle }: ChatWidgetProps) {
  const [mode, setMode] = useState<'ai' | 'live'>('ai');
  const [aiMessages, setAiMessages] = useState<ChatMessage[]>([
    {
      id: 'ai-welcome',
      sender: 'ai',
      text: 'আসসালামু আলাইকুম! আমি ★G E N"Z TODAY★ এর AI কাস্টমার সার্ভিস প্রতিনিধি। পণ্য, দাম, ডেলিভারি চার্জ বা পেমেন্ট সম্পর্কে যা খুশি জানতে পারেন।',
      createdAt: new Date().toISOString(),
    },
  ]);
  const [liveMessages, setLiveMessages] = useState<ChatMessage[]>([]);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const sessionIdRef = useRef<string>(getOrCreateChatSessionId());
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open || mode !== 'live') return;
    let active = true;
    const loadLive = async () => {
      try {
        const session = await api.getLiveChat(sessionIdRef.current);
        if (active && session) {
          setLiveMessages(session.messages);
          if (!customerName && session.customerName) setCustomerName(session.customerName);
        }
      } catch {
        // Ignore initial empty thread
      }
    };
    void loadLive();
    const timer = window.setInterval(loadLive, 8000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [open, mode, customerName]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [aiMessages, liveMessages, mode, open]);

  const handleSend = async (e: FormEvent) => {
    e.preventDefault();
    const text = input.trim();
    if (!text) return;
    setError('');
    setInput('');

    if (mode === 'ai') {
      const userMsg: ChatMessage = {
        id: `u-${Date.now()}`,
        sender: 'customer',
        text,
        createdAt: new Date().toISOString(),
      };
      setAiMessages((prev) => [...prev, userMsg]);
      setSending(true);
      try {
        const reply = await api.askAiCustomerService(text);
        setAiMessages((prev) => [
          ...prev,
          {
            id: `a-${Date.now()}`,
            sender: 'ai',
            text: reply,
            createdAt: new Date().toISOString(),
          },
        ]);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'AI উত্তর দিতে পারেনি।');
      } finally {
        setSending(false);
      }
    } else {
      setSending(true);
      try {
        const session = await api.sendLiveChat({
          sessionId: sessionIdRef.current,
          customerName: customerName.trim() || 'সম্মানিত গ্রাহক',
          customerPhone: customerPhone.trim() || undefined,
          text,
        });
        setLiveMessages(session.messages);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'বার্তা পাঠানো যায়নি।');
      } finally {
        setSending(false);
      }
    }
  };

  const activeMessages = mode === 'ai' ? aiMessages : liveMessages;

  return (
    <>
      {/* Floating launcher */}
      {!open && (
        <button
          type="button"
          onClick={() => onToggle(true)}
          className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 px-4 py-3 rounded-full bg-gradient-to-r from-[#DC2626] via-[#E11D48] to-[#DB2777] text-white text-sm font-semibold shadow-lg hover:brightness-105 active:scale-95 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E11D48] focus-visible:ring-offset-2"
          aria-label="AI ও লাইভ চ্যাট খুলুন"
        >
          <MessageCircle className="w-5 h-5" />
          <span className="hidden sm:inline">লাইভ চ্যাট ও AI</span>
        </button>
      )}

      {/* Chat panel */}
      {open && (
        <section
          aria-label="কাস্টমার সাপোর্ট চ্যাট"
          className="fixed bottom-4 right-4 z-50 w-[calc(100vw-2rem)] max-w-[370px] h-[520px] max-h-[82vh] bg-white rounded-2xl border border-[#F3D5DC] shadow-2xl flex flex-col overflow-hidden"
        >
          <div className="bg-gradient-to-r from-[#BE123C] to-[#E11D48] text-white px-4 py-3.5 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold">★G E N&quot;Z TODAY★ সাপোর্ট</h2>
              <p className="text-[11px] text-white/85">AI সেবা ও মালিকের সাথে সরাসরি চ্যাট</p>
            </div>
            <button
              type="button"
              onClick={() => onToggle(false)}
              className="p-1.5 rounded-lg hover:bg-white/15"
              aria-label="চ্যাট বন্ধ করুন"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Mode tabs */}
          <div className="grid grid-cols-2 p-1.5 gap-1.5 bg-[#FFF1F2] border-b border-[#F3D5DC]">
            <button
              type="button"
              onClick={() => {
                setMode('ai');
                setError('');
              }}
              className={`inline-flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                mode === 'ai' ? 'bg-white text-[#BE123C] shadow-sm' : 'text-[#6B525C] hover:text-[#BE123C]'
              }`}
            >
              <Bot className="w-3.5 h-3.5" />
              <span>AI কাস্টমার সার্ভিস</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('live');
                setError('');
              }}
              className={`inline-flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                mode === 'live' ? 'bg-white text-[#BE123C] shadow-sm' : 'text-[#6B525C] hover:text-[#BE123C]'
              }`}
            >
              <UserRound className="w-3.5 h-3.5" />
              <span>মালিকের সাথে চ্যাট</span>
            </button>
          </div>

          {mode === 'live' && liveMessages.length === 0 && (
            <div className="px-3.5 pt-3 pb-2 bg-[#FFFBFB] border-b border-[#FCE7EC] grid grid-cols-2 gap-2">
              <input
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="আপনার নাম"
                aria-label="আপনার নাম"
                className="px-2.5 py-1.5 rounded-md border border-[#F3D5DC] text-xs bg-white focus:outline-none focus:border-[#E11D48]"
              />
              <input
                type="tel"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="মোবাইল (ঐচ্ছিক)"
                aria-label="মোবাইল নম্বর"
                className="px-2.5 py-1.5 rounded-md border border-[#F3D5DC] text-xs bg-white font-mono focus:outline-none focus:border-[#E11D48]"
              />
            </div>
          )}

          {/* Messages */}
          <div ref={scrollRef} className="flex-1 overflow-y-auto px-3.5 py-4 space-y-3 bg-[#FFFBFB]">
            {mode === 'live' && liveMessages.length === 0 && (
              <p className="text-xs text-[#6B525C] text-center py-6 leading-relaxed">
                সরাসরি অ্যাডমিন প্যানেলের সাথে যুক্ত হোন। আপনার প্রশ্ন লিখুন—মালিক এখান থেকেই উত্তর দেবেন।
              </p>
            )}
            {activeMessages.map((msg) => {
              const isCustomer = msg.sender === 'customer';
              return (
                <div
                  key={msg.id}
                  className={`flex ${isCustomer ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-wrap ${
                      isCustomer
                        ? 'bg-gradient-to-r from-[#DC2626] to-[#E11D48] text-white rounded-br-sm'
                        : 'bg-white border border-[#F3D5DC] text-[#1F1218] rounded-bl-sm'
                    }`}
                  >
                    {!isCustomer && (
                      <p className="text-[10px] font-semibold text-[#BE123C] mb-0.5">
                        {msg.sender === 'ai' ? 'AI সহায়ক' : 'দোকান অ্যাডমিন'}
                      </p>
                    )}
                    <p>{msg.text}</p>
                  </div>
                </div>
              );
            })}
            {sending && (
              <p className="text-[11px] text-[#8B6A76] italic">উত্তর তৈরি হচ্ছে...</p>
            )}
          </div>

          {error && (
            <div className="px-3.5 py-2 bg-[#FEF2F2] border-t border-[#FECACA] text-[11px] text-[#DC2626]">
              {error}
            </div>
          )}

          <form onSubmit={handleSend} className="p-3 bg-white border-t border-[#F3D5DC] flex gap-2">
            <label htmlFor="chat-input" className="sr-only">
              বার্তা লিখুন
            </label>
            <input
              id="chat-input"
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={mode === 'ai' ? 'পণ্য বা ডেলিভারি নিয়ে প্রশ্ন করুন...' : 'মালিককে বার্তা লিখুন...'}
              className="flex-1 px-3 py-2 rounded-lg border border-[#F3D5DC] text-xs focus:outline-none focus:ring-2 focus:ring-[#E11D48]/30 focus:border-[#E11D48]"
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-[#BE123C] text-white hover:bg-[#9F1239] disabled:opacity-45 shrink-0"
              aria-label="বার্তা পাঠান"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </section>
      )}
    </>
  );
}
