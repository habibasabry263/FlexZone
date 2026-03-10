/**
 * AI Recommendation Logic — FlexZone (Gemini-first).
 * - Plan generation: Gemini 1-week plan (coach-review workflow).
 * - Chatbot: strict fitness/sports/nutrition guardrails.
 */
import { genAI, generateBasicPlan as generateFromGemini } from './geminiService.js';

export async function fetchPlanFromAI({ goal, bmi, medicalNotes, weight, height }) {
  const clientData = {
    fitnessGoal: goal || 'general',
    goal,
    bmi: bmi ? Number(bmi) : 22,
    medicalNotes: medicalNotes || undefined,
    weight: weight != null ? Number(weight) : 70,
    height: height != null ? Number(height) : 175
  };

  const fromGemini = await generateFromGemini(clientData);
  if (fromGemini) return fromGemini;

  const exercises = [
    { name: 'Squats', sets: 3, reps: '12', intensity: 'moderate' },
    { name: 'Push-ups', sets: 3, reps: '15', intensity: 'moderate' },
    { name: 'Plank', sets: 3, reps: '45s', intensity: 'low' }
  ];
  const dietPlan = { calories: 2000, protein: 120, carbs: 220, fats: 65 };
  return { exercises, dietPlan };
}

/**
 * Guardrails — لا يخرج عن سياق الرياضة والتمارين والتغذية. لا يرد على أي شيء آخر.
 */
const GUARDRAILS_REFUSAL =
  'I can only help with fitness, sports, and nutrition. Please ask a training or diet related question.';

const RESTRICTED_KEYWORDS = [
  'politics', 'political', 'war', 'news', 'movie', 'programming', 'code', 'history', 'religion', 'weather',
  'travel', 'recipe', 'education', 'math', 'science', 'space', 'entertainment', 'music',
  'سياسة', 'حرب', 'أخبار', 'برمجة', 'تاريخ', 'دين', 'طقس', 'سفر', 'وصفة', 'تعليم', 'رياضيات', 'علوم'
];

const ALLOWED_TOPIC_KEYWORDS = [
  'تمرين', 'تمارين', 'workout', 'exercise', 'جيم', 'gym', 'رياضة', 'sport', 'لياقة', 'fitness',
  'تغذية', 'nutrition', 'غذاء', 'دايت', 'diet', 'سعرات', 'calor', 'بروتين', 'protein', 'كربوهيدرات',
  'دهون', 'مكمل', 'supplement', 'وزن', 'weight', 'عضلات', 'muscle', 'صحة', 'health', 'تدريب',
  'training', 'تمدد', 'stretch', 'كارديو', 'cardio', 'قوة', 'strength', 'حرق', 'fat', 'بناء',
  'bulk', 'cut', 'وجبة', 'meal', 'فطور', 'غداء', 'عشاء', 'برنامج', 'plan', 'خطة'
];

function isOutOfScope(text) {
  const q = (text || '').toLowerCase();
  if (RESTRICTED_KEYWORDS.some((word) => q.includes(word))) return true;
  if (q.length < 3) return false;
  const hasAllowed = ALLOWED_TOPIC_KEYWORDS.some((word) => q.includes(word));
  if (!hasAllowed) return true;
  return false;
}

/**
 * Process NLP for chatbot — إن وُجد OPENAI_API_KEY نستخدم OpenAI، وإلا Guardrails + ردود جاهزة.
 * userContext: { weight, height, fitnessGoal, bmi } من الملف الشخصي — يُمرَّر كـ Context ثابت لـ Gemini.
 */
export async function processNLP(question, userContext = null) {
  const q = (question || '').trim();
  if (!q) return 'Ask me about workouts, nutrition, or supplements.';

  if (isOutOfScope(q)) {
    return GUARDRAILS_REFUSAL;
  }

  const profileLine = userContext && (userContext.weight != null || userContext.height != null || userContext.fitnessGoal)
    ? `\nCurrent user profile (use for personalized advice, do not invent): Weight ${userContext.weight ?? '?'} kg, Height ${userContext.height ?? '?'} cm, Goal: ${userContext.fitnessGoal || 'general'}.${userContext.bmi != null ? ` BMI: ${userContext.bmi}.` : ''}\nDo not give serious medical advice; suggest consulting their human coach when needed.`
    : '';

  if (genAI) {
    try {
      const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
      const result = await model.generateContent([
        {
          text:
            `You are FlexZone AI Coach.
You can ONLY answer about fitness, sports, workouts, nutrition, diet, supplements, body composition, recovery, and healthy training habits.
If question is off-topic, reply exactly with: "${GUARDRAILS_REFUSAL}".
Keep answers short (max 4 sentences), practical, and safe.${profileLine}`
        },
        { text: `User question: ${q}` }
      ]);
      const text = result?.response?.text?.()?.trim();
      if (text) {
        const lower = text.toLowerCase();
        if (RESTRICTED_KEYWORDS.some((word) => lower.includes(word))) return GUARDRAILS_REFUSAL;
        return text;
      }
    } catch (_) {
      // Fall through to deterministic local fallback.
    }
  }

  const qLower = q.toLowerCase();
  if (qLower.includes('سعر') || qLower.includes('calor') || qLower.includes('calorie')) {
    return 'For calories, align with your goal: fat loss usually needs a 300-500 kcal deficit, while muscle gain usually needs a 200-300 kcal surplus.';
  }
  if (qLower.includes('تمرين') || qLower.includes('workout') || qLower.includes('exercise')) {
    return 'Workout plans are generated from your profile and sent to your coach for review. After approval, they appear on your dashboard.';
  }
  if (qLower.includes('موز') || qLower.includes('banana')) {
    return 'A medium banana has about 105 calories and is a good pre/post-workout carb source.';
  }
  if (qLower.includes('بروتين') || qLower.includes('protein') || qLower.includes('مكمل')) {
    return 'Protein is key for recovery and muscle growth. A common target is 1.6-2.2 g per kg body weight, depending on your goal.';
  }
  return GUARDRAILS_REFUSAL;
}

