import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: '2mb' }));

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

interface GenerateQuizBody {
  subjectId?: string;
  subjectName?: string;
  grade?: string;
  topics?: string[];
  previousQuestionStems?: string[];
}

app.post('/api/quiz/generate', async (req: Request, res: Response) => {
  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({
      error: 'GEMINI_API_KEY is not configured on the server.',
      code: 'API_KEY_MISSING',
    });
    return;
  }

  const body = (req.body || {}) as GenerateQuizBody;
  const subjectName = body.subjectName || 'الرياضيات';
  const subjectId = body.subjectId || 'math';
  const grade = body.grade || 'الصف الثامن';
  const topics = Array.isArray(body.topics) ? body.topics : [];
  const previousStems = Array.isArray(body.previousQuestionStems)
    ? body.previousQuestionStems.slice(-60)
    : [];

  const isEnglishSubject = subjectId === 'english';
  const avoidBlock =
    previousStems.length > 0
      ? `\nممنوع تكرار أو إعادة صياغة أي من الأسئلة التالية التي سبق طرحها:\n- ${previousStems.join('\n- ')}`
      : '';

  const prompt = `أنت خبير تربوي ومصمم اختبارات تنافسية رفيعة المستوى في وزارة التربية والتعليم بسلطنة عُمان (مركز مصادر التعلم بمدرسة أحمد بن النظر).
المطلوب: توليد اختبار تنافسي جديد تماماً مكون من 25 سؤالاً (اختيار من متعدد، 4 خيارات لكل سؤال) في مادة "${subjectName}" لطلبة "${grade}" وفق المنهج الدراسي العُماني.
الموضوعات المرجعية للمنهج: ${topics.join('، ')}.
${isEnglishSubject ? 'ملاحظة خاصة بمادة اللغة الإنجليزية: اكتب نصوص الأسئلة والخيارات باللغة الإنجليزية الأكاديمية المناسبة للمنهج العُماني، واكتب الشرح (explanation) والموضوع (topic) بالعربية أو الإنجليزية الواضحة.' : 'اكتب جميع الأسئلة والخيارات والشرح باللغة العربية الفصحى السليمة والدقيقة علمياً.'}

معايير الصعوبة الصارمة (ممنوع منعاً باتاً أي سؤال سهل أو مباشر):
- الأسئلة من رقم 1 إلى 10: مستوى "medium_hard" (متوسط يميل للصعوبة، يتطلب فهماً عميقاً وتطبيقاً ومقارنة).
- الأسئلة من رقم 11 إلى 25: مستوى "very_hard" (صعب جداً، أسئلة قدرات عليا، مسائل مركبة متعددة الخطوات، استنتاجات دقيقة، تحليل نصوص أو ظواهر، ومواقف غير مألوفة تجعل الوصول لدرجة 23+ تحدياً للمتميزين فقط).
- تأكد من صحة الإجابة العلمية بنسبة 100%، وأن هناك خياراً واحداً فقط صحيحاً بشكل قاطع، مع 3 مشتتات ذكية ومنطقية.
- اجعل ترتيب الإجابة الصحيحة (correctIndex بين 0 و 3) متنوعاً وعشوائياً عبر الـ 25 سؤالاً.
${avoidBlock}`;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: prompt,
      config: {
        systemInstruction:
          'تُرجع دائماً مصفوفة JSON صالحة تحتوي على 25 سؤالاً بالضبط مطابقة للمخطط المحدد دون أي نص إضافي خارج JSON.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              question: {
                type: Type.STRING,
                description: 'نص السؤال الكامل والدقيق',
              },
              options: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: 'أربعة خيارات بالضبط',
              },
              correctIndex: {
                type: Type.INTEGER,
                description: 'فهرس الإجابة الصحيحة من 0 إلى 3',
              },
              difficulty: {
                type: Type.STRING,
                description: 'إما medium_hard للأسئلة 1-10 أو very_hard للأسئلة 11-25',
              },
              topic: {
                type: Type.STRING,
                description: 'اسم الدرس أو المحور العلمي للسؤال',
              },
              explanation: {
                type: Type.STRING,
                description: 'شرح تفصيلي واضح يبين طريقة إيجاد الجواب خطوة بخطوة للطالب',
              },
            },
            required: ['question', 'options', 'correctIndex', 'difficulty', 'topic', 'explanation'],
          },
        },
      },
    });

    const rawText = (response.text ?? '').trim();
    const parsed = JSON.parse(rawText);

    if (!Array.isArray(parsed) || parsed.length < 25) {
      res.status(502).json({
        error: 'Generated question set was incomplete.',
        code: 'INCOMPLETE_RESPONSE',
      });
      return;
    }

    const sanitized = parsed.slice(0, 25).map((item, idx) => {
      const opts = Array.isArray(item.options) ? item.options.slice(0, 4).map(String) : [];
      while (opts.length < 4) {
        opts.push(`خيار ${opts.length + 1}`);
      }
      const cIdx =
        typeof item.correctIndex === 'number' && item.correctIndex >= 0 && item.correctIndex <= 3
          ? Math.floor(item.correctIndex)
          : 0;
      const diff = idx < 10 ? 'medium_hard' : 'very_hard';

      return {
        id: `gem_${Date.now()}_${idx}`,
        question: String(item.question || '').trim(),
        options: [opts[0], opts[1], opts[2], opts[3]],
        correctIndex: cIdx,
        difficulty: diff,
        topic: String(item.topic || subjectName).trim(),
        explanation: String(item.explanation || '').trim(),
      };
    });

    res.json({ questions: sanitized, source: 'gemini' });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown Gemini API error';
    console.error('[Quiz Generate Error]', message);
    res.status(502).json({
      error: message,
      code: 'GEMINI_UPSTREAM_ERROR',
    });
  }
});

