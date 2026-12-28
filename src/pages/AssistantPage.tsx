import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, MapPin, Mic, MicOff, Send, Sprout, Volume2, VolumeX } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ApiError, apiRequest } from '../lib/api';
import { ChatMessage, LanguageCode } from '../types/app';
import { LanguageSwitcher, PageHeader } from '../components/ui';

const STARTER_PROMPTS: Record<LanguageCode, string[]> = {
  en: [
    'Is my selected crop at frost risk over the next 48 hours?',
    'How should I schedule irrigation with the current weather?',
    'What early leaf symptoms should I photograph before visiting KVK?',
  ],
  hi: [
    'क्या अगले 48 घंटों में मेरी चुनी हुई फसल पर पाले का खतरा है?',
    'मौजूदा मौसम के अनुसार सिंचाई की योजना कैसे बनाऊँ?',
    'KVK जाने से पहले पत्तियों के किन शुरुआती लक्षणों की फोटो लूँ?',
  ],
  mr: [
    'पुढील 48 तासांत माझ्या निवडलेल्या पिकावर दवबिंदू किंवा थंडीचा धोका आहे का?',
    'सध्याच्या हवामानानुसार सिंचनाचे नियोजन कसे करावे?',
    'KVK ला भेट देण्यापूर्वी पानांवरील कोणत्या सुरुवातीच्या लक्षणांचे फोटो घ्यावेत?',
  ],
};

const COPY: Record<
  LanguageCode,
  {
    kicker: string;
    title: string;
    description: string;
    emptyTitle: string;
    emptyDesc: string;
    thinking: string;
    placeholder: string;
    send: string;
    listen: string;
    stop: string;
    listeningHint: string;
    voiceUnsupported: string;
    voiceDenied: string;
    voiceNoSpeech: string;
    voiceFailed: string;
    ttsUnsupported: string;
    geminiMissing: string;
    noFarm: string;
    noCrop: string;
    contextNote: string;
    disclaimer: string;
  }
