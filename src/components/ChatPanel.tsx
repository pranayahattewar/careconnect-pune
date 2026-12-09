import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowUpRight,
  Bot,
  MessageSquare,
  Mic,
  MicOff,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useSpeechInput } from '../hooks/useSpeechInput';
import { sendCareBotMessage } from '../services/ai';
import { db } from '../services/db';
import { BloodGroup, ChatAction, Specialization } from '../types';

const QUICK_REPLIES = [
  'Find a doctor',
  'I need blood',
  'Book transport',
  'How does this work?',
];

export function ChatPanel() {
  const {
    currentUser,
    language,
    chatMessages,
    addChatMessage,
    clearChat,
    isChatOpen,
    setIsChatOpen,
    hasUnreadChat,
    setHasUnreadChat,
    setPrefill,
    openSos,
  } = useApp();

  const navigate = useNavigate();
  const [input, setInput] = useState('');
  const [typing, setTyping] = useState(false);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const { supported: micSupported, listening, toggleListening } = useSpeechInput(
    language,
    (transcript) => setInput((prev) => (prev ? `${prev} ${transcript}` : transcript))
  );

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages, typing, isChatOpen]);

  const handleOpen = () => {
    setIsChatOpen(!isChatOpen);
    setHasUnreadChat(false);
  };

  const handleSend = async (textOverride?: string) => {
    const query = (textOverride ?? input).trim();
    if (!query || typing) return;

    setInput('');
    addChatMessage({
      id: `msg_${Date.now()}_u`,
      role: 'user',
      text: query,
      createdAt: new Date().toISOString(),
    });

    setTyping(true);
    try {
      const [doctors, assistance, support, appointments] = await Promise.all([
        db.getDoctors(),
        db.getAssistanceRequests(),
        db.getSupportRequests(),
        db.getAppointmentsForHospital(currentUser.hospitalId || 'h_sanjeevani'),
      ]);

      const counts = {
        openAssistance: assistance.filter((r) => r.status === 'open').length,
        openSupport: support.filter((r) => r.status === 'open').length,
        pendingAppointments: appointments.filter((a) => a.status === 'pending').length,
      };

      const res = await sendCareBotMessage({
        message: query,
        history: chatMessages.map((m) => ({ role: m.role, text: m.text })),
        userName: currentUser.name,
        role: currentUser.role,
        language,
        doctors,
        counts,
      });

      addChatMessage({
        id: `msg_${Date.now()}_b`,
        role: 'bot',
        text: res.reply,
        actions: res.actions,
        createdAt: new Date().toISOString(),
      });
    } finally {
      setTyping(false);
    }
  };

  const executeAction = (action: ChatAction) => {
    const p = action.params || {};
    if (action.type === 'navigate') {
      const path = (p.path as string) || '/care';
      if (p.tab === 'donors' || p.bloodGroup) {
        setPrefill({
          assistanceTab: (p.tab as 'new' | 'donors') || undefined,
          bloodGroup: p.bloodGroup as BloodGroup | undefined,
        });
      }
      navigate(path);
      setIsChatOpen(false);
      return;
    }

    if (action.type === 'search_doctors') {
      setPrefill({
        specialization: (p.specialization as Specialization) || '',
        area: (p.area as string) || '',
      });
      navigate('/care');
      setIsChatOpen(false);
      return;
    }

    if (action.type === 'book_doctor' && p.doctorId) {
      navigate(`/care/doctor/${String(p.doctorId)}`);
      setIsChatOpen(false);
      return;
    }

    if (action.type === 'prefill_blood') {
      setPrefill({
        assistanceTab: 'new',
        bloodGroup: (p.bloodGroup as BloodGroup) || 'B+',
        urgency: (p.urgency as 'normal' | 'urgent') || 'urgent',
      });
      navigate('/assistance');
      setIsChatOpen(false);
      return;
    }

    if (action.type === 'prefill_transport') {
      setPrefill({
        transportDetails: (p.details as string) || 'Hospital transportation assistance',
      });
      navigate('/community');
      setIsChatOpen(false);
      return;
    }

    if (action.type === 'sos') {
      openSos((p.kind as string) || 'Chest pain');
      setIsChatOpen(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleOpen}
        aria-label="Open CareBot Assistant"
        className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-teal-600 to-blue-600 text-white shadow-xl shadow-teal-600/25 hover:scale-105 transition-transform focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600"
      >
        {isChatOpen ? <X className="h-6 w-6" /> : <MessageSquare className="h-6 w-6" />}
        {hasUnreadChat && !isChatOpen && (
          <span className="absolute top-0 right-0 h-3.5 w-3.5 rounded-full border-2 border-white dark:border-slate-950 bg-red-500" />
        )}
      </button>

      {isChatOpen && (
        <div className="fixed bottom-20 right-4 sm:bottom-24 sm:right-6 z-40 flex h-[500px] max-h-[75vh] w-[calc(100vw-2rem)] sm:w-[390px] flex-col overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl shadow-2xl">
          {/* Header */}
          <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 bg-gradient-to-r from-teal-600 to-blue-600 px-4 py-3 text-white">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/20">
                <Bot className="h-4.5 w-4.5" />
              </div>
              <div>
                <p className="font-display text-sm font-bold leading-tight">CareBot</p>
                <p className="text-[11px] text-white/85 capitalize">
                  {currentUser.role} Helper · {currentUser.area}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={clearChat}
                aria-label="Clear chat history"
                title="Clear chat"
                className="rounded-lg p-1.5 hover:bg-white/15"
              >
                <Trash2 className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setIsChatOpen(false)}
                aria-label="Close CareBot"
                className="rounded-lg p-1.5 hover:bg-white/15"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 space-y-3 overflow-y-auto p-4">
            {chatMessages.length === 0 && (
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 p-3 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                Hi {currentUser.name.split(' ')[0]}! Ask me to find Pune specialists, draft a blood
                request, book hospital transport, or summarize your dashboard.
              </div>
            )}

            {chatMessages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                    msg.role === 'user'
                      ? 'bg-teal-600 text-white'
                      : 'border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/80 text-slate-800 dark:text-slate-100'
                  }`}
                >
                  {msg.text}
                </div>
                {msg.actions && msg.actions.length > 0 && (
                  <div className="mt-1.5 flex flex-wrap gap-1.5 max-w-[90%]">
                    {msg.actions.map((act, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => executeAction(act)}
                        className="inline-flex items-center gap-1 rounded-lg border border-teal-200 dark:border-teal-800 bg-teal-50 dark:bg-teal-950/60 px-2.5 py-1.5 text-[11px] font-semibold text-teal-800 dark:text-teal-300 hover:bg-teal-100 dark:hover:bg-teal-900/60 transition-colors"
                      >
                        {act.label}
                        <ArrowUpRight className="h-3 w-3" />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}

            {typing && (
              <div className="flex items-center gap-1.5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/80 px-3.5 py-2.5 w-fit">
                <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-slate-400 [animation-delay:-0.2s]" />
                <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-slate-400 [animation-delay:-0.1s]" />
                <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-slate-400" />
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          {/* Quick replies */}
          <div className="flex gap-1.5 overflow-x-auto border-t border-slate-100 dark:border-slate-800 px-3 py-2">
            {QUICK_REPLIES.map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => handleSend(chip)}
                className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 py-1 text-[11px] font-medium text-slate-700 dark:text-slate-300 hover:border-teal-500 hover:text-teal-700 dark:hover:text-teal-300 whitespace-nowrap shrink-0"
              >
                {chip}
              </button>
            ))}
          </div>

          {/* Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="flex items-center gap-2 border-t border-slate-200 dark:border-slate-800 p-3"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask CareBot anything..."
              aria-label="CareBot message input"
              className="h-10 flex-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-teal-600 focus:outline-none"
            />
            {micSupported && (
              <button
                type="button"
                onClick={toggleListening}
                aria-label="Voice input"
                className={`flex h-10 w-10 items-center justify-center rounded-xl border transition-colors ${
                  listening
                    ? 'border-red-500 bg-red-50 text-red-600 dark:bg-red-950/50'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
              </button>
            )}
            <button
              type="submit"
              disabled={!input.trim() || typing}
              aria-label="Send message"
              className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-600 text-white hover:bg-teal-700 disabled:opacity-40"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      )}
    </>
  );
}
