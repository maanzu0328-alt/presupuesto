import React, { useState, useRef, useEffect } from 'react';
import { 
  X, 
  Send, 
  Bot, 
  User, 
  Loader2, 
  CheckCircle2, 
  AlertCircle,
  Sparkles,
  Camera,
  Mic,
  MicOff,
  Paperclip,
  Image as ImageIcon,
  FileAudio,
  Trash2
} from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface Message {
  role: 'user' | 'assistant';
  content: string;
  isFunctionCall?: boolean;
  filePreview?: {
    url: string;
    type: string;
  };
}

interface AttachedFile {
  data: string; // base64
  mimeType: string;
  url: string;
}

interface AssistantDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  userName: string;
  balance: number;
  onRegisterExpense: (data: {
    amount: number;
    date: string;
    description: string;
    category: string;
  }) => void;
}

export default function AssistantDrawer({ isOpen, onClose, onRegisterExpense, userName, balance }: AssistantDrawerProps) {
  const [messages, setMessages] = useState<Message[]>([
    { role: 'assistant', content: `¡Hola ${userName}! Soy tu asistente financiero. ¿En qué puedo ayudarte hoy? Puedes escribirme, subir una foto de un recibo o enviarme un mensaje de voz.` }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [attachedFile, setAttachedFile] = useState<AttachedFile | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const base64 = (reader.result as string).split(',')[1];
      setAttachedFile({
        data: base64,
        mimeType: file.type,
        url: URL.createObjectURL(file)
      });
    };
    reader.readAsDataURL(file);
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        const reader = new FileReader();
        reader.onload = () => {
          const base64 = (reader.result as string).split(',')[1];
          setAttachedFile({
            data: base64,
            mimeType: 'audio/webm',
            url: URL.createObjectURL(audioBlob)
          });
        };
        reader.readAsDataURL(audioBlob);
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorder.start();
      setIsRecording(true);
    } catch (err) {
      console.error("Error accessing microphone:", err);
      setError("No se pudo acceder al micrófono. Verifica los permisos.");
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const handleSend = async () => {
    if ((!input.trim() && !attachedFile) || isLoading) return;

    const userMessage: Message = { 
      role: 'user', 
      content: input || (attachedFile?.mimeType.startsWith('image/') ? 'He subido una imagen.' : 'He enviado un audio.'),
      filePreview: attachedFile ? { url: attachedFile.url, type: attachedFile.mimeType } : undefined
    };

    setMessages(prev => [...prev, userMessage]);
    const currentInput = input;
    const currentFile = attachedFile;
    
    setInput('');
    setAttachedFile(null);
    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          messages: [...messages, userMessage].map(m => ({ role: m.role, content: m.content })),
          context: {
            userName,
            balance,
            currentDate: new Date().toISOString().split('T')[0]
          },
          fileData: currentFile ? { data: currentFile.data, mimeType: currentFile.mimeType } : undefined
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Error en la comunicación con el asistente');
      }

      const assistantMessage: Message = { 
        role: 'assistant', 
        content: data.content || 'Gasto registrado correctamente.' 
      };

      if (data.functionCall && data.functionCall.name === 'registerExpense') {
        assistantMessage.isFunctionCall = true;
        onRegisterExpense(data.functionCall.args);
      }

      setMessages(prev => [...prev, assistantMessage]);
    } catch (err: any) {
      setError(err.message);
      // Restore input on failure
      setInput(currentInput);
      setAttachedFile(currentFile);
    } finally {
      setIsLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex justify-end">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      
      {/* Drawer */}
      <div className="relative w-full max-w-md bg-[#0B0E14] border-l border-slate-800 h-full shadow-2xl flex flex-col animate-in slide-in-from-right duration-300">
        {/* Header */}
        <div className="p-6 border-b border-slate-800 flex items-center justify-between bg-[#151921]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center shadow-lg shadow-indigo-600/20">
              <Sparkles className="w-6 h-6 text-white" />
            </div>
            <div>
              <h3 className="font-bold text-white">Asistente Inteligente</h3>
              <div className="flex items-center gap-1.5">
                <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                <span className="text-[10px] font-bold text-emerald-500 uppercase tracking-widest">En línea</span>
              </div>
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-slate-800 rounded-lg transition-colors text-slate-400">
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Chat Area */}
        <div className="flex-grow overflow-y-auto p-6 space-y-6">
          {messages.map((m, i) => (
            <div key={i} className={cn(
              "flex gap-4 animate-in fade-in slide-in-from-bottom-2",
              m.role === 'user' ? "flex-row-reverse" : ""
            )}>
              <div className={cn(
                "w-8 h-8 rounded-lg flex items-center justify-center shrink-0 shadow-lg",
                m.role === 'assistant' ? "bg-indigo-600 shadow-indigo-900/20" : "bg-slate-800"
              )}>
                {m.role === 'assistant' ? <Bot className="w-5 h-5 text-white" /> : <User className="w-5 h-5 text-slate-400" />}
              </div>
              <div className={cn(
                "max-w-[80%] space-y-2",
                m.role === 'user' ? "items-end" : "items-start"
              )}>
                <div className={cn(
                  "p-4 rounded-2xl text-sm leading-relaxed",
                  m.role === 'assistant' 
                    ? "bg-[#151921] text-slate-100 rounded-tl-none border border-slate-800" 
                    : "bg-indigo-600 text-white rounded-tr-none shadow-xl shadow-indigo-900/20"
                )}>
                  {m.content}
                  {m.isFunctionCall && (
                    <div className="mt-3 pt-3 border-t border-slate-800 flex items-center gap-2 text-emerald-400 font-bold text-xs">
                      <CheckCircle2 className="w-4 h-4" />
                      Gasto procesado con éxito
                    </div>
                  )}
                </div>
                {m.filePreview && (
                  <div className="rounded-xl overflow-hidden border border-slate-800 max-w-[200px]">
                    {m.filePreview.type.startsWith('image/') ? (
                      <img src={m.filePreview.url} alt="Gasto" className="w-full h-auto" />
                    ) : (
                      <div className="bg-slate-900 p-3 flex items-center gap-2">
                        <FileAudio className="w-5 h-5 text-indigo-400" />
                        <span className="text-[10px] text-slate-400 font-bold uppercase">Nota de voz</span>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          ))}
          {isLoading && (
            <div className="flex gap-4">
              <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center shrink-0">
                <Bot className="w-5 h-5 text-white" />
              </div>
              <div className="bg-[#151921] p-4 rounded-2xl rounded-tl-none border border-slate-800 flex items-center gap-2">
                <Loader2 className="w-4 h-4 text-indigo-400 animate-spin" />
                <span className="text-xs text-slate-400 italic">Escribiendo...</span>
              </div>
            </div>
          )}
          {error && (
            <div className="p-4 bg-red-950/20 border border-red-500/20 rounded-2xl flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-bold text-red-500">Error</p>
                <p className="text-xs text-red-400/80 leading-relaxed">{error}</p>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input Area */}
        <div className="p-6 bg-[#151921] border-t border-slate-800 space-y-4">
          {attachedFile && (
            <div className="flex items-center justify-between bg-[#0B0E14] border border-slate-800 rounded-xl p-3 animate-in fade-in zoom-in-95 duration-200">
              <div className="flex items-center gap-3">
                {attachedFile.mimeType.startsWith('image/') ? (
                  <div className="w-10 h-10 rounded-lg overflow-hidden border border-slate-800">
                    <img src={attachedFile.url} alt="Preview" className="w-full h-full object-cover" />
                  </div>
                ) : (
                  <div className="w-10 h-10 rounded-lg bg-indigo-900/30 flex items-center justify-center border border-indigo-500/20">
                    <FileAudio className="w-6 h-6 text-indigo-400" />
                  </div>
                )}
                <div>
                  <p className="text-xs font-bold text-white">Archivo adjunto</p>
                  <p className="text-[10px] text-slate-500 uppercase tracking-tighter">{attachedFile.mimeType}</p>
                </div>
              </div>
              <button 
                onClick={() => setAttachedFile(null)}
                className="p-2 hover:bg-red-500/10 text-slate-500 hover:text-red-500 rounded-lg transition-colors"
              >
                <Trash2 className="w-5 h-5" />
              </button>
            </div>
          )}

          <div className="flex items-end gap-2">
            <div className="relative flex-grow">
              <input 
                type="text"
                placeholder={isRecording ? "Grabando audio..." : "Escribe algo aquí..."}
                value={input}
                disabled={isRecording}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                className="w-full bg-[#0B0E14] border border-slate-800 rounded-xl py-4 pl-4 pr-12 text-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 outline-none transition-all placeholder:text-slate-600"
              />
              <button 
                onClick={() => fileInputRef.current?.click()}
                className="absolute right-2 top-2 w-10 h-10 hover:bg-slate-800 text-slate-400 rounded-lg flex items-center justify-center transition-all active:scale-95"
              >
                <Paperclip className="w-5 h-5" />
              </button>
              <input 
                type="file" 
                ref={fileInputRef} 
                onChange={handleFileUpload} 
                accept="image/*,audio/*" 
                className="hidden" 
              />
            </div>
            
            <button 
              onClick={isRecording ? stopRecording : startRecording}
              className={cn(
                "w-14 h-14 rounded-xl flex items-center justify-center transition-all active:scale-95 shadow-xl",
                isRecording 
                  ? "bg-red-600 text-white animate-pulse shadow-red-900/20" 
                  : "bg-slate-800 text-slate-400 hover:text-white"
              )}
            >
              {isRecording ? <MicOff className="w-6 h-6" /> : <Mic className="w-6 h-6" />}
            </button>

            <button 
              onClick={handleSend}
              disabled={(!input.trim() && !attachedFile) || isLoading || isRecording}
              className="w-14 h-14 bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-800 disabled:text-slate-600 text-white rounded-xl flex items-center justify-center transition-all active:scale-95 shadow-xl shadow-indigo-900/20"
            >
              <Send className="w-6 h-6" />
            </button>
          </div>
          <p className="text-[10px] text-center text-slate-500 uppercase tracking-widest font-bold">
            Multimodal • Powered by Gemini 2.0
          </p>
        </div>
      </div>
    </div>
  );
}
