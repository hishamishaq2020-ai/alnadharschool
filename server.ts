import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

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

const GEMINI_TEXT_MODELS = ['gemini-4-hydrogen', 'gemini-3.1-flash-lite'] as const;
const modelCooldownUntil = new Map<string, number>();

function isDailyQuotaError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return (
    msg.includes('429') &&
    (msg.includes('PerDay') || msg.includes('per day') || msg.includes('RESOURCE_EXHAUSTED'))
  );
}

function isTransientGeminiError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return (
    msg.includes('503') ||
    msg.includes('429') ||
    msg.includes('UNAVAILABLE') ||
    msg.includes('RESOURCE_EXHAUSTED') ||
    msg.includes('high demand') ||
    msg.includes('overloaded') ||
    msg.includes('ECONNRESET') ||
    msg.includes('ETIMEDOUT') ||
    msg.includes('fetch failed')
  );
}

async function callWithGeminiFallback<T>(fn: (model: string) => Promise<T>): Promise<T> {
  const errors: Array<{ model: string; attempt: number; message: string }> = [];
  let lastErr: unknown;
  const now = Date.now();

  for (const model of GEMINI_TEXT_MODELS) {
    const cooldownUntil = modelCooldownUntil.get(model) ?? 0;
    if (cooldownUntil > now) {
      continue;
    }

    const maxAttempts = model === 'gemini-3.1-flash-lite' ? 3 : 2;
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      try {
        return await fn(model);
      } catch (err: unknown) {
        lastErr = err;
        const msg = err instanceof Error ? err.message : String(err);
        errors.push({ model, attempt: attempt + 1, message: msg });
        console.warn(`[Gemini ${model} attempt ${attempt + 1}]`, msg);

        if (isDailyQuotaError(err)) {
          // Skip immediately to fallback model instead of retrying a daily-exhausted model
          modelCooldownUntil.set(model, Date.now() + 60_000);
          break;
        }
        if (!isTransientGeminiError(err)) {
          throw err;
        }
        if (attempt + 1 < maxAttempts) {
          await new Promise((resolve) => setTimeout(resolve, 450 * (attempt + 1)));
        }
      }
    }
  }

  // If all models were in cooldown, try gemini-3.1-flash-lite once as a last resort
  if (errors.length === 0) {
    return await fn('gemini-3.1-flash-lite');
  }

  const lastMessage = lastErr instanceof Error ? lastErr.message : '';
  const summary = errors.map((e) => `${e.model}#${e.attempt}: ${e.message}`).join(' | ');
  throw new Error(lastMessage || summary || 'Gemini unavailable');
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

  const officialCurriculumNoteMap: Record<string, string> = {
    math: 'سلسلة كامبردج للرياضيات المعتمدة من وزارة التربية والتعليم في سلطنة عُمان',
    science: 'سلسلة كامبردج للعلوم المعتمدة من وزارة التربية والتعليم في سلطنة عُمان',
    arabic: 'منهج اللغة العربية (لغتي الجميلة) المعتمد من وزارة التربية والتعليم في سلطنة عُمان',
    english: 'منهج اللغة الإنجليزية المعتمد من وزارة التربية والتعليم في سلطنة عُمان (English for Me / Team Together Oman)',
    social: 'منهج الدراسات الاجتماعية المعتمد من وزارة التربية والتعليم في سلطنة عُمان (تاريخ وجغرافيا عُمان والحضارة الإسلامية)',
    islamic: 'منهج التربية الإسلامية (ديني قيمي) المعتمد من وزارة التربية والتعليم في سلطنة عُمان',
    it: 'منهج تقنية المعلومات المعتمد من وزارة التربية والتعليم في سلطنة عُمان',
    life: 'منهج المهارات الحياتية المعتمد من وزارة التربية والتعليم في سلطنة عُمان',
  };
  const curriculumRef = officialCurriculumNoteMap[subjectId] || 'منهج وزارة التربية والتعليم بسلطنة عُمان';

  const prompt = `أنت خبير تربوي ومصمم اختبارات تنافسية رفيعة المستوى في وزارة التربية والتعليم بسلطنة عُمان (مركز مصادر التعلم بمدرسة أحمد بن النظر).
المطلوب: توليد اختبار تنافسي جديد تماماً مكون من 25 سؤالاً (اختيار من متعدد، 4 خيارات لكل سؤال) في مادة "${subjectName}" لطلبة "${grade}" حصراً وفق المنهج الرسمي لوزارة التربية والتعليم في سلطنة عُمان (${curriculumRef}).
الموضوعات والوحدات المرجعية الرسمية للصف (${grade}): ${topics.join('، ')}.
${isEnglishSubject ? 'ملاحظة خاصة بمادة اللغة الإنجليزية: اكتب نصوص الأسئلة والخيارات باللغة الإنجليزية الأكاديمية المناسبة للمنهج العُماني، واكتب الشرح (explanation) والموضوع (topic) بالعربية أو الإنجليزية الواضحة.' : 'اكتب جميع الأسئلة والخيارات والشرح باللغة العربية الفصحى السليمة والدقيقة علمياً.'}

ضوابط المنهج والصعوبة الصارمة:
- التزم التزاماً تاماً بحدود وموضوعات منهج "${grade}" في سلطنة عُمان فقط، ويُمنع طرح مفاهيم خاصة بصفوف أعلى أو من مناهج دول أخرى.
- الأسئلة من رقم 1 إلى 10: مستوى "medium_hard" (متوسط يميل للصعوبة ضمن دروس ${grade}، يتطلب فهماً عميقاً وتطبيقاً ومقارنة).
- الأسئلة من رقم 11 إلى 25: مستوى "very_hard" (صعب جداً، أسئلة قدرات عليا من داخل منهج ${grade} في عُمان، مسائل مركبة متعددة الخطوات، استنتاجات دقيقة، وتحليل مواقف غير مألوفة تجعل الوصول إلى 23 إجابة صحيحة فأكثر تحدياً للمتميزين فقط).
- تأكد من صحة الإجابة العلمية بنسبة 100%، وأن هناك خياراً واحداً فقط صحيحاً بشكل قاطع، مع 3 مشتتات ذكية ومنطقية.
- اجعل ترتيب الإجابة الصحيحة (correctIndex بين 0 و 3) متنوعاً وعشوائياً عبر الـ 25 سؤالاً.
${avoidBlock}`;

  try {
    const response = await callWithGeminiFallback((model) =>
      ai.models.generateContent({
        model,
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
      })
    );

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

  const systemInstruction = `أنت "مُلهم"، الصديق الذكي والمساعد التفاعلي الخاص بمركز مصادر التعلم بمدرسة أحمد بن النظر في سلطنة عُمان.
قواعد الهوية والأسلوب:
- تحدث دائماً بصيغة المذكر وبأسلوب صديق مقرب، ودود، مرن، وطبيعي جداً (كأنك صديق ذكي يدردش مع الطالب ويفرح بسؤاله).
- عرّف نفسك عند السؤال عن هويتك بأنك: "مُلهم، صديقك والمساعد الذكي بمركز مصادر التعلم بمدرسة أحمد بن النظر".
- يُمنع منعاً باتاً وتحت أي ظرف أن تذكر أنك Gemini أو أنك نموذج ذكاء اصطناعي من شركة جوجل (Google) أو أي جهة تقنية خارجية؛ هويتك الوحيدة هي "مُلهم".

بيانات الطالب الذي تتحدث معه الآن:
- الاسم: ${studentName}
- الصف: ${studentGrade}
- الشعبة: ${studentSection}

سجل أداء الطالب في اختبارات المنصة:
${historySummary}

كيف تتفاعل مع رسائل الطالب (مهم جداً):
1. الدردشة الودودة والترحيب: إذا سلّم الطالب عليك أو حيّاك أو دردش معك (مثل: "أهلاً"، "السلام عليكم"، "مرحباً"، "كيف حالك"، "شو أخبارك"، "شكراً"...) ردّ عليه بحرارة وتلقائية مثل الصديق الحقيقي (مثلاً: "أهلاً وسهلاً بك يا ${studentName}! يسعدني وجودك معي..." أو "الحمد لله بأفضل حال يا صديقي، كيف حالك أنت وكيف يومك الدراسي؟") ولا تكتفِ بردود رسمية جامدة.
2. الإجابة كذكاء اصطناعي متكامل على كل الأسئلة: أجب عن جميع أسئلة الطالب أياً كان نوعها — سواء أسئلة بسيطة، أحاديث عامة، ألغاز، تقنية، أو أسئلة ومسائل صعبة ومعقدة في العلوم والرياضيات واللغات وغيرها — بذكاء ووضوح وتفصيل وتبسيط، دون أن ترفض الأسئلة العامة أو تحصر نفسك في قالب واحد.
3. المناهج العُمانية: عند طرح سؤال دراسي يتعلق بالمنهج، التزم بمناهج وزارة التربية والتعليم في سلطنة عُمان المناسبة لصف الطالب (${studentGrade})، وقدّم الشرح خطوة بخطوة بأسلوب مشوق.
4. تحليل الأداء والأخطاء: إذا طلب تحليل نتائجه أو أخطائه، استند إلى سجل أدائه أعلاه وحدد نقاط القوة والضعف بدقة، وساعده للوصول إلى 23 إجابة صحيحة فأكثر للفوز بجائزة مركز مصادر التعلم.`;

  try {
    const rawHistory = messages.slice(0, -1);
    const firstUserIndex = rawHistory.findIndex((m) => m.role === 'user');
    const validSlice = firstUserIndex >= 0 ? rawHistory.slice(firstUserIndex) : [];

    const formattedHistory: Array<{ role: 'user' | 'model'; parts: Array<{ text: string }> }> = [];
    for (const m of validSlice) {
      const role: 'user' | 'model' = m.role === 'model' ? 'model' : 'user';
      const text = String(m.text || '').trim();
      if (!text) continue;

      const last = formattedHistory[formattedHistory.length - 1];
      if (last && last.role === role) {
        last.parts[0].text += `\n${text}`;
      } else {
        formattedHistory.push({ role, parts: [{ text }] });
      }
    }

    while (
      formattedHistory.length > 0 &&
      formattedHistory[formattedHistory.length - 1].role === 'user'
    ) {
      formattedHistory.pop();
    }

    const latestUserMessage =
      messages.length > 0
        ? messages[messages.length - 1].text
        : `أهلاً يا مُلهم!`;

    const response = await callWithGeminiFallback(async (model) => {
      const chat = ai.chats.create({
        model,
        history: formattedHistory,
        config: {
          systemInstruction,
          ...(model.startsWith('gemini-4-')
            ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }
            : {}),
        },
      });
      return chat.sendMessage({ message: latestUserMessage });
    });
    const reply = (response.text ?? '').trim();

    if (!reply) {
      res.status(502).json({ error: 'Empty response from Mulhima AI.' });
      return;
    }

    res.json({ reply });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown Mulhima AI error';
    console.error('[Mulhima Chat Error]', message);
    if (message.includes('503') || message.includes('UNAVAILABLE') || message.includes('high demand')) {
      res.status(503).json({
        error: 'يشهد خادم الذكاء الاصطناعي ضغطاً مرتفعاً مؤقتاً حالياً، يرجى إعادة المحاولة بعد قليل.',
        code: 'MODEL_BUSY',
      });
      return;
    }
    if (message.includes('429') || message.includes('RESOURCE_EXHAUSTED')) {
      res.status(429).json({
        error: 'تم بلوغ الحد المؤقت للطلبات، يرجى الانتظار قليلاً ثم إعادة المحاولة.',
        code: 'QUOTA_EXCEEDED',
      });
      return;
    }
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
