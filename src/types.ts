export type GradeLevel =
  | 'الصف الخامس'
  | 'الصف السادس'
  | 'الصف السابع'
  | 'الصف الثامن'
  | 'الصف التاسع'
  | 'الصف العاشر';

export type SectionName = '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9';

export type SubjectId =
  | 'math'
  | 'science'
  | 'arabic'
  | 'english'
  | 'social'
  | 'islamic'
  | 'it'
  | 'life';

export type QuestionDifficulty = 'medium_hard' | 'very_hard';

export interface StudentProfile {
  name: string;
  grade: GradeLevel;
  section: SectionName;
}

export interface SubjectInfo {
  id: SubjectId;
  name: string;
  shortDesc: Record<GradeLevel, string>;
  topics: Record<GradeLevel, string[]>;
  accentHex: string;
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: [string, string, string, string];
  correctIndex: number;
  difficulty: QuestionDifficulty;
  topic: string;
  explanation: string;
}

export interface WrongAnswerRecord {
  question: string;
  options: [string, string, string, string];
  selectedIndex: number | null;
  correctIndex: number;
  topic: string;
  explanation: string;
}

export interface QuestionReviewRecord {
  question: string;
  options: [string, string, string, string];
  selectedIndex: number | null;
  correctIndex: number;
  difficulty: QuestionDifficulty;
  topic: string;
  explanation: string;
}

export interface QuizAttempt {
  id: string;
  subjectId: SubjectId;
  subjectName: string;
  grade: GradeLevel;
  score: number;
  total: number;
  timestamp: number;
  source: 'gemini' | 'offline_bank';
  awardTier: 'gold' | 'silver' | 'bronze' | null;
  verificationCode: string | null;
  wrongAnswers: WrongAnswerRecord[];
  allReviews?: QuestionReviewRecord[];
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: number;
}
