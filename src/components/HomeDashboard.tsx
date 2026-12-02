import {
  Calculator,
  FlaskConical,
  BookOpen,
  Languages,
  Globe,
  MoonStar,
  Cpu,
  Compass,
  ArrowLeft,
  Trophy,
  History,
} from 'lucide-react';
import { SUBJECTS } from '../data/subjects';
import type { QuizAttempt, StudentProfile, SubjectId, SubjectInfo } from '../types';
import { getAwardTitle } from '../utils/storage';
import { MulhimChat } from './MulhimChat';

interface HomeDashboardProps {
  student: StudentProfile;
  attempts: QuizAttempt[];
  onStartQuiz: (subject: SubjectInfo) => void;
  pendingMistakeAnalysis: QuizAttempt | null;
  onConsumePendingAnalysis: () => void;
}

const SUBJECT_ICONS: Record<SubjectId, typeof Calculator> = {
  math: Calculator,
  science: FlaskConical,
  arabic: BookOpen,
  english: Languages,
  social: Globe,
  islamic: MoonStar,
  it: Cpu,
  life: Compass,
};

export function HomeDashboard({
  student,
  attempts,
  onStartQuiz,
  pendingMistakeAnalysis,
  onConsumePendingAnalysis,
}: HomeDashboardProps) {
  const awardsCount = attempts.filter((a) => a.score >= 23).length;
  const bestScore = attempts.length > 0 ? Math.max(...attempts.map((a) => a.score)) : 0;

  const getSubjectBest = (subjectId: SubjectId) => {
    const subAttempts = attempts.filter((a) => a.subjectId === subjectId);
    if (subAttempts.length === 0) return null;
    return Math.max(...subAttempts.map((a) => a.score));
  };

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 space-y-10">
      {/* Prominent Welcome Banner */}
      <section className="rounded-2xl border border-slate-200 bg-[#0B1F3A] p-6 sm:p-8 text-white shadow-sm">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-col sm:flex-row sm:items-center gap-4">
            <div className="h-16 w-20 shrink-0 overflow-hidden rounded-xl border border-white/20 bg-white p-1.5">
              <img
                src="/assets/aistudio/image_f3c8f827_341f4b09.jpg"
                alt="شعار مدرسة أحمد بن النظر للتعليم الأساسي 5-10"
                className="h-full w-full object-contain"
              />
            </div>
            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-amber-300">
                منصة التحدي الذكية · مركز مصادر التعلم بمدرسة أحمد بن النظر
              </p>
              <h1 className="font-display text-xl sm:text-2xl lg:text-3xl font-extrabold leading-snug text-white">
                مرحباً بك يا {student.name} - المقيد بالصف {student.grade} / شعبة {student.section}
              </h1>
              <p className="text-sm text-slate-300">
                اختر المادة الدراسية لبدء تحدي 25 سؤالاً متجدداً، أو استشر مُلهم قبل دخول الاختبار.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-6 border-t border-white/15 pt-4 lg:border-t-0 lg:border-r lg:border-white/15 lg:pr-8 lg:pt-0 text-sm shrink-0">
            <div>
              <div className="text-xs text-slate-300">الاختبارات المنجزة</div>
              <div className="font-display text-2xl font-extrabold text-white tabular-nums">
                {attempts.length}
              </div>
            </div>
            <div className="h-8 w-px bg-white/15" aria-hidden="true" />
            <div>
              <div className="text-xs text-slate-300">أعلى نتيجة</div>
              <div className="font-display text-2xl font-extrabold text-amber-400 tabular-nums">
                {bestScore} / 25
              </div>
            </div>
            <div className="h-8 w-px bg-white/15" aria-hidden="true" />
            <div>
              <div className="text-xs text-slate-300">الجوائز المحققة</div>
              <div className="font-display text-2xl font-extrabold text-emerald-400 tabular-nums">
                {awardsCount}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Part 1: 8 Omani Curriculum Subjects */}
      <section id="subjects-section" aria-labelledby="subjects-heading" className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 id="subjects-heading" className="font-display text-2xl font-extrabold text-[#0B1F3A]">
              المواد الدراسية ({student.grade})
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              اضغط على أي مادة للانتقال الفوري إلى اختبارها التنافسي (10 أسئلة متوسطة صعبة + 15 سؤال قدرات عليا).
            </p>
          </div>
          <div className="text-xs font-medium text-slate-500">
            8 مواد دراسية · شرط الفوز 23 إجابة صحيحة من 25
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {SUBJECTS.map((subject) => {
            const Icon = SUBJECT_ICONS[subject.id];
            const subjectBest = getSubjectBest(subject.id);

            return (
              <button
                key={subject.id}
                type="button"
                onClick={() => onStartQuiz(subject)}
                className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 text-right shadow-xs hover:border-[#0B1F3A] hover:shadow-md transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B1F3A]"
              >
                <div>
                  <div className="flex items-center justify-between gap-3 mb-4">
                    <div
                      className="flex h-11 w-11 items-center justify-center rounded-xl text-white shrink-0"
                      style={{ backgroundColor: subject.accentHex }}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    {subjectBest !== null && (
                      <span className="text-xs font-semibold text-slate-600 tabular-nums">
                        أعلى درجة: {subjectBest}/25
                      </span>
                    )}
                  </div>

                  <h3 className="font-display text-lg font-bold text-[#0B1F3A] group-hover:text-amber-700 transition-colors">
                    {subject.name}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-slate-600 line-clamp-2">
                    {subject.shortDesc[student.grade]}
                  </p>
                </div>

                <div className="mt-5 pt-3.5 border-t border-slate-100 flex items-center justify-between text-xs font-semibold text-[#0B1F3A]">
                  <span>25 سؤالاً · 50 ثانية للسؤال</span>
                  <span className="inline-flex items-center gap-1 text-amber-700 group-hover:-translate-x-0.5 transition-transform">
                    <span>ابدأ التحدي</span>
                    <ArrowLeft className="h-3.5 w-3.5" />
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Part 2: Mulhim AI Assistant (Home Hub Only) */}
      <MulhimChat
        student={student}
        attempts={attempts}
        pendingMistakeAnalysis={pendingMistakeAnalysis}
        onConsumePendingAnalysis={onConsumePendingAnalysis}
      />

      {/* Attempt History & Earned Certificates */}
      {attempts.length > 0 && (
        <section id="history-section" aria-labelledby="history-heading" className="space-y-4">
          <div className="flex items-center gap-2">
            <History className="h-5 w-5 text-[#0B1F3A]" />
            <h2 id="history-heading" className="font-display text-xl font-bold text-[#0B1F3A]">
              سجل المحاولات والشهادات الموثقة
            </h2>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs">
            <table className="w-full text-right text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <tr>
                  <th className="px-4 py-3">المادة</th>
                  <th className="px-4 py-3">الصف</th>
                  <th className="px-4 py-3">الدرجة</th>
                  <th className="px-4 py-3">النتيجة والجائزة</th>
                  <th className="px-4 py-3">كود التحقق</th>
                  <th className="px-4 py-3">التاريخ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {attempts.slice(0, 10).map((att) => (
                  <tr key={att.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-semibold text-[#0B1F3A]">{att.subjectName}</td>
                    <td className="px-4 py-3 text-slate-600">{att.grade}</td>
                    <td className="px-4 py-3 font-bold tabular-nums text-[#0B1F3A]">
                      {att.score} / {att.total}
                    </td>
                    <td className="px-4 py-3 text-xs">
                      {att.awardTier ? (
                        <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700">
                          <Trophy className="h-3.5 w-3.5 text-amber-600 shrink-0" />
                          <span>{getAwardTitle(att.awardTier)}</span>
                        </span>
                      ) : (
                        <span className="text-slate-500">محاولة تدريبية (شرط الفوز 23 إجابة صحيحة)</span>
                      )}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs font-bold text-[#0B1F3A] tabular-nums">
                      {att.verificationCode ?? '—'}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500 tabular-nums">
                      {new Date(att.timestamp).toLocaleDateString('ar-OM')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </main>
  );
}
