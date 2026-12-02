import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Send, Sparkles, BookOpenCheck, Compass, Loader2, RotateCcw } from 'lucide-react';
import type { ChatMessage, QuizAttempt, StudentProfile } from '../types';
import { buildHistorySummaryForMulhim } from '../utils/storage';

interface MulhimChatProps {
  student: StudentProfile;
  attempts: QuizAttempt[];
  pendingMistakeAnalysis: QuizAttempt | null;
  onConsumePendingAnalysis: () => void;
}

interface UiChatMessage extends ChatMessage {
  isError?: boolean;
  retryPrompt?: string;
}

export function MulhimChat({
  student,
  attempts,
  pendingMistakeAnalysis,
  onConsumePendingAnalysis,
}: MulhimChatProps) {
  const [messages, setMessages] = useState<UiChatMessage[]>(() => [
    {
      id: 'welcome-mulhim',
      role: 'model',
      timestamp: Date.now(),
      text: `أهلاً وسهلاً بك يا صديقي ${student.name} (${student.grade} / شعبة ${student.section})! أنا مُلهم، صديقك والمساعد الذكي بمركز مصادر التعلم بمدرسة أحمد بن النظر. يمكنك الدردشة معي في أي وقت، أو طرح أي سؤال سهل أو صعب في المنهج العُماني أو في أي موضوع علمي وثقافي، وسأكون معك خطوة بخطوة!`,
    },
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [messages, isLoading]);

  const sendMessage = async (textToSend: string, options?: { skipAppendUser?: boolean }) => {
    const trimmed = textToSend.trim();
    if (!trimmed || isLoading) return;

    let nextHistory = messages.filter((m) => !m.isError);
    if (!options?.skipAppendUser) {
      const userMsg: UiChatMessage = {
        id: `u_${Date.now()}`,
        role: 'user',
        text: trimmed,
        timestamp: Date.now(),
      };
      nextHistory = [...nextHistory, userMsg];
      setMessages(nextHistory);
      setInput('');
    } else {
      setMessages(nextHistory);
    }

    setIsLoading(true);

    try {
      const apiMessages = nextHistory
        .filter((m) => m.id !== 'welcome-mulhim' && !m.isError)
        .slice(-14)
        .map((m) => ({
          role: m.role,
          text: m.text,
        }));

      const res = await fetch('/api/mulhima/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          student,
          historySummary: buildHistorySummaryForMulhim(attempts),
          messages: apiMessages,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.reply) {
        if (data?.code === 'API_KEY_MISSING') {
          throw new Error(
            'خدمة الذكاء الاصطناعي غير مفعّلة على الخادم حالياً. يرجى التأكد من إضافة GEMINI_API_KEY في لوحة الإعدادات (Settings > Secrets).'
          );
        }
        if (data?.code === 'MODEL_BUSY' || res.status === 503) {
          throw new Error(
            data?.error ||
              'يشهد خادم الذكاء الاصطناعي ضغطاً مرتفعاً مؤقتاً حالياً، يرجى الضغط على «إعادة المحاولة» بعد لحظات.'
          );
        }
        if (data?.code === 'QUOTA_EXCEEDED' || res.status === 429) {
          throw new Error(
            data?.error ||
              'تم بلوغ الحد المؤقت للطلبات في الخادم، يرجى الانتظار لحظات ثم إعادة المحاولة.'
          );
        }
        throw new Error(data?.error || 'تعذر الحصول على رد من خادم الذكاء الاصطناعي حالياً.');
      }

      setMessages((prev) => [
        ...prev.filter((m) => !m.isError),
        {
          id: `m_${Date.now()}`,
          role: 'model',
          text: data.reply,
          timestamp: Date.now(),
        },
      ]);
    } catch (err: unknown) {
      const errMsg =
        err instanceof Error && err.message
          ? err.message
          : 'حدث خطأ مؤقت أثناء التواصل مع خادم الذكاء الاصطناعي، يرجى إعادة المحاولة.';
      setMessages((prev) => [
        ...prev.filter((m) => !m.isError),
        {
          id: `err_${Date.now()}`,
          role: 'model',
          text: errMsg,
          timestamp: Date.now(),
          isError: true,
          retryPrompt: trimmed,
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (!pendingMistakeAnalysis) return;

    const wrongList = pendingMistakeAnalysis.wrongAnswers.slice(0, 6);
    const formattedMistakes = wrongList
      .map(
        (w, i) =>
          `${i + 1}) [${w.topic}] السؤال: "${w.question}" — إجابتي كانت: "${
            w.selectedIndex !== null && w.selectedIndex >= 0
              ? w.options[w.selectedIndex]
              : 'انتهى الوقت دون إجابة'
          }" — والصحيح هو: "${w.options[w.correctIndex]}"`
      )
      .join('\n');

    const promptText = `يا مُلهم، لقد أنهيتُ للتو اختبار مادة ${pendingMistakeAnalysis.subjectName} (${pendingMistakeAnalysis.grade}) وحصلت على ${pendingMistakeAnalysis.score} من ${pendingMistakeAnalysis.total}. أرجو تحليل أخطائي وشرح طريقة الحل لي ببساطة لأتمكن من الفوز في المحاولة القادمة:\n${formattedMistakes}`;

    onConsumePendingAnalysis();
    void sendMessage(promptText);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingMistakeAnalysis]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void sendMessage(input);
  };

  return (
    <section
      id="mulhim-section"
      aria-labelledby="mulhim-heading"
      className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden"
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 bg-[#0B1F3A] px-6 py-4 text-white">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/20 border border-amber-400/40 text-amber-300 shrink-0">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <h2 id="mulhim-heading" className="font-display text-lg font-bold text-white">
              مُلهم - المساعد الذكي الخاص بمركز مصادر التعلم بمدرسة أحمد بن النظر
            </h2>
            <p className="text-xs text-slate-300">
              صديقك الذكي في المنصة · دردشة حرة · شرح المفاهيم الصعبة · تحليل نتائجك
            </p>
          </div>
        </div>

        <span className="text-xs font-medium text-amber-300 whitespace-nowrap">
          متاح في الصفحة الرئيسية فقط
        </span>
      </div>

      {/* Quick Contextual Prompts */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 bg-slate-50 px-6 py-3">
        <button
          type="button"
          onClick={() =>
            void sendMessage(
              `حلّل أدائي في اختباراتي السابقة وحدد لي نقاط القوة ونقاط الضعف وخطة للوصول إلى 23 إجابة صحيحة فأكثر.`
            )
          }
          disabled={isLoading}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#0B1F3A] hover:border-amber-400 hover:bg-amber-50/50 transition-colors cursor-pointer whitespace-nowrap disabled:opacity-50"
        >
          <BookOpenCheck className="h-3.5 w-3.5 text-amber-600" />
          <span>تحليل أدائي ونقاط قوتي وضعفي</span>
        </button>

        <button
          type="button"
          onClick={() =>
            void sendMessage(
              `أعطني أهم الاستراتيجيات لحل أسئلة القدرات العليا الصعبة في ${student.grade} بدقة وتركيز.`
            )
          }
          disabled={isLoading}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#0B1F3A] hover:border-amber-400 hover:bg-amber-50/50 transition-colors cursor-pointer whitespace-nowrap disabled:opacity-50"
        >
          <Compass className="h-3.5 w-3.5 text-amber-600" />
          <span>استراتيجية أسئلة القدرات العليا</span>
        </button>
      </div>

      {/* Chat Messages Viewport */}
      <div className="h-80 sm:h-96 overflow-y-auto p-6 space-y-4 bg-slate-50/60">
        {messages.map((msg) => {
          const isUser = msg.role === 'user';
          return (
            <div key={msg.id} className={`flex ${isUser ? 'justify-start' : 'justify-end'}`}>
              <div
                className={`max-w-[88%] sm:max-w-[78%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                  isUser
                    ? 'bg-[#0B1F3A] text-white rounded-tr-sm'
                    : msg.isError
                      ? 'bg-amber-50 border border-amber-300 text-amber-950 rounded-tl-sm shadow-xs'
                      : 'bg-white border border-slate-200 text-slate-800 rounded-tl-sm shadow-xs'
                }`}
              >
                <div className="mb-1 text-[11px] font-semibold opacity-75">
                  {isUser ? student.name : 'مُلهم · صديقك الذكي'}
                </div>
                <div>{msg.text}</div>
                {msg.isError && msg.retryPrompt && (
                  <div className="mt-3">
                    <button
                      type="button"
                      disabled={isLoading}
                      onClick={() =>
                        void sendMessage(msg.retryPrompt!, { skipAppendUser: true })
                      }
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B1F3A] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-[#132B4D] transition-colors cursor-pointer disabled:opacity-50"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>إعادة المحاولة</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {isLoading && (
          <div className="flex justify-end">
            <div className="inline-flex items-center gap-2 rounded-2xl rounded-tl-sm border border-slate-200 bg-white px-4 py-3 text-xs font-medium text-slate-600 shadow-xs">
              <Loader2 className="h-4 w-4 animate-spin text-amber-600" />
              <span>مُلهم يكتب رده الآن...</span>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Form */}
      <form
        onSubmit={handleSubmit}
        className="flex items-center gap-3 border-t border-slate-200 bg-white p-4 sm:px-6"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={`دردش مع صديقك مُلهم أو اسأله أي سؤال في ${student.grade} أو خارجها...`}
          disabled={isLoading}
          className="flex-1 rounded-xl border border-slate-300 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0B1F3A] focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/30"
        />
        <button
          type="submit"
          disabled={isLoading || !input.trim()}
          className="inline-flex items-center gap-2 rounded-xl bg-amber-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-amber-700 disabled:bg-slate-200 disabled:text-slate-500 transition-colors cursor-pointer shrink-0 whitespace-nowrap"
        >
          <span>إرسال</span>
          <Send className="h-4 w-4" />
        </button>
      </form>
    </section>
  );
}
