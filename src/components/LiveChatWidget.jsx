import React, { useState, useRef, useEffect } from 'react';
import { MessageSquare, X, Send, Bot, User } from 'lucide-react';

export default function LiveChatWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([
    {
      sender: 'bot',
      text: 'Welcome to SLYTH support. Built in silence, answered instantly. How can we help you today?',
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ]);
  const [inputVal, setInputVal] = useState('');
  const chatEndRef = useRef(null);

  useEffect(() => {
    if (chatEndRef.current) {
      chatEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen]);

  const botResponses = {
    help: 'You can choose from: \n1. "track" to find order status\n2. "return" for refund policies\n3. "size" for fitting recommendation\n4. "agent" to leave a ticket.',
    track: 'Please enter your order tracking number (e.g. SLYTH-48291) in the Tracking page from the navigation bar for live logistics info!',
    return: 'We support hassle-free returns within 7 days of delivery. Make sure tags are intact and products are unwashed. Go to Support -> Create Ticket to register a return.',
    size: 'Check out the AI Size Recommendation on any product page, or click the Size Guide in our footer details.',
    agent: 'All agents are currently offline training. Please use the Contact Form or Support Tickets under the Support tab, and we will email you within 4 hours!',
  };

  const handleSend = (textToSend) => {
    const val = textToSend || inputVal.trim();
    if (!val) return;

    const newMsg = {
      sender: 'user',
      text: val,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, newMsg]);
    if (!textToSend) setInputVal('');

    // Trigger mock bot typing response
    setTimeout(() => {
      let botText = "I didn't quite catch that. Type 'help' to see available commands, or select one of the quick options below.";
      const query = val.toLowerCase();

      if (query.includes('track') || query.includes('order')) {
        botText = botResponses.track;
      } else if (query.includes('return') || query.includes('refund') || query.includes('exchange')) {
        botText = botResponses.return;
      } else if (query.includes('size') || query.includes('fit')) {
        botText = botResponses.size;
      } else if (query.includes('agent') || query.includes('support') || query.includes('ticket')) {
        botText = botResponses.agent;
      } else if (query.includes('help')) {
        botText = botResponses.help;
      }

      setMessages((prev) => [
        ...prev,
        {
          sender: 'bot',
          text: botText,
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    }, 800);
  };

  return (
    <div className="fixed bottom-6 right-6 z-50 font-sans">
      {/* Chat button */}
      {!isOpen && (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className="flex h-14 w-14 items-center justify-center rounded-full bg-red-600 text-white shadow-[0_0_20px_rgba(239,68,68,0.4)] transition hover:bg-red-500 hover:scale-105"
        >
          <MessageSquare className="h-6 w-6" />
        </button>
      )}

      {/* Chat Window */}
      {isOpen && (
        <div className="flex h-[450px] w-[320px] sm:w-[360px] flex-col overflow-hidden rounded-3xl border border-white/8 bg-[#09090c]/95 backdrop-blur-xl shadow-[0_20px_80px_rgba(0,0,0,0.6)]">
          {/* Header */}
          <div className="flex items-center justify-between border-b border-white/8 bg-white/3 px-5 py-4">
            <div className="flex items-center gap-3">
              <div className="relative flex h-9 w-9 items-center justify-center rounded-full border border-red-500/20 bg-red-500/10 text-red-400">
                <Bot className="h-5 w-5" />
                <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 border-[#09090c] bg-green-500"></span>
              </div>
              <div>
                <h4 className="text-sm font-semibold text-white">SLYTH Bot</h4>
                <p className="text-[10px] tracking-widest text-zinc-500 uppercase">Support System</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="rounded-full p-1.5 text-zinc-400 hover:bg-white/5 hover:text-white"
            >
              <X className="h-4.5 w-4.5" />
            </button>
          </div>

          {/* Messages area */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {messages.map((msg, idx) => (
              <div key={idx} className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className="flex gap-2 max-w-[85%]">
                  {msg.sender === 'bot' && (
                    <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-zinc-800 bg-zinc-900 text-zinc-400">
                      <Bot className="h-3.5 w-3.5" />
                    </div>
                  )}
                  <div className="space-y-1">
                    <div
                      className={`rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                        msg.sender === 'user'
                          ? 'bg-red-600 text-white rounded-tr-none'
                          : 'bg-white/5 border border-white/5 text-zinc-300 rounded-tl-none'
                      }`}
                    >
                      {msg.text.split('\n').map((line, i) => (
                        <p key={i}>{line}</p>
                      ))}
                    </div>
                    <span className="block text-[9px] text-zinc-600 text-right px-1">{msg.time}</span>
                  </div>
                </div>
              </div>
            ))}
            <div ref={chatEndRef} />
          </div>

          {/* Quick choices */}
          <div className="flex flex-wrap gap-1.5 px-4 pb-2">
            {['Track Order', 'Return Policy', 'Sizing Advice', 'Speak to Agent'].map((opt) => (
              <button
                key={opt}
                type="button"
                onClick={() => {
                  let shortCmd = 'help';
                  if (opt.includes('Track')) shortCmd = 'track';
                  else if (opt.includes('Return')) shortCmd = 'return';
                  else if (opt.includes('Sizing')) shortCmd = 'size';
                  else if (opt.includes('Agent')) shortCmd = 'agent';
                  handleSend(shortCmd);
                }}
                className="rounded-full border border-white/10 bg-white/3 px-3 py-1 text-[11px] text-zinc-300 transition hover:border-red-500/30 hover:bg-white/5 hover:text-white"
              >
                {opt}
              </button>
            ))}
          </div>

          {/* Input field */}
          <div className="border-t border-white/8 bg-white/2 p-3">
            <div className="flex items-center gap-2 rounded-full border border-white/10 bg-black/40 px-4 py-1">
              <input
                value={inputVal}
                onChange={(e) => setInputVal(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                placeholder="Type 'help' for commands..."
                className="flex-1 bg-transparent py-2 text-sm text-white outline-none placeholder:text-zinc-600"
              />
              <button
                type="button"
                onClick={() => handleSend()}
                className="rounded-full p-1.5 text-red-500 transition hover:bg-white/5 hover:text-red-400"
              >
                <Send className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
