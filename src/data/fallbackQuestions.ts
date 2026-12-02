import type { GradeLevel, QuizQuestion, SubjectId } from '../types';
import { MATH_BANK, SCIENCE_BANK } from './bank/mathScienceBank';
import { ARABIC_BANK, ENGLISH_BANK } from './bank/languagesBank';
import { SOCIAL_BANK, ISLAMIC_BANK } from './bank/humanitiesBank';
import { IT_BANK, LIFE_BANK } from './bank/techLifeBank';
import {
  JUNIOR_ARABIC_BANK,
  JUNIOR_ENGLISH_BANK,
  JUNIOR_MATH_BANK,
  JUNIOR_SCIENCE_BANK,
} from './bank/juniorStemLangBank';
import {
  JUNIOR_ISLAMIC_BANK,
  JUNIOR_IT_BANK,
  JUNIOR_LIFE_BANK,
  JUNIOR_SOCIAL_BANK,
} from './bank/juniorHumanitiesTechBank';

const SENIOR_BANK_BY_SUBJECT: Record<SubjectId, Omit<QuizQuestion, 'id'>[]> = {
  math: MATH_BANK,
  science: SCIENCE_BANK,
  arabic: ARABIC_BANK,
  english: ENGLISH_BANK,
  social: SOCIAL_BANK,
  islamic: ISLAMIC_BANK,
  it: IT_BANK,
  life: LIFE_BANK,
};

const JUNIOR_BANK_BY_SUBJECT: Record<SubjectId, Omit<QuizQuestion, 'id'>[]> = {
  math: JUNIOR_MATH_BANK,
  science: JUNIOR_SCIENCE_BANK,
  arabic: JUNIOR_ARABIC_BANK,
  english: JUNIOR_ENGLISH_BANK,
  social: JUNIOR_SOCIAL_BANK,
  islamic: JUNIOR_ISLAMIC_BANK,
  it: JUNIOR_IT_BANK,
  life: JUNIOR_LIFE_BANK,
};

const JUNIOR_GRADES: ReadonlySet<GradeLevel> = new Set([
  'الصف الخامس',
  'الصف السادس',
  'الصف السابع',
]);

function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function shuffleQuestionOptions(item: Omit<QuizQuestion, 'id'>, index: number): QuizQuestion {
  const indexedOptions = item.options.map((text, idx) => ({
    text,
    isCorrect: idx === item.correctIndex,
  }));
  const shuffled = shuffleArray(indexedOptions);
  const newCorrectIndex = shuffled.findIndex((o) => o.isCorrect);

  return {
    id: `fb_${Date.now()}_${index}_${Math.random().toString(36).slice(2, 6)}`,
    question: item.question,
    options: [shuffled[0].text, shuffled[1].text, shuffled[2].text, shuffled[3].text],
    correctIndex: newCorrectIndex >= 0 ? newCorrectIndex : 0,
    difficulty: item.difficulty,
    topic: item.topic,
    explanation: item.explanation,
  };
}

export function buildFallbackQuiz(
  subjectId: SubjectId,
  grade: GradeLevel,
  previousStems: string[]
): QuizQuestion[] {
  const bankMap = JUNIOR_GRADES.has(grade) ? JUNIOR_BANK_BY_SUBJECT : SENIOR_BANK_BY_SUBJECT;
  const fullBank = bankMap[subjectId] || SENIOR_BANK_BY_SUBJECT[subjectId] || MATH_BANK;
  const recentSet = new Set(previousStems.slice(-15));

  const mediumPool = fullBank.filter((q) => q.difficulty === 'medium_hard');
  const hardPool = fullBank.filter((q) => q.difficulty === 'very_hard');

  const pickTier = (pool: Omit<QuizQuestion, 'id'>[], needed: number) => {
    const unseen = shuffleArray(pool.filter((q) => !recentSet.has(q.question)));
    const seen = shuffleArray(pool.filter((q) => recentSet.has(q.question)));
    return [...unseen, ...seen].slice(0, needed);
  };

  const selectedMedium = pickTier(mediumPool, 10).map((q) => ({
    ...q,
    difficulty: 'medium_hard' as const,
  }));
  const selectedHard = pickTier(hardPool, 15).map((q) => ({
    ...q,
    difficulty: 'very_hard' as const,
  }));

  const combined = [...selectedMedium, ...selectedHard];
  return combined.map((q, idx) => shuffleQuestionOptions(q, idx));
}
