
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
    { role: 'bot', text: 'FIREMIND Tactical AI online. How can I assist with your mission?' }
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
      setMessages(prev => [...prev, { role: 'bot', text: "Tactical Error: Link sync failed." }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed bottom-4 right-4 z-[100] flex flex-col items-end gap-3 font-body">
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className={`w-[calc(100vw-32px)] md:w-[400px] shadow-2xl ${isMinimized ? 'h-14' : 'h-[500px] max-h-[80vh]'}`}
          >
            <Card className="h-full bg-black/95 backdrop-blur-2xl border-white/10 overflow-hidden flex flex-col rounded-3xl border">
              <CardHeader className="p-3 border-b border-white/5 flex flex-row items-center justify-between shrink-0 bg-white/5">
                <div className="flex items-center gap-2">
                  <Bot className="w-4 h-4 text-red-500" />
                  <CardTitle className="text-[10px] font-black uppercase tracking-widest text-white">Command AI</CardTitle>
                </div>
                <div className="flex items-center gap-1">
                  <Button variant="ghost" size="icon" className="w-7 h-7 text-white/40 hover:text-white" onClick={() => setIsMinimized(!isMinimized)}>
                    {isMinimized ? <Maximize2 className="w-3 h-3" /> : <Minimize2 className="w-3 h-3" />}
                  </Button>
                  <Button variant="ghost" size="icon" className="w-7 h-7 text-white/40 hover:text-white" onClick={() => setIsOpen(false)}>
                    <X className="w-3 h-3" />
                  </Button>
                </div>
              </CardHeader>

              {!isMinimized && (
                <>
                  <CardContent className="flex-1 overflow-hidden p-0 relative">
                    <ScrollArea ref={scrollAreaRef} className="h-full p-4">
                      <div className="space-y-4">
                        {messages.map((msg, i) => (
                          <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                            <div className={`max-w-[90%] p-3 rounded-2xl text-[10px] leading-relaxed font-medium ${
                              msg.role === 'user' ? 'bg-red-600 text-white' : 'bg-white/5 text-white/90'
                            }`}>
                              {msg.text}
                            </div>
                          </div>
                        ))}
                        {isLoading && (
                          <div className="flex justify-start">
                            <div className="bg-white/5 p-3 rounded-2xl flex items-center gap-2">
                              <Loader2 className="w-3 h-3 animate-spin text-white/40" />
                              <span className="text-[9px] font-black uppercase tracking-widest text-white/30">Thinking...</span>
                            </div>
                          </div>
                        )}
                      </div>
                    </ScrollArea>
                  </CardContent>
                  <CardFooter className="p-3 border-t border-white/5 bg-white/5 shrink-0">
                    <div className="flex w-full gap-2">
                      <Input
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                        placeholder="Type mission query..."
                        className="bg-white/5 border-white/10 text-[10px] h-10 rounded-xl focus-visible:ring-red-600"
                      />
                      <Button size="icon" onClick={handleSend} disabled={isLoading || !input.trim()} className="h-10 w-10 rounded-xl bg-red-600 shrink-0">
                        <Send className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </CardFooter>
                </>
              )}
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      <Button
        onClick={() => { setIsOpen(!isOpen); setIsMinimized(false); }}
        className="bg-red-600 w-14 h-14 rounded-2xl shadow-2xl border border-white/10 text-white flex items-center justify-center hover:bg-red-700 transition-all"
      >
        {isOpen ? <X className="w-6 h-6" /> : <Bot className="w-6 h-6" />}
      </Button>
    </div>
  );
}
