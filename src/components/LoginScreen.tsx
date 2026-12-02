import { useState, type FormEvent } from 'react';
import { BookOpen, Clock3, Trophy, ArrowLeft, ShieldCheck } from 'lucide-react';
import { GRADES, SECTIONS } from '../data/subjects';
import type { GradeLevel, SectionName, StudentProfile } from '../types';

interface LoginScreenProps {
  initialProfile?: StudentProfile | null;
  onLogin: (profile: StudentProfile) => void;
}

export function LoginScreen({ initialProfile, onLogin }: LoginScreenProps) {
  const [name, setName] = useState(initialProfile?.name ?? '');
  const [grade, setGrade] = useState<GradeLevel | ''>(initialProfile?.grade ?? '');
  const [section, setSection] = useState<SectionName | ''>(initialProfile?.section ?? '');
  const [error, setError] = useState('');

  const trimmedName = name.trim();
  const isComplete = trimmedName.length >= 3 && grade !== '' && section !== '';

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (trimmedName.length < 3) {
      setError('يرجى إدخال الاسم الثلاثي للطالب بشكل كامل.');
      return;
    }
    if (!grade) {
      setError('يرجى اختيار الصف الدراسي.');
      return;
    }
    if (!section) {
      setError('يرجى اختيار الشعبة الدراسية.');
      return;
    }
    setError('');
    onLogin({
      name: trimmedName,
      grade,
      section,
    });
  };

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:py-12">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-stretch">
        {/* Right Column (RTL Start): Fast Login Form */}
        <section
          id="login-form"
          className="lg:col-span-5 flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm"
        >
          <div>
            <div className="flex items-center gap-4 mb-6">
              <div className="h-16 w-20 overflow-hidden rounded-xl border border-slate-200 bg-white p-1.5 shrink-0">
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
                <h1 className="font-display text-2xl font-extrabold text-[#0B1F3A]">
                  مركز مصادر التعلم بمدرسة أحمد بن النظر
                </h1>
              </div>
            </div>

            <p className="text-sm leading-relaxed text-slate-600 mb-6">
              أدخل بياناتك الدراسية للانضمام إلى{' '}
              <strong className="font-semibold text-[#0B1F3A]">منصة التحدي الذكية</strong>،
              واختبر قدراتك في 25 سؤالاً تنافسياً متجدداً مرتبطاً بالمنهج العُماني.
            </p>

            <form onSubmit={handleSubmit} className="space-y-5" noValidate>
              <div>
                <label
                  htmlFor="student-name"
                  className="block text-sm font-semibold text-[#0B1F3A] mb-1.5"
                >
                  الاسم الثلاثي للطالب <span className="text-red-600">*</span>
                </label>
                <input
                  id="student-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (error) setError('');
                  }}
                  placeholder="مثال: سالم بن محمد بن سعيد الحارثي"
                  className="w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0B1F3A] focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/30 transition-colors"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="student-grade"
                    className="block text-sm font-semibold text-[#0B1F3A] mb-1.5"
                  >
                    الصف الدراسي <span className="text-red-600">*</span>
                  </label>
                  <select
                    id="student-grade"
                    required
                    value={grade}
                    onChange={(e) => {
                      setGrade(e.target.value as GradeLevel | '');
                      if (error) setError('');
                    }}
                    className="w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-3 text-sm text-slate-900 focus:border-[#0B1F3A] focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/30 transition-colors"
                  >
                    <option value="">اختر الصف...</option>
                    {GRADES.map((g) => (
                      <option key={g} value={g}>
                        {g}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="student-section"
                    className="block text-sm font-semibold text-[#0B1F3A] mb-1.5"
                  >
                    الشعبة الدراسية <span className="text-red-600">*</span>
                  </label>
                  <select
                    id="student-section"
                    required
                    value={section}
                    onChange={(e) => {
                      setSection(e.target.value as SectionName | '');
                      if (error) setError('');
                    }}
                    className="w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-3 text-sm text-slate-900 focus:border-[#0B1F3A] focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/30 transition-colors"
                  >
                    <option value="">اختر الشعبة...</option>
                    {SECTIONS.map((sec) => (
                      <option key={sec} value={sec}>
                        {sec}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {error && (
                <p
                  role="alert"
                  className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
                >
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={!isComplete}
                className={`w-full inline-flex items-center justify-center gap-2 rounded-xl px-6 py-3.5 text-sm font-bold transition-all whitespace-nowrap ${
                  isComplete
                    ? 'bg-[#0B1F3A] text-white hover:bg-[#132B4D] shadow-sm cursor-pointer'
                    : 'bg-slate-200 text-slate-500 cursor-not-allowed'
                }`}
              >
                <span>دخول المنصة</span>
                <ArrowLeft className="h-4 w-4" />
              </button>
            </form>
          </div>

          <div className="mt-6 pt-5 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>الصفوف المستهدفة: 5 – 10</span>
            <span className="inline-flex items-center gap-1.5 text-[#0B1F3A] font-medium">
              <ShieldCheck className="h-4 w-4 text-emerald-700" />
              <span>دخول سريع ومباشر</span>
            </span>
          </div>
        </section>

        {/* Left Column (RTL End): Architectural Showcase & Challenge Rules */}
        <section className="lg:col-span-7 flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-[#0B1F3A] text-white shadow-sm">
          <div className="relative aspect-[4/3] sm:aspect-[16/10] lg:aspect-auto lg:min-h-[380px] lg:flex-1 overflow-hidden bg-[#132B4D]">
            <img
              src="/assets/aistudio/image_40b822cc_6b010ff8.jpg"
              alt="مركز مصادر التعلم في مدرسة أحمد بن النظر بسلطنة عُمان"
              className="h-full w-full object-cover object-center"
              onError={(e) => {
                e.currentTarget.style.display = 'none';
              }}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0B1F3A] via-[#0B1F3A]/45 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 p-6 sm:p-8">
              <p className="text-xs font-semibold text-amber-300 mb-2">
                تحدي المتميزين · مركز مصادر التعلم بمدرسة أحمد بن النظر
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold leading-snug text-white">
                تحدَّ قدراتك الأكاديمية وارتقِ إلى منصة التتويج
              </h2>
            </div>
          </div>

          <div className="grid grid-cols-1 divide-y divide-white/10 sm:grid-cols-3 sm:divide-y-0 sm:divide-x sm:divide-x-reverse bg-[#0B1F3A]">
            <div className="p-5 sm:p-6">
              <div className="flex items-center gap-2 text-amber-400 mb-2">
                <BookOpen className="h-4 w-4 shrink-0" />
                <span className="text-xs font-bold">25 سؤالاً متجدداً</span>
              </div>
              <p className="text-xs leading-relaxed text-slate-300">
                أسئلة متدرجة من المتوسط الصعب إلى القدرات العليا المتخصصة في جميع المواد الثماني.
              </p>
            </div>

            <div className="p-5 sm:p-6">
              <div className="flex items-center gap-2 text-amber-400 mb-2">
                <Clock3 className="h-4 w-4 shrink-0" />
                <span className="text-xs font-bold">50 ثانية لكل سؤال</span>
              </div>
              <p className="text-xs leading-relaxed text-slate-300">
                مؤقت تنازلي 50 ثانية لكل سؤال مع تصحيح فوري يوضح الإجابة الصحيحة لحظياً.
              </p>
            </div>

            <div className="p-5 sm:p-6">
              <div className="flex items-center gap-2 text-amber-400 mb-2">
                <Trophy className="h-4 w-4 shrink-0" />
                <span className="text-xs font-bold">شرط الفوز: 23 إجابة صحيحة</span>
              </div>
              <p className="text-xs leading-relaxed text-slate-300">
                عند الإجابة عن 23 سؤالاً صحيحاً فأكثر تربح جائزة من مركز مصادر التعلم مع شهادة موثقة بكود تحقق.
              </p>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