> = {
  en: {
    kicker: 'Server-Side Gemini · Grounded in Live Weather & Frost Context',
    title: 'AI Farmer Assistant',
    description: 'Ask practical farming questions in English, Hindi, or Marathi by typing or voice.',
    emptyTitle: 'How can I help with your crop today?',
    emptyDesc:
      'Questions automatically include your selected farm weather and deterministic frost reports without overriding backend safety ratings.',
    thinking: 'Reviewing your live farm weather and crop context...',
    placeholder: 'Ask about crop symptoms, frost, or weather...',
    send: 'Send',
    listen: 'Listen',
    stop: 'Stop',
    listeningHint: 'Listening in your selected language. Tap the microphone again to stop.',
    voiceUnsupported: 'Speech-to-text is not supported in this browser. Please type your question.',
    voiceDenied: 'Microphone permission was denied. Allow microphone access in browser settings or type your question.',
    voiceNoSpeech: 'No speech was detected. Please try speaking clearly or type your question.',
    voiceFailed: 'Voice input stopped unexpectedly. Please try again or type your question.',
    ttsUnsupported: 'Text-to-speech is not supported in this browser.',
    geminiMissing:
      'GEMINI_API_KEY is not configured on the server. Add it in server secrets to enable live assistant responses.',
    noFarm: 'No farm selected',
    noCrop: 'No crop selected',
    contextNote: 'Context attached',
    disclaimer: 'Advisory guidance only — verify chemical doses or severe symptoms with your local KVK or agronomist.',
  },
  hi: {
    kicker: 'सर्वर-साइड Gemini · लाइव मौसम और पाला रिपोर्ट के साथ',
    title: 'AI किसान सहायक',
    description: 'अंग्रेजी, हिंदी या मराठी में टाइप करके या बोलकर खेती से जुड़े सवाल पूछें।',
    emptyTitle: 'आज मैं आपकी फसल के बारे में कैसे मदद कर सकता हूँ?',
    emptyDesc:
      'आपके चुने हुए खेत का लाइव मौसम और पाला जोखिम डेटा स्वतः शामिल किया जाता है।',
    thinking: 'आपके खेत के मौसम और फसल संदर्भ के साथ उत्तर तैयार हो रहा है...',
    placeholder: 'फसल के लक्षण, पाला या मौसम के बारे में पूछें...',
    send: 'भेजें',
    listen: 'सुनें',
    stop: 'रोकें',
    listeningHint: 'आपकी चुनी हुई भाषा में सुना जा रहा है। रोकने के लिए माइक दोबारा दबाएँ।',
    voiceUnsupported: 'इस ब्राउज़र में वॉइस इनपुट उपलब्ध नहीं है। कृपया अपना सवाल टाइप करें।',
    voiceDenied: 'माइक्रोफ़ोन की अनुमति अस्वीकार की गई। ब्राउज़र सेटिंग्स में अनुमति दें या सवाल टाइप करें।',
    voiceNoSpeech: 'आवाज़ नहीं मिली। कृपया स्पष्ट बोलकर दोबारा प्रयास करें या टाइप करें।',
    voiceFailed: 'वॉइस इनपुट रुक गया। कृपया दोबारा प्रयास करें या टाइप करें।',
    ttsUnsupported: 'इस ब्राउज़र में बोलकर सुनाने की सुविधा उपलब्ध नहीं है।',
    geminiMissing:
      'सर्वर पर GEMINI_API_KEY कॉन्फ़िगर नहीं है। लाइव उत्तर पाने के लिए इसे सर्वर सीक्रेट्स में जोड़ें।',
    noFarm: 'कोई खेत नहीं चुना',
    noCrop: 'कोई फसल नहीं चुनी',
    contextNote: 'संदर्भ जुड़ा हुआ है',
    disclaimer: 'यह केवल सलाह है — दवा की मात्रा या गंभीर लक्षणों के लिए स्थानीय KVK या कृषि विशेषज्ञ से पुष्टि करें।',
  },
  mr: {
    kicker: 'सर्व्हर-साइड Gemini · थेट हवामान व दवबिंदू संदर्भासह',
    title: 'AI शेतकरी सहाय्यक',
    description: 'इंग्रजी, हिंदी किंवा मराठीत टाइप करून किंवा बोलून शेतीविषयी प्रश्न विचारा.',
    emptyTitle: 'आज मी तुमच्या पिकाबाबत कशी मदत करू शकतो?',
    emptyDesc:
      'तुमच्या निवडलेल्या शेताचे थेट हवामान आणि थंडीचा धोका मूल्यांकन उत्तरात समाविष्ट केले जाते.',
    thinking: 'तुमच्या शेताच्या हवामान व पीक संदर्भासह उत्तर तयार होत आहे...',
    placeholder: 'पिकाची लक्षणे, थंडी किंवा हवामानाबद्दल विचारा...',
    send: 'पाठवा',
    listen: 'ऐका',
    stop: 'थांबवा',
    listeningHint: 'तुमच्या निवडलेल्या भाषेत ऐकले जात आहे. थांबवण्यासाठी माइक पुन्हा दाबा.',
    voiceUnsupported: 'या ब्राउझरमध्ये व्हॉइस इनपुट उपलब्ध नाही. कृपया प्रश्न टाइप करा.',
    voiceDenied: 'मायक्रोफोन परवानगी नाकारली गेली. ब्राउझर सेटिंग्जमध्ये परवानगी द्या किंवा टाइप करा.',
    voiceNoSpeech: 'आवाज आढळला नाही. कृपया पुन्हा स्पष्ट बोला किंवा प्रश्न टाइप करा.',
    voiceFailed: 'व्हॉइस इनपुट थांबले. कृपया पुन्हा प्रयत्न करा किंवा टाइप करा.',
    ttsUnsupported: 'या ब्राउझरमध्ये आवाज वाचन सुविधा उपलब्ध नाही.',
    geminiMissing:
      'सर्व्हरवर GEMINI_API_KEY कॉन्फिगर केलेली नाही. थेट उत्तरांसाठी ती सर्व्हर सीक्रेट्समध्ये जोडा.',
    noFarm: 'कोणतेही शेत निवडलेले नाही',
    noCrop: 'कोणतेही पीक निवडलेले नाही',
    contextNote: 'संदर्भ जोडलेला आहे',
    disclaimer: 'हा केवळ सल्ला आहे — कीटकनाशकांची मात्रा किंवा गंभीर लक्षणांसाठी स्थानिक KVK किंवा कृषी तज्ज्ञांचा सल्ला घ्या.',
  },
};

