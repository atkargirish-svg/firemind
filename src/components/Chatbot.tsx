
'use client';

import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { MessageSquare, X, Send, Bot, Loader2, Maximize2, Minimize2, Radio, Zap } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Input } from '@/components/ui/input';
import { chatWithAssistant } from '@/ai/flows/chatbot-flow';

export default function Chatbot() {
  const [isOpen, setIsOpen] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [messages, setMessages] = useState<{ role: 'user' | 'bot'; text: string }[]>([
    { role: 'bot', text: 'FIREMIND Tactical AI online. Satellite link established. LPU inference active. How can I assist?' }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const scrollAreaRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollAreaRef.current) {
      const scrollContainer = scrollAreaRef.current.querySelector('[data-radix-scroll-area-viewport]');
      if (scrollContainer) {
        scrollContainer.scrollTo({
          top: scrollContainer.scrollHeight,
          behavior: 'smooth'
        });
      }
    }
  }, [messages, isLoading, isOpen]);

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage = input.trim();
    // Prepare history for AI, skipping the initial greeting for cleaner context
    const history = messages.slice(1).map(m => ({
      role: m.role === 'bot' ? 'assistant' as const : 'user' as const,
      content: m.text
    }));

    setInput('');
    setMessages(prev => [...prev, { role: 'user', text: userMessage }]);
    setIsLoading(true);

    try {
      const result = await chatWithAssistant({ 
        message: userMessage,
        history: history 
      });
      setMessages(prev => [...prev, { role: 'bot', text: result.response }]);
    } catch (error) {
      setMessages(prev => [...prev, { role: 'bot', text: "Tactical Error: Link synchronization failed. Please re-attempt transmission." }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed bottom-6 right-6 z-[100] flex flex-col items-end gap-4 font-body">
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className={`w-[350px] md:w-[450px] shadow-[0_0_50px_rgba(0,0,0,0.5)] ${isMinimized ? 'h-16' : 'h-[550px]'}`}
          >
            <Card className="h-full bg-black/95 backdrop-blur-2xl border-white/10 overflow-hidden flex flex-col rounded-[32px] border">
              <CardHeader className="p-4 border-b border-white/5 flex flex-row items-center justify-between shrink-0 bg-white/5">
                <div className="flex items-center gap-3">
                  <div className="bg-red-600 p-2 rounded-xl shadow-[0_0_15px_rgba(220,38,38,0.4)] relative">
                    <Bot className="w-5 h-5 text-white" />
                    <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-green-500 rounded-full border-2 border-black animate-pulse" />
                  </div>
                  <div>
                    <CardTitle className="text-[11px] font-black uppercase tracking-widest text-white flex items-center gap-2">
                      Command AI
                      <span className="text-[8px] bg-red-600/20 text-red-500 px-1.5 py-0.5 rounded border border-red-500/20">LPU ACTIVE</span>
                    </CardTitle>
                    <p className="text-[8px] font-bold text-white/40 uppercase tracking-tight flex items-center gap-1.5">
                      <Radio className="w-2.5 h-2.5 text-blue-400 animate-pulse" /> SATELLITE LINK STABLE
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    className="w-8 h-8 text-white/40 hover:text-white hover:bg-white/5 rounded-full"
                    onClick={() => setIsMinimized(!isMinimized)}
                  >
                    {isMinimized ? <Maximize2 className="w-4 h-4" /> : <Minimize2 className="w-4 h-4" />}
                  </Button>
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    className="w-8 h-8 text-white/40 hover:text-white hover:bg-white/5 rounded-full"
                    onClick={() => setIsOpen(false)}
                  >
                    <X className="w-4 h-4" />
                  </Button>
                </div>
              </CardHeader>

              {!isMinimized && (
                <>
                  <CardContent className="flex-1 overflow-hidden p-0 relative">
                    <ScrollArea ref={scrollAreaRef} className="h-full p-6">
                      <div className="space-y-6">
                        {messages.map((msg, i) => (
                          <motion.div 
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            key={i} 
                            className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                          >
                            <div className={`max-w-[85%] p-4 rounded-2xl text-[11px] leading-relaxed font-medium shadow-sm ${
                              msg.role === 'user' 
                                ? 'bg-red-600 text-white rounded-tr-none' 
                                : 'bg-white/5 border border-white/10 text-white/90 rounded-tl-none'
                            }`}>
                              {msg.text}
                            </div>
                          </motion.div>
                        ))}
                        {isLoading && (
                          <div className="flex justify-start">
                            <div className="bg-white/5 border border-white/10 p-4 rounded-2xl rounded-tl-none flex items-center gap-3">
                              <Loader2 className="w-3.5 h-3.5 text-white/40 animate-spin" />
                              <span className="text-[10px] font-black uppercase tracking-widest text-white/30">Inference in progress...</span>
                            </div>
                          </div>
                        )}
                      </div>
                    </ScrollArea>
                  </CardContent>
                  <CardFooter className="p-4 border-t border-white/5 bg-white/5 shrink-0">
                    <div className="flex w-full gap-2 relative">
                      <Input
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                        placeholder="Ask anything about the mission..."
                        className="bg-white/5 border-white/10 text-[11px] h-12 rounded-2xl focus-visible:ring-red-600 placeholder:text-white/20"
                      />
                      <Button 
                        size="icon" 
                        onClick={handleSend}
                        disabled={isLoading || !input.trim()}
                        className="h-12 w-12 rounded-2xl bg-red-600 hover:bg-red-700 shrink-0 shadow-xl shadow-red-600/20 transition-all active:scale-95"
                      >
                        <Send className="w-4 h-4" />
                      </Button>
                    </div>
                  </CardFooter>
                </>
              )}
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.button
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={() => {
          setIsOpen(!isOpen);
          setIsMinimized(false);
        }}
        className="bg-red-600 p-5 rounded-[24px] shadow-[0_0_30px_rgba(220,38,38,0.5)] border border-white/10 text-white flex items-center justify-center relative group overflow-hidden"
      >
        <div className="absolute inset-0 bg-gradient-to-tr from-white/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
        {isOpen ? <X className="w-7 h-7 relative z-10" /> : <Bot className="w-7 h-7 relative z-10" />}
      </motion.button>
    </div>
  );
}
