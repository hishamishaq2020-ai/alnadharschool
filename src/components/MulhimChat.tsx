import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Send, Sparkles, BookOpenCheck, Compass, Loader2 } from 'lucide-react';
import type { ChatMessage, QuizAttempt, StudentProfile } from '../types';
import { buildHistorySummaryForMulhim } from '../utils/storage';

interface MulhimChatProps {
  student: StudentProfile;
  attempts: QuizAttempt[];
  pendingMistakeAnalysis: QuizAttempt | null;
  onConsumePendingAnalysis: () => void;
}

export function MulhimChat({
  student,
  attempts,
  pendingMistakeAnalysis,
  onConsumePendingAnalysis,
}: MulhimChatProps) {
  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    {
      id: 'welcome-mulhim',
      role: 'model',
      timestamp: Date.now(),
      text: `أهلاً بك يا ${student.name} (${student.grade} / شعبة ${student.section})! أنا مُلهم، المساعد الذكي الخاص بمركز مصادر التعلم بمدرسة أحمد بن النظر. يمكنك أن تسألني في أي درس من موادك الدراسية، أو تطلب مني تحليل نتائجك السابقة ومساعدتك للوصول إلى 23 نقطة فأكثر.`,
    },
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [messages, isLoading]);

  const buildLocalFallbackReply = (userPrompt: string): string => {
    const latest = attempts[0];
    if (
      latest &&
      latest.wrongAnswers.length > 0 &&
      (userPrompt.includes('أخطائ') || userPrompt.includes('تحليل') || userPrompt.includes('أدائ'))
    ) {
      const sample = latest.wrongAnswers.slice(0, 4);
      const breakdown = sample
        .map(
          (w, i) =>
            `${i + 1}. في محور (${w.topic}):\n   - السؤال: ${w.question}\n   - الإجابة الصحيحة: ${w.options[w.correctIndex]}\n   - طريقة إيجاد الجواب: ${w.explanation}`
        )
        .join('\n\n');
      return `يا ${student.name}، أنا مُلهم، المساعد الذكي الخاص بمركز مصادر التعلم بمدرسة أحمد بن النظر. إليك تحليلاً لمحاولتك الأخيرة في مادة ${latest.subjectName} (${latest.score}/${latest.total}):\n\nأبرز النقاط التي تحتاج مراجعة:\n${breakdown}\n\nنصيحتي لك: راجع هذه المحاور جيداً قبل إعادة التحدي، وأنت قريب جداً من تحقيق 23 نقطة فأكثر!`;
    }

    if (attempts.length > 0) {
      const avg = Math.round(
        attempts.reduce((acc, a) => acc + (a.score / a.total) * 25, 0) / attempts.length
      );
      const best = Math.max(...attempts.map((a) => a.score));
      return `مرحباً يا ${student.name}! أنا مُلهم، المساعد الذكي الخاص بمركز مصادر التعلم بمدرسة أحمد بن النظر. سجلك الحالي يظهر ${attempts.length} محاولات بمتوسط ${avg}/25 وأعلى درجة ${best}/25. للرد المفصل على سؤالك المباشر، تأكد من اتصال الإنترنت وتوفر خدمة الخادم، ويمكنك أيضاً مراجعة خطوات الحل التفصيلية من صفحة مراجعة الإجابات بعد كل اختبار.`;
    }

    return `أهلاً يا ${student.name}! أنا مُلهم، المساعد الذكي الخاص بمركز مصادر التعلم بمدرسة أحمد بن النظر. تعذّر الاتصال مؤقتاً، لكنني أنصحك بالبدء باختبار أحد المواد الثماني أولاً، وسأقوم بتحليل أدائك ونقاط قوتك وضعفك فور انتهائك.`;
  };

  const sendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || isLoading) return;

    const userMsg: ChatMessage = {
      id: `u_${Date.now()}`,
      role: 'user',
      text: trimmed,
      timestamp: Date.now(),
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setIsLoading(true);

    try {
      const res = await fetch('/api/mulhima/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          student,
          historySummary: buildHistorySummaryForMulhim(attempts),
          messages: nextHistory.slice(-12).map((m) => ({
            role: m.role,
            text: m.text,
          })),
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.reply) {
        throw new Error(data.error || 'تعذر الحصول على رد');
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `m_${Date.now()}`,
          role: 'model',
          text: data.reply,
          timestamp: Date.now(),
        },
      ]);
    } catch {
      const fallbackText = buildLocalFallbackReply(trimmed);
      setMessages((prev) => [
        ...prev,
        {
          id: `m_${Date.now()}`,
          role: 'model',
          text: fallbackText,
          timestamp: Date.now(),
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
              تحليل الأداء الدراسي · شرح المفاهيم الصعبة · مراجعة أخطاء الاختبارات السابقة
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
              `حلّل أدائي في اختباراتي السابقة وحدد لي نقاط القوة ونقاط الضعف وخطة للوصول إلى 23 نقطة فأكثر.`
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
                    : 'bg-white border border-slate-200 text-slate-800 rounded-tl-sm shadow-xs'
                }`}
              >
                <div className="mb-1 text-[11px] font-semibold opacity-75">
                  {isUser ? student.name : 'مُلهم · المساعد الذكي'}
                </div>
                <div>{msg.text}</div>
              </div>
            </div>
          );
        })}

        {isLoading && (
          <div className="flex justify-end">
            <div className="inline-flex items-center gap-2 rounded-2xl rounded-tl-sm border border-slate-200 bg-white px-4 py-3 text-xs font-medium text-slate-600 shadow-xs">
              <Loader2 className="h-4 w-4 animate-spin text-amber-600" />
              <span>مُلهم يحلّل سؤالك ويُعدّ الشرح...</span>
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
          placeholder={`اسأل مُلهم أي سؤال دراسي في ${student.grade}...`}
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
