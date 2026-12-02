import type { QuizAttempt, StudentProfile, SubjectId } from '../types';
import { GRADES } from '../data/subjects';

const STUDENT_KEY = 'abn_lrc_student_v1';
const ATTEMPTS_KEY = 'abn_lrc_attempts_v1';
const STEMS_KEY = 'abn_lrc_asked_stems_v1';

export function loadStudentProfile(): StudentProfile | null {
  try {
    const raw = localStorage.getItem(STUDENT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StudentProfile;
    if (
      parsed &&
      parsed.name &&
      parsed.grade &&
      GRADES.includes(parsed.grade) &&
      parsed.section
    ) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export function saveStudentProfile(profile: StudentProfile): void {
  try {
    localStorage.setItem(STUDENT_KEY, JSON.stringify(profile));
  } catch {
    // Ignore storage quota errors
  }
}

export function clearStudentProfile(): void {
  try {
    localStorage.removeItem(STUDENT_KEY);
  } catch {
    // Ignore
  }
}

export function loadAttempts(): QuizAttempt[] {
  try {
    const raw = localStorage.getItem(ATTEMPTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveAttempt(attempt: QuizAttempt): QuizAttempt[] {
  const existing = loadAttempts();
  const updated = [attempt, ...existing].slice(0, 50);
  try {
    localStorage.setItem(ATTEMPTS_KEY, JSON.stringify(updated));
  } catch {
    // Ignore
  }
  return updated;
}

export function loadAskedStems(subjectId: SubjectId): string[] {
  try {
    const raw = localStorage.getItem(STEMS_KEY);
    if (!raw) return [];
    const map = JSON.parse(raw) as Record<string, string[]>;
    return Array.isArray(map[subjectId]) ? map[subjectId] : [];
  } catch {
    return [];
  }
}

export function recordAskedStems(subjectId: SubjectId, stems: string[]): void {
  try {
    const raw = localStorage.getItem(STEMS_KEY);
    const map = raw ? (JSON.parse(raw) as Record<string, string[]>) : {};
    const prev = Array.isArray(map[subjectId]) ? map[subjectId] : [];
    const merged = Array.from(new Set([...prev, ...stems])).slice(-120);
    map[subjectId] = merged;
    localStorage.setItem(STEMS_KEY, JSON.stringify(map));
  } catch {
    // Ignore
  }
}

export function generateVerificationCode(): string {
  const digits = Math.floor(1000 + Math.random() * 9000);
  return `ABN-${digits}`;
}

export function getAwardTier(score: number): 'gold' | 'silver' | 'bronze' | null {
  if (score >= 25) return 'gold';
  if (score === 24) return 'silver';
  if (score === 23) return 'bronze';
  return null;
}

export function getAwardTitle(tier: 'gold' | 'silver' | 'bronze' | null): string {
  switch (tier) {
    case 'gold':
      return 'الجائزة الكبرى الذهبية (بطل المعرفة) من مركز مصادر التعلم';
    case 'silver':
      return 'جائزة التفوق الفضية من مركز مصادر التعلم';
    case 'bronze':
      return 'جائزة التميز البرونزية من مركز مصادر التعلم';
    default:
      return '';
  }
}

export function buildHistorySummaryForMulhim(attempts: QuizAttempt[]): string {
  if (attempts.length === 0) {
    return 'لم يجرِ الطالب أي اختبار حتى الآن.';
  }

  const lines = attempts.slice(0, 8).map((a, idx) => {
    const weakTopics = Array.from(new Set(a.wrongAnswers.map((w) => w.topic))).slice(0, 5);
    const dateStr = new Date(a.timestamp).toLocaleDateString('ar-OM');
    return `${idx + 1}. مادة ${a.subjectName} (${a.grade}) — الدرجة: ${a.score}/${a.total} بتاريخ ${dateStr}${
      weakTopics.length > 0 ? ` — محاور تحتاج تعزيزاً: ${weakTopics.join('، ')}` : ' — أداء متميز دون أخطاء!'
    }`;
  });

  return lines.join('\n');
}
