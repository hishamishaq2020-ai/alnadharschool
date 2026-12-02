import { Award, LogOut, ArrowRight } from 'lucide-react';

interface TopBarProps {
  mode: 'login' | 'home' | 'quiz' | 'result' | 'review';
  onLogout?: () => void;
  onExitQuiz?: () => void;
  onNavigateSection?: (sectionId: string) => void;
}

export function TopBar({ mode, onLogout, onExitQuiz, onNavigateSection }: TopBarProps) {
  return (
    <header className="no-print sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-4 py-2.5 sm:px-6">
        {/* Zone 1: Brand Wordmark with Official School Logo */}
        <div className="flex items-center gap-3 shrink-0">
          <div className="relative h-11 w-14 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-white p-0.5">
            <img
              src="/assets/aistudio/image_f3c8f827_341f4b09.jpg"
              alt="شعار مدرسة أحمد بن النظر للتعليم الأساسي 5-10"
              className="h-full w-full object-contain"
              onError={(e) => {
                e.currentTarget.style.display = 'none';
              }}
            />
            <Award className="pointer-events-none absolute inset-0 m-auto h-5 w-5 text-emerald-700 -z-10" />
          </div>
          <span className="font-display text-lg font-extrabold tracking-tight text-[#0B1F3A] whitespace-nowrap shrink-0">
            منصة التحدي الذكية
          </span>
        </div>

        {/* Zone 2: Clean Single-Line Nav Links */}
        {mode === 'home' && onNavigateSection && (
          <nav
            aria-label="التنقل الرئيسي"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
          >
            <button
              type="button"
              onClick={() => onNavigateSection('subjects-section')}
              className="hover:text-[#0B1F3A] hover:underline underline-offset-8 decoration-amber-500 decoration-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              المواد الدراسية
            </button>
            <button
              type="button"
              onClick={() => onNavigateSection('mulhim-section')}
              className="hover:text-[#0B1F3A] hover:underline underline-offset-8 decoration-amber-500 decoration-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              المساعد مُلهم
            </button>
            <button
              type="button"
              onClick={() => onNavigateSection('history-section')}
              className="hover:text-[#0B1F3A] hover:underline underline-offset-8 decoration-amber-500 decoration-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              سجل المحاولات
            </button>
          </nav>
        )}

        {mode === 'login' && (
          <nav
            aria-label="معلومات المنصة"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
          >
            <span className="whitespace-nowrap shrink-0">مدرسة أحمد بن النظر (5-10)</span>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span className="whitespace-nowrap shrink-0">مركز مصادر التعلم</span>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span className="whitespace-nowrap shrink-0">سلطنة عُمان</span>
          </nav>
        )}

        {mode === 'quiz' && (
          <div className="hidden sm:flex items-center gap-2 text-xs font-medium text-slate-500 whitespace-nowrap shrink-0">
            <span>اختبار تنافسي مباشر</span>
            <span aria-hidden="true">·</span>
            <span>المساعد الذكي مغلق لضمان النزاهة</span>
          </div>
        )}

        {mode === 'result' && (
          <div className="hidden sm:flex items-center gap-2 text-xs font-medium text-slate-500 whitespace-nowrap shrink-0">
            <span>النتيجة النهائية</span>
            <span aria-hidden="true">·</span>
            <span>مركز مصادر التعلم</span>
          </div>
        )}

        {mode === 'review' && (
          <div className="hidden sm:flex items-center gap-2 text-xs font-medium text-slate-500 whitespace-nowrap shrink-0">
            <span>مراجعة الإجابات</span>
            <span aria-hidden="true">·</span>
            <span>طريقة الحل بالتفصيل</span>
          </div>
        )}

        {/* Zone 3: Single Primary Action */}
        <div className="flex items-center shrink-0">
          {mode === 'home' && onLogout && (
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-[#0B1F3A] hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B1F3A]"
            >
              <LogOut className="h-4 w-4" />
              <span>تغيير الطالب</span>
            </button>
          )}

          {(mode === 'quiz' || mode === 'result' || mode === 'review') && onExitQuiz && (
            <button
              type="button"
              onClick={onExitQuiz}
              className="inline-flex items-center gap-2 rounded-lg bg-[#0B1F3A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#132B4D] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500"
            >
              <ArrowRight className="h-4 w-4" />
              <span>العودة للرئيسية</span>
            </button>
          )}

          {mode === 'login' && (
            <a
              href="#login-form"
              className="inline-flex items-center rounded-lg bg-[#0B1F3A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#132B4D] transition-colors whitespace-nowrap shrink-0"
            >
              تسجيل الدخول
            </a>
          )}
        </div>
      </div>
    </header>
  );
}
