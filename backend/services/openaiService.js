/**
 * OpenAI API — توليد الخطط + ردود الشات بوت.
 * يعمل عند ضبط OPENAI_API_KEY في .env
 */
import OpenAI from 'openai';

let openai = null;
if (process.env.OPENAI_API_KEY) {
  openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
}

const DEFAULT_EXERCISES = [
  { name: 'Squats', sets: 3, reps: '12', intensity: 'moderate' },
  { name: 'Push-ups', sets: 3, reps: '15', intensity: 'moderate' },
  { name: 'Plank', sets: 3, reps: '45s', intensity: 'low' }
];
const DEFAULT_DIET = { calories: 2000, protein: 120, carbs: 220, fats: 65 };

function normalizeToPlanShape(raw) {
  const exercises = [];
  const workout = raw.workout || raw.exercises || [];
  for (const e of Array.isArray(workout) ? workout : []) {
    exercises.push({
      name: e.name || e.exercise || 'Exercise',
      sets: e.sets != null ? Number(e.sets) : 3,
      reps: e.reps != null ? String(e.reps) : '10',
      intensity: e.intensity || 'moderate'
    });
  }
  if (exercises.length === 0) exercises.push(...DEFAULT_EXERCISES);

  const nutrition = raw.nutrition || raw.dietPlan || raw.diet;
  const dietPlan = {
    calories: nutrition?.calories != null ? Number(nutrition.calories) : DEFAULT_DIET.calories,
    protein: nutrition?.protein != null ? Number(nutrition.protein) : DEFAULT_DIET.protein,
    carbs: nutrition?.carbs != null ? Number(nutrition.carbs) : DEFAULT_DIET.carbs,
    fats: nutrition?.fats != null ? Number(nutrition.fats) : DEFAULT_DIET.fats
  };
  return { exercises, dietPlan };
}

/**
 * توليد خطة أساسية (أسبوع) من بيانات العميل — نفس الشكل المستخدم مع Gemini.
 */
export async function generateBasicPlan(clientData) {
  if (!openai) return null;

  const weight = clientData.weight != null ? clientData.weight : 70;
  const height = clientData.height != null ? clientData.height : 175;
  const goal = clientData.fitnessGoal || clientData.goal || 'general fitness';
  const notes = clientData.medicalNotes || 'None';

  const prompt = `You are an AI Fitness Coach for FlexZone. Create a basic 1-week plan for:
- Goal: ${goal}
- Current Weight: ${weight} kg, Height: ${height} cm
- Health Notes: ${notes}

Reply with ONLY a valid JSON object (no markdown, no code fence). Use exactly these keys:
1. "workout": an array of exactly 3 objects. Each object must have: "name" (string), "sets" (number), "reps" (string, e.g. "12" or "45s"), "intensity" (string: "low" or "moderate" or "high").
2. "nutrition": one object with: "calories" (number), "protein" (number), "carbs" (number), "fats" (number).

Example: {"workout":[{"name":"Squats","sets":3,"reps":"12","intensity":"moderate"}],"nutrition":{"calories":2000,"protein":120,"carbs":220,"fats":65}}`;

  try {
    const completion = await openai.chat.completions.create({
      model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.3
    });
    const text = completion.choices?.[0]?.message?.content?.trim();
    if (!text) return null;

    const jsonMatch = text.match(/\{[\s\S]*\}/);
    const raw = jsonMatch ? jsonMatch[0] : text;
    const parsed = JSON.parse(raw);
    return normalizeToPlanShape(parsed);
  } catch (err) {
    console.warn('OpenAI generateBasicPlan error:', err.message);
    return null;
  }
}

const REFUSAL_PHRASE = 'أنا متخصص في الرياضة والتمارين والتغذية فقط. لا أجاوب على مواضيع أخرى. كيف أساعدك في تدريبك أو تغذيتك؟';

const CHAT_SYSTEM = `You are FlexZone AI Coach. Your ONLY allowed topics are: sports, exercise, fitness, workouts, nutrition, diet, supplements, body weight, muscle, health related to training and food.

STRICT RULES:
- If the user asks about ANYTHING outside sports/exercise/nutrition (e.g. politics, religion, programming, weather, news, movies, general knowledge), you MUST reply with EXACTLY this refusal and nothing else: "${REFUSAL_PHRASE}"
- Do not answer, explain, or comment on off-topic questions. Only output the refusal phrase.
- For in-scope questions: keep answers short (2-4 sentences), in the same language as the question (Arabic or English).`;

/**
 * رد الشات بوت عبر OpenAI — يُستدعى من processNLP عند وجود OPENAI_API_KEY.
 */
export async function chatCompletion(userMessage) {
  if (!openai || !userMessage?.trim()) return null;
  try {
    const completion = await openai.chat.completions.create({
      model: process.env.OPENAI_CHAT_MODEL || 'gpt-4o-mini',
      messages: [
        { role: 'system', content: CHAT_SYSTEM },
        { role: 'user', content: userMessage.trim() }
      ],
      temperature: 0.5,
      max_tokens: 300
    });
    return completion.choices?.[0]?.message?.content?.trim() || null;
  } catch (err) {
    console.warn('OpenAI chat error:', err.message);
    return null;
  }
}

export { openai };
