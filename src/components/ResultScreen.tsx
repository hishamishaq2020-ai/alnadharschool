import { useState } from 'react';
import {
  Award,
  Check,
  Copy,
  Printer,
  RotateCcw,
  Sparkles,
  Home,
  AlertCircle,
  FileSearch,
} from 'lucide-react';
import type { QuizAttempt, StudentProfile } from '../types';
import { getAwardTitle } from '../utils/storage';
import { ConfettiCanvas } from './ConfettiCanvas';

interface ResultScreenProps {
  student: StudentProfile;
  attempt: QuizAttempt;
  onReviewAnswers: () => void;
  onRetryQuiz: () => void;
  onAskMulhim: (attempt: QuizAttempt) => void;
  onBackHome: () => void;
}

export function ResultScreen({
  student,
  attempt,
  onReviewAnswers,
  onRetryQuiz,
  onAskMulhim,
  onBackHome,
}: ResultScreenProps) {
  const [copied, setCopied] = useState(false);
  const isWinner = attempt.score >= 23 && attempt.awardTier !== null;
  const awardTitle = getAwardTitle(attempt.awardTier);

  const handleCopyCode = async () => {
    if (!attempt.verificationCode) return;
    try {
      await navigator.clipboard.writeText(attempt.verificationCode);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard errors
    }
  };

  if (isWinner) {
    return (
      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-12">
        <ConfettiCanvas />

        {/* Official Certificate of Appreciation */}
        <section className="print-only-certificate relative rounded-3xl border-4 border-[#0B1F3A] bg-white p-6 sm:p-12 shadow-lg">
          <div className="rounded-2xl border-2 border-amber-500/70 p-6 sm:p-10 text-center space-y-6">
            <div className="flex flex-col items-center gap-3">
              <div className="h-24 w-32 overflow-hidden rounded-2xl border border-slate-200 bg-white p-2">
                <img
                  src="/assets/aistudio/image_f3c8f827_341f4b09.jpg"
                  alt="شعار مدرسة أحمد بن النظر للتعليم الأساسي 5-10"
                  className="h-full w-full object-contain"
                />
              </div>
              <div>
                <p className="text-xs font-semibold text-emerald-700">
                  سلطنة عُمان · وزارة التربية والتعليم
                </p>
                <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0B1F3A] mt-1">
                  مدرسة أحمد بن النظر - مركز مصادر التعلم
                </h1>
              </div>
            </div>

            <div className="mx-auto h-px w-40 bg-amber-400" aria-hidden="true" />

            {/* Final Score Display */}
            <div className="inline-block rounded-2xl border border-emerald-200 bg-emerald-50 px-8 py-3">
              <div className="text-xs font-semibold text-emerald-800">الدرجة النهائية</div>
              <div className="font-display text-3xl sm:text-4xl font-extrabold text-emerald-900 tabular-nums">
                {attempt.score} من {attempt.total}
              </div>
            </div>

            <div className="space-y-3">
              <p className="text-xs font-bold tracking-wide text-amber-700">
                شهادة تقدير واستحقاق رسمية
              </p>
              <p className="font-display text-xl sm:text-2xl font-bold leading-relaxed text-[#0B1F3A]">
                تهانينا للطالب المبدع: {student.name} - الصف: {student.grade} / {student.section}،
                لقد أجبت على {attempt.score} سؤالاً صحيحاً من أصل {attempt.total} في تحدي مادة{' '}
                {attempt.subjectName} وربحت جائزة من مركز مصادر التعلم!
              </p>
            </div>

            {/* Award Tier Banner */}
            <div className="mx-auto max-w-xl rounded-2xl border border-amber-300 bg-amber-50/80 px-6 py-4 space-y-1">
              <div className="inline-flex items-center gap-2 text-sm font-extrabold text-amber-900">
                <Award className="h-5 w-5 text-amber-600 shrink-0" />
                <span>الجائزة المستحقة</span>
              </div>
              <p className="font-display text-lg font-extrabold text-[#0B1F3A]">{awardTitle}</p>
            </div>

            {/* Verification Code */}
            <div className="mx-auto max-w-md rounded-2xl border border-slate-200 bg-slate-50 px-6 py-4 space-y-2">
              <p className="text-xs font-semibold text-slate-600">
                كود التحقق العشوائي (يُقدَّم لأخصائي مصادر التعلم عند استلام الجائزة)
              </p>
              <div className="flex items-center justify-center gap-3">
                <span className="font-mono text-2xl font-bold tracking-wider text-[#0B1F3A] tabular-nums">
                  {attempt.verificationCode}
                </span>
                <button
                  type="button"
                  onClick={() => void handleCopyCode()}
                  className="no-print inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-[#0B1F3A] hover:bg-slate-100 cursor-pointer"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                      <span>تم النسخ</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      <span>نسخ</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            <div className="pt-4 flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 text-xs text-slate-500">
              <span>تاريخ الإصدار: {new Date(attempt.timestamp).toLocaleDateString('ar-OM')}</span>
              <span>اعتماد: مركز مصادر التعلم بمدرسة أحمد بن النظر</span>
            </div>
          </div>
        </section>

        {/* Actions */}
        <div className="no-print mt-6 flex flex-wrap items-center justify-center gap-3">
          {attempt.allReviews && attempt.allReviews.length > 0 && (
            <button
              type="button"
              onClick={onReviewAnswers}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-6 py-3.5 text-sm font-bold text-white hover:bg-emerald-800 transition-colors cursor-pointer whitespace-nowrap shadow-sm"
            >
              <FileSearch className="h-4 w-4" />
              <span>معرفة الإجابات وطريقة الحل بالتفصيل</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 rounded-xl bg-amber-600 px-5 py-3.5 text-sm font-bold text-white hover:bg-amber-700 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Printer className="h-4 w-4" />
            <span>طباعة الشهادة</span>
          </button>

          <button
            type="button"
            onClick={onRetryQuiz}
            className="inline-flex items-center gap-2 rounded-xl bg-[#0B1F3A] px-5 py-3.5 text-sm font-bold text-white hover:bg-[#132B4D] transition-colors cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="h-4 w-4" />
            <span>تحدٍ جديد بأسئلة مختلفة</span>
          </button>

          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3.5 text-sm font-bold text-[#0B1F3A] hover:bg-slate-100 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Home className="h-4 w-4" />
            <span>العودة للصفحة الرئيسية</span>
          </button>
        </div>
      </main>
    );
  }

  // Score < 23: Final Score Only + Prominent Detailed Review CTA + Mulhim CTA
  return (
    <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-10 shadow-sm text-center space-y-6">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100 text-[#0B1F3A]">
          <AlertCircle className="h-8 w-8 text-amber-600" />
        </div>

        <div className="space-y-2">
          <p className="text-xs font-semibold text-slate-500">
            {attempt.subjectName} · {student.grade} / شعبة {student.section}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0B1F3A]">
            الدرجة النهائية
          </h1>
          <div className="py-2">
            <span className="inline-block rounded-2xl border border-slate-200 bg-slate-50 px-8 py-4 font-display text-4xl sm:text-5xl font-extrabold text-[#0B1F3A] tabular-nums">
              {attempt.score} من {attempt.total}
            </span>
          </div>
          <p className="text-base text-slate-700 leading-relaxed pt-2">
            محاولة طموحة يا {student.name}! شرط الفوز بجائزة من مركز مصادر التعلم هو الإجابة عن{' '}
            <strong className="font-extrabold text-amber-700">23 سؤالاً صحيحاً على الأقل</strong>؛
            راجع إجاباتك وطريقة الحل بالتفصيل أو استعن بالمساعد الذكي مُلهم لتصل إلى منصة التتويج.
          </p>
        </div>

        {/* Prominent Review Button */}
        {attempt.allReviews && attempt.allReviews.length > 0 && (
          <div className="pt-2">
            <button
              type="button"
              onClick={onReviewAnswers}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 px-7 py-4 text-sm font-bold text-white hover:bg-emerald-800 transition-colors cursor-pointer whitespace-nowrap shadow-sm"
            >
              <FileSearch className="h-5 w-5" />
              <span>معرفة الإجابات وطريقة الحل بالتفصيل</span>
            </button>
          </div>
        )}

        {/* Secondary Action Buttons */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => onAskMulhim(attempt)}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-amber-600 px-6 py-3.5 text-sm font-bold text-white hover:bg-amber-700 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Sparkles className="h-4 w-4" />
            <span>اسأل مُلهم لتحليل أخطائك</span>
          </button>

          <button
            type="button"
            onClick={onRetryQuiz}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-[#0B1F3A] px-6 py-3.5 text-sm font-bold text-white hover:bg-[#132B4D] transition-colors cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="h-4 w-4" />
            <span>إعادة التحدي بأسئلة جديدة</span>
          </button>
        </div>

        <div>
          <button
            type="button"
            onClick={onBackHome}
            className="text-xs font-semibold text-slate-500 hover:text-[#0B1F3A] underline cursor-pointer"
          >
            العودة إلى الصفحة الرئيسية
          </button>
        </div>
      </section>
    </main>
  );
}
