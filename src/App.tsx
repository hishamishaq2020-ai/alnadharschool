import { useState } from 'react';
import { SUBJECT_MAP } from './data/subjects';
import type { QuizAttempt, StudentProfile, SubjectInfo } from './types';
import {
  clearStudentProfile,
  loadAttempts,
  loadStudentProfile,
  saveAttempt,
  saveStudentProfile,
} from './utils/storage';
import { TopBar } from './components/TopBar';
import { LoginScreen } from './components/LoginScreen';
import { HomeDashboard } from './components/HomeDashboard';
import { QuizEngine } from './components/QuizEngine';
import { ResultScreen } from './components/ResultScreen';
import { ReviewAnswersScreen } from './components/ReviewAnswersScreen';

type AppView = 'login' | 'home' | 'quiz' | 'result' | 'review';

export default function App() {
  const [student, setStudent] = useState<StudentProfile | null>(() => loadStudentProfile());
  const [view, setView] = useState<AppView>(() => (loadStudentProfile() ? 'home' : 'login'));
  const [attempts, setAttempts] = useState<QuizAttempt[]>(() => loadAttempts());
  const [activeSubject, setActiveSubject] = useState<SubjectInfo | null>(null);
  const [quizRunKey, setQuizRunKey] = useState(1);
  const [latestAttempt, setLatestAttempt] = useState<QuizAttempt | null>(null);
  const [pendingMistakeAnalysis, setPendingMistakeAnalysis] = useState<QuizAttempt | null>(null);

  const handleLogin = (profile: StudentProfile) => {
    saveStudentProfile(profile);
    setStudent(profile);
    setView('home');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLogout = () => {
    clearStudentProfile();
    setStudent(null);
    setActiveSubject(null);
    setLatestAttempt(null);
    setView('login');
  };

  const handleStartQuiz = (subject: SubjectInfo) => {
    setActiveSubject(subject);
    setQuizRunKey((prev) => prev + 1);
    setView('quiz');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleQuizComplete = (attempt: QuizAttempt) => {
    const updated = saveAttempt(attempt);
    setAttempts(updated);
    setLatestAttempt(attempt);
    setView('result');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleRetryQuiz = () => {
    if (activeSubject) {
      setQuizRunKey((prev) => prev + 1);
      setView('quiz');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (latestAttempt) {
      const sub = SUBJECT_MAP[latestAttempt.subjectId];
      if (sub) {
        setActiveSubject(sub);
        setQuizRunKey((prev) => prev + 1);
        setView('quiz');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    }
  };

  const handleAskMulhim = (attempt: QuizAttempt) => {
    setPendingMistakeAnalysis(attempt);
    setView('home');
    window.setTimeout(() => {
      const el = document.getElementById('mulhim-section');
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 120);
  };

  const handleNavigateSection = (sectionId: string) => {
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <TopBar
        mode={view}
        onLogout={handleLogout}
        onExitQuiz={() => {
          setView('home');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onNavigateSection={handleNavigateSection}
      />

      <div className="flex-1">
        {view === 'login' && (
          <LoginScreen initialProfile={student} onLogin={handleLogin} />
        )}

        {view === 'home' && student && (
          <HomeDashboard
            student={student}
            attempts={attempts}
            onStartQuiz={handleStartQuiz}
            pendingMistakeAnalysis={pendingMistakeAnalysis}
            onConsumePendingAnalysis={() => setPendingMistakeAnalysis(null)}
          />
        )}

        {view === 'quiz' && student && activeSubject && (
          <QuizEngine
            student={student}
            subject={activeSubject}
            runKey={quizRunKey}
            onComplete={handleQuizComplete}
            onCancel={() => setView('home')}
          />
        )}

        {view === 'result' && student && latestAttempt && (
          <ResultScreen
            student={student}
            attempt={latestAttempt}
            onReviewAnswers={() => {
              setView('review');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onRetryQuiz={handleRetryQuiz}
            onAskMulhim={handleAskMulhim}
            onBackHome={() => {
              setView('home');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {view === 'review' && student && latestAttempt && (
          <ReviewAnswersScreen
            student={student}
            attempt={latestAttempt}
            onBackToResult={() => {
              setView('result');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onRetryQuiz={handleRetryQuiz}
            onAskMulhim={handleAskMulhim}
          />
        )}
      </div>

      <footer className="no-print border-t border-slate-200 bg-white py-5 text-center text-xs text-slate-500">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>منصة التحدي الذكية · مركز مصادر التعلم بمدرسة أحمد بن النظر</span>
          <span>سلطنة عُمان · الصفوف (5 – 10)</span>
        </div>
      </footer>
    </div>
  );
}