/**
 * AI Insights from progress data — رؤى الذكاء الاصطناعي للتقارير.
 * Analyzes Weight/Muscle/BodyFat trends and returns a short tip.
 */
export async function generateProgressInsights({ summary, history }) {
  if (!summary || !history?.length) return null;
  const { totalWeightChange, muscleChange, bodyFatChange, currentStatus } = summary;
  const tips = [];
  if (totalWeightChange < 0) {
    tips.push('انخفاض الوزن جيد لهدف التخسيس. حافظ على العجز المعتدل في السعرات.');
  } else if (totalWeightChange > 0) {
    tips.push('زيادة الوزن مناسبة لهدف بناء العضلات. ركّز على البروتين والتمارين المقاومة.');
  }
  if (muscleChange > 0) {
    tips.push(`لقد زادت كتلتك العضلية تقريباً، استمر في تناول البروتين الكافي والتدريب المنتظم.`);
  }
  if (bodyFatChange != null && bodyFatChange < 0) {
    tips.push('نسبة الدهون في انخفاض، استمر على نفس النهج.');
  }
  if (tips.length === 0) {
    tips.push('سجّل قياساتك بانتظام لرصد التغييرات والحصول على نصائح مخصصة.');
  }
  return { message: tips.join(' ') };
}

/**
 * AI Recommendation — اقتراح مدرب حسب أهداف العميل (لزر "Help me choose").
 * @param {Object} userProfile - { weight, height, fitnessGoal, bmi }
 * @param {Array} coaches - [{ _id, name, specialization, rating, experienceYears }]
 * @returns {Promise<{ coachId: string, message: string }>}
 */
export async function recommendCoach(userProfile, coaches) {
  if (!coaches?.length) return { coachId: null, message: 'No coaches available.' };

  const goal = userProfile?.fitnessGoal || userProfile?.goal || 'general fitness';
  const weight = userProfile?.weight ?? 70;
  const bmi = userProfile?.bmi ?? 22;
  const list = coaches.map((c) => ({
    id: String(c._id),
    name: c.name,
    specialization: c.specialization || c.specialty || ''
  }));

  if (genAI) {
    try {
      const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
      const result = await model.generateContent([
        {
          text: `You are FlexZone. Recommend ONE coach from the list for this user. Reply in JSON only: { "coachId": "<id>", "message": "<one short sentence in English explaining why>" }.
User: goal=${goal}, weight=${weight} kg, BMI=${bmi}.
Coaches: ${JSON.stringify(list)}.`
        }
      ]);
      const text = result?.response?.text?.()?.trim() || '';
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]);
        const coachId = parsed.coachId ? String(parsed.coachId) : null;
        const message = parsed.message || 'We recommend this coach based on your profile.';
        if (coachId && list.some((c) => c.id === coachId)) return { coachId, message };
      }
    } catch (_) {}
  }

  const goalLower = (goal || '').toLowerCase();
  const fatLoss = goalLower.includes('lose') || goalLower.includes('fat') || goalLower.includes('weight');
  const muscle = goalLower.includes('muscle') || goalLower.includes('build') || goalLower.includes('gain');
  const match = coaches.find((c) => {
    const s = (c.specialization || '').toLowerCase();
    if (fatLoss && (s.includes('fat') || s.includes('loss') || s.includes('bodybuilding'))) return true;
    if (muscle && (s.includes('muscle') || s.includes('bodybuilding') || s.includes('strength'))) return true;
    return false;
  });
  const picked = match || coaches[0];
  return {
    coachId: String(picked._id),
    message: match
      ? `Based on your goal (${goal}), we recommend ${picked.name} for ${picked.specialization || 'their expertise'}.`
      : `We recommend ${picked.name}. Check their profile and subscribe when ready.`
  };
}

/**
 * Generate plan (sync fallback) — same shape for backward compatibility.
 */
export function generatePlan(clientData) {
  const { weight, height, fitnessGoal, bmi } = clientData;
  const heightM = height ? height / 100 : 1.7;
  const bmiVal = bmi ?? (weight && height ? (weight / (heightM * heightM)).toFixed(1) : 22);
  return {
    exercises: [
      { name: 'Squats', sets: 3, reps: '12', intensity: 'moderate' },
      { name: 'Push-ups', sets: 3, reps: '15', intensity: 'moderate' },
      { name: 'Plank', sets: 3, reps: '45s', intensity: 'low' }
    ],
    dietPlan: { calories: 2000, protein: 120, carbs: 220, fats: 65 }
  };
}