export function AssistantPage() {
  const { farms, crops, selectedFarmId, language, setLanguage, integrations } = useApp();
  const [farmId, setFarmId] = useState(selectedFarmId || farms[0]?.id || '');
  const [cropId, setCropId] = useState(crops[0]?.id || '');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [listening, setListening] = useState(false);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);
  const recognitionRef = useRef<{ stop: () => void; abort: () => void } | null>(null);

  const c = COPY[language];

  useEffect(() => {
    if (!farmId && selectedFarmId) setFarmId(selectedFarmId);
    else if (!farmId && farms[0]?.id) setFarmId(farms[0].id);
  }, [farmId, selectedFarmId, farms]);

  useEffect(() => {
    if (!cropId && crops[0]?.id) setCropId(crops[0].id);
  }, [cropId, crops]);

  useEffect(() => {
    let active = true;
    apiRequest<{ messages: ChatMessage[] }>('/assistant/history')
      .then((res) => {
        if (active) setMessages(res.messages);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoadingHistory(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, sending]);

  // Clean up speech recognition & synthesis on unmount
  useEffect(() => {
    return () => {
      try {
        recognitionRef.current?.abort();
      } catch {
        // ignore
      }
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const selectedFarm = useMemo(() => farms.find((f) => f.id === farmId) || null, [farms, farmId]);
  const selectedCrop = useMemo(() => crops.find((cr) => cr.id === cropId) || null, [crops, cropId]);

  const sendMessage = async (textOverride?: string) => {
    const text = (textOverride ?? input).trim();
    if (!text || sending) return;
    setError(null);
    setSending(true);
    setInput('');
    try {
      const res = await apiRequest<{ userMessage: ChatMessage; assistantMessage: ChatMessage }>('/assistant/chat', {
        method: 'POST',
        body: JSON.stringify({
          message: text,
          language,
          farmId: farmId || null,
          cropId: cropId || null,
        }),
      });
      setMessages((prev) => [...prev, res.userMessage, res.assistantMessage]);
    } catch (err) {
      if (err instanceof ApiError && err.code === 'GEMINI_NOT_CONFIGURED') {
        setError(err.message);
      } else {
        setError(err instanceof Error ? err.message : 'Unable to reach AI assistant.');
      }
      setInput(text);
    } finally {
      setSending(false);
    }
  };

  const toggleVoiceInput = () => {
    if (listening && recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore
      }
      setListening(false);
      return;
    }

    const win = window as unknown as Record<string, any>;
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) {
      setError(c.voiceUnsupported);
      return;
    }

    try {
      const rec = new SpeechRec();
      recognitionRef.current = rec;
      rec.lang = language === 'hi' ? 'hi-IN' : language === 'mr' ? 'mr-IN' : 'en-IN';
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      setListening(true);
      setError(null);

      rec.onresult = (event: any) => {
        const transcript = event.results?.[0]?.[0]?.transcript || '';
        if (transcript) {
          setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
        }
      };
      rec.onerror = (event: any) => {
        const code = event?.error;
        if (code === 'not-allowed' || code === 'service-not-allowed') {
          setError(c.voiceDenied);
        } else if (code === 'no-speech') {
          setError(c.voiceNoSpeech);
        } else if (code && code !== 'aborted') {
          setError(c.voiceFailed);
        }
        setListening(false);
      };
      rec.onend = () => {
        setListening(false);
        recognitionRef.current = null;
      };
      rec.start();
    } catch {
      setListening(false);
      setError(c.voiceFailed);
    }
  };

  const toggleSpeak = (msg: ChatMessage) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setError(c.ttsUnsupported);
      return;
    }
    if (speakingId === msg.id) {
      window.speechSynthesis.cancel();
      setSpeakingId(null);
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(msg.content);
    utterance.lang = msg.language === 'hi' ? 'hi-IN' : msg.language === 'mr' ? 'mr-IN' : 'en-IN';
    utterance.onend = () => setSpeakingId(null);
    utterance.onerror = () => setSpeakingId(null);
    setSpeakingId(msg.id);
    window.speechSynthesis.speak(utterance);
  };

  return (
    <div className="flex flex-col h-[calc(100vh-156px)] lg:h-[calc(100vh-120px)] min-h-[540px]">
      <PageHeader
        kicker={c.kicker}
        title={c.title}
        description={c.description}
        action={<LanguageSwitcher value={language} onChange={setLanguage} />}
      />

      {integrations && !integrations.gemini.configured && (
        <div className="mb-4 p-3.5 text-sm bg-[#FFFBEB] border border-[#FDE68A] text-[#B45309] rounded-xl flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{c.geminiMissing}</span>
        </div>
      )}

      {/* Farm & Crop Context Bar */}
      {(farms.length > 0 || crops.length > 0) && (
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4 pb-3 border-b border-[#E2E3D9]">
          <div className="flex flex-wrap items-center gap-2.5">
            {farms.length > 0 && (
              <label className="inline-flex items-center gap-1.5 bg-white border border-[#D4D6CA] rounded-lg px-2.5 py-1.5 text-xs text-[#46564C]">
                <MapPin className="w-3.5 h-3.5 text-[#143D32] shrink-0" />
                <select
                  aria-label="Context farm"
                  value={farmId}
                  onChange={(e) => setFarmId(e.target.value)}
                  className="bg-transparent font-medium text-[#101C18] focus:outline-none cursor-pointer"
                >
                  <option value="">{c.noFarm}</option>
                  {farms.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name} ({f.district})
                    </option>
                  ))}
                </select>
              </label>
            )}
            {crops.length > 0 && (
              <label className="inline-flex items-center gap-1.5 bg-white border border-[#D4D6CA] rounded-lg px-2.5 py-1.5 text-xs text-[#46564C]">
                <Sprout className="w-3.5 h-3.5 text-[#143D32] shrink-0" />
                <select
                  aria-label="Context crop"
                  value={cropId}
                  onChange={(e) => setCropId(e.target.value)}
                  className="bg-transparent font-medium text-[#101C18] focus:outline-none cursor-pointer"
                >
                  <option value="">{c.noCrop}</option>
                  {crops.map((cr) => (
                    <option key={cr.id} value={cr.id}>
                      {cr.name} ({cr.growthStage})
                    </option>
                  ))}
                </select>
              </label>
            )}
          </div>
          {(selectedFarm || selectedCrop) && (
            <p className="text-xs text-[#56665C]">
              {c.contextNote}:{' '}
              {[selectedFarm?.district, selectedCrop ? `${selectedCrop.name} (${selectedCrop.growthStage})` : null]
                .filter(Boolean)
                .join(' · ')}
            </p>
          )}
        </div>
      )}

      {/* Chat Thread */}
      <div className="flex-1 overflow-y-auto bg-white border border-[#E2E3D9] rounded-xl p-4 sm:p-5 space-y-4">
        {loadingHistory ? (
          <div className="space-y-3 py-4">
            <div className="h-14 w-2/3 rounded-xl bg-[#ECECE2] animate-pulse" />
            <div className="h-16 w-3/4 rounded-xl bg-[#F0EFE6] animate-pulse ml-auto" />
          </div>
        ) : messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center py-8 px-4">
            <div className="w-11 h-11 rounded-lg bg-[#F0EFE6] text-[#143D32] flex items-center justify-center mb-4">
              <Sprout className="w-5 h-5" />
            </div>
            <h2 className="font-display text-2xl font-semibold text-[#101C18] mb-2">{c.emptyTitle}</h2>
            <p className="text-sm text-[#56665C] max-w-md mb-6 leading-relaxed">{c.emptyDesc}</p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 max-w-2xl w-full text-left">
              {STARTER_PROMPTS[language].map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  disabled={sending}
                  onClick={() => sendMessage(prompt)}
                  className="p-3.5 text-xs font-medium text-[#143D32] bg-[#F7F6EF] border border-[#E2E3D9] rounded-xl hover:border-[#143D32] transition-colors cursor-pointer disabled:opacity-50 leading-relaxed"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((msg) => (
            <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div
                className={`max-w-[88%] sm:max-w-[80%] rounded-xl px-4 py-3 text-sm leading-relaxed ${
                  msg.role === 'user'
                    ? 'bg-[#143D32] text-white'
                    : 'bg-[#F7F6EF] text-[#101C18] border border-[#E2E3D9]'
                }`}
              >
                <p className="whitespace-pre-wrap">{msg.content}</p>
                <div
                  className={`mt-2 flex flex-wrap items-center justify-between gap-3 text-[11px] font-mono tabular-nums ${
                    msg.role === 'user' ? 'text-[#C8D4CC]' : 'text-[#56665C]'
                  }`}
                >
                  <span>{msg.contextSummary || msg.createdAt.slice(11, 16)}</span>
                  {msg.role === 'assistant' && (
                    <button
                      type="button"
                      onClick={() => toggleSpeak(msg)}
                      className="inline-flex items-center gap-1 font-sans font-medium text-[#143D32] hover:underline cursor-pointer"
                    >
                      {speakingId === msg.id ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                      {speakingId === msg.id ? c.stop : c.listen}
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
        {sending && (
          <div className="flex justify-start">
            <div className="bg-[#F7F6EF] border border-[#E2E3D9] rounded-xl px-4 py-3 text-xs text-[#56665C]">
              {c.thinking}
            </div>
          </div>
        )}
        <div ref={endRef} />
      </div>

      {listening && (
        <p className="mt-2.5 text-xs font-medium text-[#B91C1C]" role="status">
          {c.listeningHint}
        </p>
      )}

      {error && (
        <div className="mt-2.5 flex items-start gap-2 text-xs text-[#B91C1C]" role="alert">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {/* Composer */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendMessage();
        }}
        className="mt-3 flex items-center gap-2"
      >
        <button
          type="button"
          onClick={toggleVoiceInput}
          aria-label={listening ? 'Stop voice input' : 'Start voice input'}
          aria-pressed={listening}
          className={`p-3 rounded-lg border transition-colors cursor-pointer shrink-0 ${
            listening
              ? 'bg-[#FEF2F2] border-[#FECACA] text-[#B91C1C]'
              : 'bg-white border-[#D4D6CA] text-[#143D32] hover:border-[#143D32]'
          }`}
        >
          {listening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
        </button>
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={c.placeholder}
          className="flex-1 min-w-0 px-4 py-3 text-sm bg-white border border-[#D4D6CA] rounded-lg focus:outline-none focus:border-[#143D32]"
        />
        <button
          type="submit"
          disabled={sending || !input.trim()}
          className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold bg-[#143D32] text-white rounded-lg hover:bg-[#245B45] disabled:opacity-50 transition-colors shrink-0 whitespace-nowrap cursor-pointer"
        >
          <Send className="w-4 h-4" />
          <span className="hidden sm:inline">{c.send}</span>
        </button>
      </form>

      <p className="mt-2 text-[11px] text-[#56665C]">{c.disclaimer}</p>
    </div>
  );
}
