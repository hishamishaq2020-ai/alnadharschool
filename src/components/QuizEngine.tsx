import { useEffect, useState } from 'react';
import { Flame, Gauge, Loader2, AlertTriangle, Infinity as InfinityIcon } from 'lucide-react';
import type {
  QuestionReviewRecord,
  QuizAttempt,
  QuizQuestion,
  StudentProfile,
  SubjectInfo,
  WrongAnswerRecord,
} from '../types';
import { buildFallbackQuiz } from '../data/fallbackQuestions';
import {
  generateVerificationCode,
  getAwardTier,
  loadAskedStems,
  recordAskedStems,
} from '../utils/storage';

interface QuizEngineProps {
  student: StudentProfile;
  subject: SubjectInfo;
  runKey: number;
  onComplete: (attempt: QuizAttempt) => void;
  onCancel: () => void;
}

const OPTION_LABELS = ['أ', 'ب', 'ج', 'د'];
const ENGLISH_LABELS = ['A', 'B', 'C', 'D'];

export function QuizEngine({ student, subject, runKey, onComplete, onCancel }: QuizEngineProps) {
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [source, setSource] = useState<'gemini' | 'offline_bank'>('gemini');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState<number[]>([]);

  const isEnglish = subject.id === 'english';

  useEffect(() => {
    let active = true;

    async function loadQuiz() {
      setIsLoading(true);
      setStatusMessage(null);
      setCurrentIndex(0);
      setSelectedAnswers([]);

      const previousStems = loadAskedStems(subject.id);

      try {
        const res = await fetch('/api/quiz/generate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            subjectId: subject.id,
            subjectName: subject.name,
            grade: student.grade,
            topics: subject.topics[student.grade],
            previousQuestionStems: previousStems,
          }),
        });

        const data = await res.json();
        if (!res.ok || !Array.isArray(data.questions) || data.questions.length < 25) {
          throw new Error(data.error || 'تعذر توليد الأسئلة عبر الخادم');
        }

        if (!active) return;
        const loaded = data.questions as QuizQuestion[];
        setQuestions(loaded);
        setSource('gemini');
        recordAskedStems(
          subject.id,
          loaded.map((q) => q.question)
        );
      } catch {
        if (!active) return;
        const fallback = buildFallbackQuiz(subject.id, student.grade, previousStems);
        setQuestions(fallback);
        setSource('offline_bank');
        setStatusMessage(
          'تم تفعيل بنك الأسئلة الاحتياطي المعتمد للمنهج العُماني تلقائياً لعدم توفر اتصال بخدمة التوليد السحابية.'
        );
        recordAskedStems(
          subject.id,
          fallback.map((q) => q.question)
        );
      } finally {
        if (active) setIsLoading(false);
      }
    }

    void loadQuiz();

    return () => {
      active = false;
    };
  }, [subject, student.grade, runKey]);

  const currentQuestion = questions[currentIndex];

  const handleSelectOption = (optIndex: number) => {
    if (!currentQuestion) return;

    const updatedAnswers = [...selectedAnswers, optIndex];

    if (currentIndex + 1 < questions.length) {
      setSelectedAnswers(updatedAnswers);
      setCurrentIndex((prev) => prev + 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    // Finished question 25: compute score, wrong answers, and full 25-question review
    let totalScore = 0;
    const wrongAnswers: WrongAnswerRecord[] = [];
    const allReviews: QuestionReviewRecord[] = questions.map((q, idx) => {
      const chosen = updatedAnswers[idx] ?? 0;
      if (chosen === q.correctIndex) {
        totalScore += 1;
      } else {
        wrongAnswers.push({
          question: q.question,
          options: q.options,
          selectedIndex: chosen,
          correctIndex: q.correctIndex,
          topic: q.topic,
          explanation: q.explanation,
        });
      }

      return {
        question: q.question,
        options: q.options,
        selectedIndex: chosen,
        correctIndex: q.correctIndex,
        difficulty: q.difficulty,
        topic: q.topic,
        explanation: q.explanation,
      };
    });

    const awardTier = getAwardTier(totalScore);
    const attempt: QuizAttempt = {
      id: `att_${Date.now()}`,
      subjectId: subject.id,
      subjectName: subject.name,
      grade: student.grade,
      score: totalScore,
      total: questions.length,
      timestamp: Date.now(),
      source,
      awardTier,
      verificationCode: awardTier ? generateVerificationCode() : null,
      wrongAnswers,
      allReviews,
    };

    onComplete(attempt);
  };

  if (isLoading) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-sm space-y-5">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#0B1F3A] text-amber-400">
            <Loader2 className="h-7 w-7 animate-spin" />
          </div>
          <div className="space-y-2">
            <h2 className="font-display text-2xl font-extrabold text-[#0B1F3A]">
              جارٍ إعداد 25 سؤالاً تنافسياً جديداً في {subject.name}
            </h2>
            <p className="text-sm text-slate-600">
              يتم الآن صياغة أسئلة غير مكررة لطلبة {student.grade} وفق المنهج الدراسي العُماني (10 متوسطة صعبة + 15 قدرات عليا)...
            </p>
          </div>
          <div className="pt-2">
            <button
              type="button"
              onClick={onCancel}
              className="text-xs font-semibold text-slate-500 hover:text-[#0B1F3A] underline cursor-pointer"
            >
              إلغاء والعودة للصفحة الرئيسية
            </button>
          </div>
        </div>
      </main>
    );
  }

  if (!currentQuestion) return null;

  const progressPercent = ((currentIndex + 1) / questions.length) * 100;
  const isVeryHard = currentQuestion.difficulty === 'very_hard';

  return (
    <main className="mx-auto max-w-4xl px-4 py-6 sm:px-6 sm:py-8 space-y-6">
      {statusMessage && (
        <div className="flex items-center gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs font-medium text-amber-900">
          <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0" />
          <span>{statusMessage}</span>
        </div>
      )}

      {/* Quiz HUD Bar (No timer, no live score) */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-xs font-medium text-slate-500">
              {subject.name} · {student.grade} ·{' '}
              {source === 'gemini' ? 'توليد ذكي متجدد' : 'بنك الأسئلة المعتمد'}
            </div>
            <div className="flex items-center gap-3">
              <span className="font-display text-lg font-extrabold text-[#0B1F3A] tabular-nums">
                السؤال {currentIndex + 1} من {questions.length}
              </span>
              <span aria-hidden="true" className="text-slate-300">|</span>
              <span
                className={`inline-flex items-center gap-1.5 text-xs font-bold ${
                  isVeryHard ? 'text-amber-800' : 'text-sky-800'
                }`}
              >
                {isVeryHard ? (
                  <Flame className="h-4 w-4 text-amber-600 shrink-0" />
                ) : (
                  <Gauge className="h-4 w-4 text-sky-600 shrink-0" />
                )}
                <span>
                  {isVeryHard ? 'صعب جداً (قدرات عليا)' : 'متوسط يميل للصعوبة'}
                </span>
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs font-semibold text-slate-600">
            <InfinityIcon className="h-4 w-4 text-emerald-700 shrink-0" />
            <span>الوقت مفتوح · اختر إجابتك للانتقال مباشرة</span>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            className="h-full rounded-full bg-[#0B1F3A] transition-all duration-300"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </section>

      {/* Question Card */}
      <section
        key={currentQuestion.id}
        className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm space-y-6"
      >
        <div className="flex items-center justify-between gap-2 text-xs font-semibold text-slate-500">
          <span>المحور: {currentQuestion.topic}</span>
          <span className="tabular-nums">هدف الفوز: 23+ نقطة</span>
        </div>

        <h2
          dir={isEnglish ? 'ltr' : 'rtl'}
          className={`font-display text-lg sm:text-xl font-bold leading-relaxed text-[#0B1F3A] whitespace-pre-wrap ${
            isEnglish ? 'text-left' : 'text-right'
          }`}
        >
          {currentQuestion.question}
        </h2>

        {/* 4 Options - selecting immediately advances without revealing answer or score */}
        <div className="grid grid-cols-1 gap-3" dir={isEnglish ? 'ltr' : 'rtl'}>
          {currentQuestion.options.map((optionText, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => handleSelectOption(idx)}
              className="group flex items-center justify-between gap-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-sm font-medium text-slate-800 hover:border-[#0B1F3A] hover:bg-white hover:shadow-xs active:scale-[0.995] transition-all cursor-pointer"
            >
              <div className="flex items-center gap-3.5 text-start">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-300 bg-white text-xs font-bold text-[#0B1F3A] group-hover:border-[#0B1F3A] group-hover:bg-[#0B1F3A] group-hover:text-white transition-colors">
                  {isEnglish ? ENGLISH_LABELS[idx] : OPTION_LABELS[idx]}
                </span>
                <span className="leading-relaxed">{optionText}</span>
              </div>
            </button>
          ))}
        </div>
      </section>
    </main>
  );
}
