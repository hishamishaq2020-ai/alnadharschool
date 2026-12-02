import { useCallback, useEffect, useState } from 'react';
import {
  Flame,
  Gauge,
  Loader2,
  AlertTriangle,
  Clock,
  CheckCircle2,
  XCircle,
  ArrowLeft,
  BookOpenCheck,
  Trophy,
} from 'lucide-react';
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
const QUESTION_TIME_SECONDS = 50;

export function QuizEngine({ student, subject, runKey, onComplete, onCancel }: QuizEngineProps) {
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [source, setSource] = useState<'gemini' | 'offline_bank'>('gemini');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState<(number | null)[]>([]);
  const [currentChoice, setCurrentChoice] = useState<number | null>(null);
  const [timeLeft, setTimeLeft] = useState(QUESTION_TIME_SECONDS);

  const isEnglish = subject.id === 'english';

  useEffect(() => {
    let active = true;

    async function loadQuiz() {
      setIsLoading(true);
      setStatusMessage(null);
      setCurrentIndex(0);
      setSelectedAnswers([]);
      setCurrentChoice(null);
      setTimeLeft(QUESTION_TIME_SECONDS);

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
        const loaded = (data.questions as QuizQuestion[]).slice(0, 25);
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

  const commitAndAdvance = useCallback(
    (chosenOption: number | null) => {
      if (!currentQuestion || selectedAnswers.length !== currentIndex) return;

      const updatedAnswers = [...selectedAnswers, chosenOption];

      if (currentIndex + 1 < questions.length) {
        setSelectedAnswers(updatedAnswers);
        setCurrentIndex((prev) => prev + 1);
        setCurrentChoice(null);
        setTimeLeft(QUESTION_TIME_SECONDS);
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }

      // Finished all 25 questions: compute score, wrong answers, and full 25-question review
      let totalScore = 0;
      const wrongAnswers: WrongAnswerRecord[] = [];
      const allReviews: QuestionReviewRecord[] = questions.map((q, idx) => {
        const chosen = updatedAnswers[idx] ?? null;
        if (chosen !== null && chosen === q.correctIndex) {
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
    },
    [currentIndex, currentQuestion, onComplete, questions, selectedAnswers, source, student.grade, subject.id, subject.name]
  );

  // 15-second per-question countdown timer (pauses as soon as an option is clicked)
  useEffect(() => {
    if (isLoading || !currentQuestion || currentChoice !== null) {
      return;
    }

    const timerId = window.setInterval(() => {
      setTimeLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);

    return () => {
      window.clearInterval(timerId);
    };
  }, [isLoading, currentQuestion, currentChoice, currentIndex]);

  // Auto-advance and count as wrong answer if 15 seconds expire without selection
  useEffect(() => {
    if (isLoading || !currentQuestion || currentChoice !== null) {
      return;
    }
    if (timeLeft === 0) {
      commitAndAdvance(null);
    }
  }, [timeLeft, isLoading, currentQuestion, currentChoice, commitAndAdvance]);

  const handleSelectOption = (optIndex: number) => {
    if (!currentQuestion || currentChoice !== null) return;
    setCurrentChoice(optIndex);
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
  const timerPercent = (timeLeft / QUESTION_TIME_SECONDS) * 100;
  const isVeryHard = currentQuestion.difficulty === 'very_hard';
  const hasAnswered = currentChoice !== null;
  const isChosenCorrect = hasAnswered && currentChoice === currentQuestion.correctIndex;
  const isLastQuestion = currentIndex + 1 === questions.length;

  const timerToneClass = hasAnswered
    ? 'border-slate-200 bg-slate-100 text-slate-700'
    : timeLeft <= 10
      ? 'border-red-300 bg-red-50 text-red-700 animate-pulse'
      : timeLeft <= 20
        ? 'border-amber-300 bg-amber-50 text-amber-800'
        : 'border-slate-200 bg-slate-50 text-[#0B1F3A]';

  const timerBarColor =
    timeLeft <= 10 ? 'bg-red-600' : timeLeft <= 20 ? 'bg-amber-500' : 'bg-emerald-600';

  return (
    <main className="mx-auto max-w-4xl px-4 py-6 sm:px-6 sm:py-8 space-y-6">
      {statusMessage && (
        <div className="flex items-center gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs font-medium text-amber-900">
          <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0" />
          <span>{statusMessage}</span>
        </div>
      )}

      {/* Quiz HUD Bar with 15-Second Per-Question Timer */}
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

          <div
            className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-bold tabular-nums transition-colors ${timerToneClass}`}
            role="timer"
            aria-live="polite"
          >
            <Clock className="h-4 w-4 shrink-0" />
            {hasAnswered ? (
              <span>تم تقييم الإجابة</span>
            ) : (
              <span>الوقت المتبقي: {timeLeft} ثانية</span>
            )}
          </div>
        </div>

        {/* Question Progress & Countdown Timer Bars */}
        <div className="space-y-2">
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-[#0B1F3A] transition-all duration-300"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
          {!hasAnswered && (
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className={`h-full rounded-full transition-all duration-1000 linear ${timerBarColor}`}
                style={{ width: `${timerPercent}%` }}
              />
            </div>
          )}
        </div>
      </section>

      {/* Question Card */}
      <section
        key={currentQuestion.id}
        className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm space-y-6"
      >
        <div className="flex items-center justify-between gap-2 text-xs font-semibold text-slate-500">
          <span>المحور: {currentQuestion.topic}</span>
          <span className="tabular-nums">شرط الفوز: 23 إجابة صحيحة</span>
        </div>

        <h2
          dir={isEnglish ? 'ltr' : 'rtl'}
          className={`font-display text-lg sm:text-xl font-bold leading-relaxed text-[#0B1F3A] whitespace-pre-wrap ${
            isEnglish ? 'text-left' : 'text-right'
          }`}
        >
          {currentQuestion.question}
        </h2>

        {/* 4 Options with Instant Green/Red Evaluation */}
        <div className="grid grid-cols-1 gap-3" dir={isEnglish ? 'ltr' : 'rtl'}>
          {currentQuestion.options.map((optionText, idx) => {
            const isCorrectOption = idx === currentQuestion.correctIndex;
            const isSelectedOption = idx === currentChoice;

            let cardStyle =
              'border-slate-200 bg-slate-50/70 text-slate-800 hover:border-[#0B1F3A] hover:bg-white hover:shadow-xs active:scale-[0.995] cursor-pointer';
            let badgeStyle =
              'border-slate-300 bg-white text-[#0B1F3A] group-hover:border-[#0B1F3A] group-hover:bg-[#0B1F3A] group-hover:text-white';

            if (hasAnswered) {
              if (isCorrectOption) {
                cardStyle = 'border-emerald-500 bg-emerald-50 text-emerald-950 shadow-xs cursor-default';
                badgeStyle = 'border-emerald-600 bg-emerald-600 text-white';
              } else if (isSelectedOption) {
                cardStyle = 'border-red-500 bg-red-50 text-red-950 shadow-xs cursor-default';
                badgeStyle = 'border-red-600 bg-red-600 text-white';
              } else {
                cardStyle = 'border-slate-200 bg-slate-50/50 text-slate-400 opacity-65 cursor-default';
                badgeStyle = 'border-slate-200 bg-white text-slate-400';
              }
            }

            return (
              <button
                key={idx}
                type="button"
                disabled={hasAnswered}
                onClick={() => handleSelectOption(idx)}
                className={`group flex items-center justify-between gap-4 rounded-xl border p-4 text-sm font-medium transition-all ${cardStyle}`}
              >
                <div className="flex items-center gap-3.5 text-start">
                  <span
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border text-xs font-bold transition-colors ${badgeStyle}`}
                  >
                    {isEnglish ? ENGLISH_LABELS[idx] : OPTION_LABELS[idx]}
                  </span>
                  <span className="leading-relaxed">{optionText}</span>
                </div>

                {hasAnswered && isCorrectOption && (
                  <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
                )}
                {hasAnswered && isSelectedOption && !isCorrectOption && (
                  <XCircle className="h-5 w-5 shrink-0 text-red-600" />
                )}
              </button>
            );
          })}
        </div>

        {/* Immediate Feedback & Next Button */}
        {hasAnswered && (
          <div
            className={`rounded-2xl border p-5 space-y-4 ${
              isChosenCorrect
                ? 'border-emerald-300 bg-emerald-50/70'
                : 'border-red-300 bg-red-50/70'
            }`}
          >
            <div className="flex items-center gap-2 font-display text-base font-extrabold">
              {isChosenCorrect ? (
                <>
                  <CheckCircle2 className="h-5 w-5 text-emerald-700 shrink-0" />
                  <span className="text-emerald-900">إجابة صحيحة! أحسنت.</span>
                </>
              ) : (
                <>
                  <XCircle className="h-5 w-5 text-red-700 shrink-0" />
                  <span className="text-red-900">
                    إجابة خاطئة — الإجابة الصحيحة محددة باللون الأخضر أعلاه.
                  </span>
                </>
              )}
            </div>

            {currentQuestion.explanation && (
              <div className="rounded-xl border border-slate-200/80 bg-white/90 p-4 space-y-1">
                <div className="flex items-center gap-1.5 text-xs font-bold text-[#0B1F3A]">
                  <BookOpenCheck className="h-4 w-4 text-amber-600 shrink-0" />
                  <span>التوضيح السريع:</span>
                </div>
                <p className="text-sm leading-relaxed text-slate-700 whitespace-pre-wrap">
                  {currentQuestion.explanation}
                </p>
              </div>
            )}

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => commitAndAdvance(currentChoice)}
                className="inline-flex items-center gap-2 rounded-xl bg-[#0B1F3A] px-6 py-3 text-sm font-bold text-white hover:bg-[#132B4D] transition-colors cursor-pointer shadow-xs"
              >
                {isLastQuestion ? (
                  <>
                    <Trophy className="h-4 w-4 text-amber-400" />
                    <span>إنهاء الاختبار وعرض النتيجة النهائية</span>
                  </>
                ) : (
                  <>
                    <span>السؤال التالي</span>
                    <ArrowLeft className="h-4 w-4" />
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </section>
    </main>
  );
}
