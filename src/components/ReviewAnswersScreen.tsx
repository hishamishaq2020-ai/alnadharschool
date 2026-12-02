import { useState } from 'react';
import {
  CheckCircle2,
  XCircle,
  BookOpenCheck,
  ArrowRight,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import type { QuizAttempt, StudentProfile } from '../types';

interface ReviewAnswersScreenProps {
  student: StudentProfile;
  attempt: QuizAttempt;
  onBackToResult: () => void;
  onRetryQuiz: () => void;
  onAskMulhim: (attempt: QuizAttempt) => void;
}

type FilterMode = 'all' | 'wrong' | 'correct';

export function ReviewAnswersScreen({
  student,
  attempt,
  onBackToResult,
  onRetryQuiz,
  onAskMulhim,
}: ReviewAnswersScreenProps) {
  const [filter, setFilter] = useState<FilterMode>('all');
  const reviews = attempt.allReviews ?? [];
  const isEnglish = attempt.subjectId === 'english';

  const wrongCount = reviews.filter((r) => r.selectedIndex !== r.correctIndex).length;
  const correctCount = reviews.length - wrongCount;

  const filteredReviews = reviews
    .map((item, idx) => ({ item, number: idx + 1 }))
    .filter(({ item }) => {
      if (filter === 'wrong') return item.selectedIndex !== item.correctIndex;
      if (filter === 'correct') return item.selectedIndex === item.correctIndex;
      return true;
    });

  return (
    <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6 space-y-6">
      {/* Header Summary */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-semibold text-slate-500">
              {attempt.subjectName} · {student.grade} / شعبة {student.section}
            </p>
            <h1 className="font-display text-2xl font-extrabold text-[#0B1F3A]">
              مراجعة الإجابات وطريقة الحل بالتفصيل
            </h1>
          </div>

          <div className="flex items-center gap-4">
            <div className="text-left">
              <div className="text-xs text-slate-500">النتيجة النهائية</div>
              <div className="font-display text-2xl font-extrabold text-[#0B1F3A] tabular-nums">
                {attempt.score} / {attempt.total}
              </div>
            </div>
            <button
              type="button"
              onClick={onBackToResult}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-[#0B1F3A] hover:bg-slate-100 cursor-pointer whitespace-nowrap"
            >
              <ArrowRight className="h-4 w-4" />
              <span>العودة للنتيجة</span>
            </button>
          </div>
        </div>

        {/* Interactive Filter Tabs */}
        <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4">
          <div className="inline-flex items-center gap-1 rounded-xl bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setFilter('all')}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                filter === 'all'
                  ? 'bg-white text-[#0B1F3A] shadow-xs'
                  : 'text-slate-600 hover:text-[#0B1F3A]'
              }`}
            >
              جميع الأسئلة ({reviews.length})
            </button>
            <button
              type="button"
              onClick={() => setFilter('wrong')}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                filter === 'wrong'
                  ? 'bg-white text-red-700 shadow-xs'
                  : 'text-slate-600 hover:text-red-700'
              }`}
            >
              الأخطاء ({wrongCount})
            </button>
            <button
              type="button"
              onClick={() => setFilter('correct')}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                filter === 'correct'
                  ? 'bg-white text-emerald-700 shadow-xs'
                  : 'text-slate-600 hover:text-emerald-700'
              }`}
            >
              الصحيحة ({correctCount})
            </button>
          </div>
        </div>
      </section>

      {/* All 25 Questions List */}
      <section className="space-y-4">
        {filteredReviews.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">
            لا توجد أسئلة مطابقة للتصفية المحددة.
          </div>
        ) : (
          filteredReviews.map(({ item, number }) => {
            const isCorrect = item.selectedIndex === item.correctIndex;
            const studentOptionText =
              item.selectedIndex !== null && item.selectedIndex >= 0
                ? (item.options[item.selectedIndex] ?? '—')
                : 'انتهى الوقت دون إجابة';
            const correctOptionText = item.options[item.correctIndex] ?? '—';

            return (
              <article
                key={number}
                className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4"
              >
                {/* Question Meta */}
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                  <div className="flex items-center gap-2 font-semibold">
                    <span className="text-[#0B1F3A] tabular-nums">السؤال {number} من {attempt.total}</span>
                    <span aria-hidden="true">·</span>
                    <span>{item.topic}</span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {item.difficulty === 'very_hard' ? 'صعب جداً' : 'متوسط يميل للصعوبة'}
                    </span>
                  </div>

                  <span
                    className={`inline-flex items-center gap-1.5 font-bold ${
                      isCorrect ? 'text-emerald-700' : 'text-red-700'
                    }`}
                  >
                    {isCorrect ? (
                      <>
                        <CheckCircle2 className="h-4 w-4 shrink-0" />
                        <span>إجابة صحيحة</span>
                      </>
                    ) : (
                      <>
                        <XCircle className="h-4 w-4 shrink-0" />
                        <span>إجابة خاطئة</span>
                      </>
                    )}
                  </span>
                </div>

                {/* Question Stem */}
                <h2
                  dir={isEnglish ? 'ltr' : 'rtl'}
                  className={`font-display text-base sm:text-lg font-bold leading-relaxed text-[#0B1F3A] whitespace-pre-wrap ${
                    isEnglish ? 'text-left' : 'text-right'
                  }`}
                >
                  {item.question}
                </h2>

                {/* Student Answer & Correct Answer */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div
                    className={`rounded-xl border p-4 space-y-1 ${
                      isCorrect
                        ? 'border-emerald-500 bg-emerald-50 text-emerald-950'
                        : 'border-red-400 bg-red-50 text-red-950'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 text-xs font-bold">
                      {isCorrect ? (
                        <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0" />
                      ) : (
                        <XCircle className="h-4 w-4 text-red-700 shrink-0" />
                      )}
                      <span>إجابتك:</span>
                    </div>
                    <p
                      dir={isEnglish ? 'ltr' : 'rtl'}
                      className={`text-sm font-semibold leading-relaxed ${
                        isEnglish ? 'text-left' : 'text-right'
                      }`}
                    >
                      {studentOptionText}
                    </p>
                  </div>

                  <div className="rounded-xl border border-emerald-500 bg-emerald-50/60 p-4 text-emerald-950 space-y-1">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-800">
                      <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0" />
                      <span>الإجابة الصحيحة:</span>
                    </div>
                    <p
                      dir={isEnglish ? 'ltr' : 'rtl'}
                      className={`text-sm font-semibold leading-relaxed ${
                        isEnglish ? 'text-left' : 'text-right'
                      }`}
                    >
                      {correctOptionText}
                    </p>
                  </div>
                </div>

                {/* Step-by-Step Explanation */}
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-1.5">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-[#0B1F3A]">
                    <BookOpenCheck className="h-4 w-4 text-amber-600 shrink-0" />
                    <span>طريقة إيجاد الجواب بالتفصيل:</span>
                  </div>
                  <p className="text-sm leading-relaxed text-slate-700 whitespace-pre-wrap">
                    {item.explanation}
                  </p>
                </div>
              </article>
            );
          })
        )}
      </section>

      {/* Bottom Actions */}
      <section className="flex flex-wrap items-center justify-center gap-3 pt-2 pb-4">
        {wrongCount > 0 && (
          <button
            type="button"
            onClick={() => onAskMulhim(attempt)}
            className="inline-flex items-center gap-2 rounded-xl bg-amber-600 px-6 py-3.5 text-sm font-bold text-white hover:bg-amber-700 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Sparkles className="h-4 w-4" />
            <span>اسأل مُلهم لمزيد من الشرح</span>
          </button>
        )}

        <button
          type="button"
          onClick={onRetryQuiz}
          className="inline-flex items-center gap-2 rounded-xl bg-[#0B1F3A] px-6 py-3.5 text-sm font-bold text-white hover:bg-[#132B4D] transition-colors cursor-pointer whitespace-nowrap"
        >
          <RotateCcw className="h-4 w-4" />
          <span>إعادة التحدي بأسئلة جديدة</span>
        </button>

        <button
          type="button"
          onClick={onBackToResult}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-6 py-3.5 text-sm font-bold text-[#0B1F3A] hover:bg-slate-100 transition-colors cursor-pointer whitespace-nowrap"
        >
          <ArrowRight className="h-4 w-4" />
          <span>العودة للنتيجة</span>
        </button>
      </section>
    </main>
  );
}