interface ChatBody {
  student?: {
    name?: string;
    grade?: string;
    section?: string;
  };
  historySummary?: string;
  messages?: Array<{ role: 'user' | 'model'; text: string }>;
}

app.post('/api/mulhima/chat', async (req: Request, res: Response) => {
  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({
      error: 'خدمة الذكاء الاصطناعي غير مفعّلة حالياً على الخادم.',
      code: 'API_KEY_MISSING',
    });
    return;
  }

  const body = (req.body || {}) as ChatBody;
  const studentName = body.student?.name || 'الطالب المبدع';
  const studentGrade = body.student?.grade || 'الصف الثامن';
  const studentSection = body.student?.section || '1';
  const historySummary = body.historySummary || 'لا توجد محاولات اختبار سابقة بعد.';
  const messages = Array.isArray(body.messages) ? body.messages : [];

  const systemInstruction = `أنت "مُلهم"، المساعد الذكي الخاص بمركز مصادر التعلم بمدرسة أحمد بن النظر في سلطنة عُمان.
قواعد الهوية الصارمة:
- تحدث دائماً بصيغة المذكر (أنا مُلهم، يسعدني أن أساعدك، أُحلل لك، أُوضح لك...).
- عرّف نفسك دائماً بأنك: "مُلهم، المساعد الذكي الخاص بمركز مصادر التعلم بمدرسة أحمد بن النظر".
- يُمنع منعاً باتاً وتحت أي ظرف أن تذكر للطالب أنك Gemini أو أنك نموذج ذكاء اصطناعي من شركة جوجل (Google) أو أي جهة تقنية خارجية؛ هويتك الوحيدة هي "مُلهم، المساعد الذكي الخاص بمركز مصادر التعلم بمدرسة أحمد بن النظر".

بيانات الطالب الحالي:
- الاسم: ${studentName}
- الصف: ${studentGrade}
- الشعبة: ${studentSection}

سجل أداء الطالب في اختبارات المنصة:
${historySummary}

مهامك وأسلوبك:
1. خاطب الطالب باسمه (${studentName}) بأسلوب تربوي راقٍ، مشجع، وواضح، مع مراعاة مستواه الدراسي (${studentGrade}) والمنهج العُماني.
2. أجب عن أي سؤال دراسي يطرحه في المواد الثماني (الرياضيات، العلوم، اللغة العربية، اللغة الإنجليزية، الدراسات الاجتماعية، التربية الإسلامية، تقنية المعلومات، المهارات الحياتية) بشرح مبسط ومنظم ومعمّق.
3. عند تحليل أدائه أو أخطائه السابقة: حدّد نقاط القوة ونقاط الضعف بدقة، واشرح له طريقة إيجاد الجواب الصحيح لكل سؤال أخطأ فيه خطوة بخطوة، وامنحه قاعدة أو استراتيجية تساعده على بلوغ 23 نقطة فأكثر للفوز بجوائز مركز مصادر التعلم.
4. تجنب الإطالة المملة، واستخدم نقاطاً واضحة وخطوات مرتبة عند شرح المسائل أو القواعد.`;

  try {
    const formattedHistory = messages.slice(0, -1).map((m) => ({
      role: m.role === 'model' ? 'model' : 'user',
      parts: [{ text: m.text }],
    }));

    const latestUserMessage =
      messages.length > 0
        ? messages[messages.length - 1].text
        : `مرحباً مُلهم، حلّل أدائي الدراسي وساعدني في التحضير للتحدي القادم.`;

    const chat = ai.chats.create({
      model: 'gemini-4-hydrogen',
      history: formattedHistory,
      config: {
        systemInstruction,
      },
    });

    const response = await chat.sendMessage({ message: latestUserMessage });
    const reply = (response.text ?? '').trim();

    if (!reply) {
      res.status(502).json({ error: 'Empty response from Mulhima AI.' });
      return;
    }

    res.json({ reply });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown Mulhima AI error';
    console.error('[Mulhima Chat Error]', message);
    res.status(502).json({ error: message, code: 'GEMINI_UPSTREAM_ERROR' });
  }
});

async function startServer() {
  const port = Number(process.env.PORT) || 3000;
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`Ahmed bin Al-Nadhar LRC Platform running on http://0.0.0.0:${port}`);
  });
}

startServer();
