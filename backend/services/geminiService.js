/**
 * FlexZone AI — المكتبة الرسمية لـ Node.js: @google/generative-ai
 * المفتاح من .env: GEMINI_API_KEY
 * الموديل: gemini-1.5-flash (سريع ويدعم JSON Mode للخطط)
 */
import { GoogleGenerativeAI } from '@google/generative-ai';

const genAI = process.env.GEMINI_API_KEY
  ? new GoogleGenerativeAI(process.env.GEMINI_API_KEY)
  : null;

const DEFAULT_EXERCISES = [
  { name: 'Squats', sets: 3, reps: '12', intensity: 'moderate' },
  { name: 'Push-ups', sets: 3, reps: '15', intensity: 'moderate' },
  { name: 'Plank', sets: 3, reps: '45s', intensity: 'low' }
];

const DEFAULT_DIET = { calories: 2000, protein: 120, carbs: 220, fats: 65 };

/**
 * Normalize Gemini response to WorkoutPlan.aiGeneratedContent shape.
 */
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
 * Generate a basic 1-week plan from client data. Returns JSON with workout + nutrition.
 * Used as the draft that the coach reviews (pending_review).
 */
export async function generateBasicPlan(clientData) {
  if (!genAI) {
    return null;
  }

  const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });
  const weight = clientData.weight != null ? clientData.weight : 70;
  const height = clientData.height != null ? clientData.height : 175;
  const goal = clientData.fitnessGoal || clientData.goal || 'general fitness';
  const notes = clientData.medicalNotes || 'None';

  const prompt = `
You are an AI Fitness Coach for FlexZone. Create a basic 1-week plan for:
- Goal: ${goal}
- Current Weight: ${weight} kg, Height: ${height} cm
- Health Notes: ${notes}

Reply with ONLY a valid JSON object (no markdown, no code fence). Use exactly these keys:
1. "workout": an array of exactly 3 objects. Each object must have: "name" (string), "sets" (number), "reps" (string, e.g. "12" or "45s"), "intensity" (string: "low" or "moderate" or "high").
2. "nutrition": one object with: "calories" (number), "protein" (number), "carbs" (number), "fats" (number).

Example format:
{"workout":[{"name":"Squats","sets":3,"reps":"12","intensity":"moderate"}],"nutrition":{"calories":2000,"protein":120,"carbs":220,"fats":65}}
`;

  try {
    const result = await model.generateContent(prompt);
    const response = result.response;
    if (!response || !response.text) return null;

    let text = response.text().trim();
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (jsonMatch) text = jsonMatch[0];
    const parsed = JSON.parse(text);
    return normalizeToPlanShape(parsed);
  } catch (err) {
    console.warn('Gemini generateBasicPlan error:', err.message);
    return null;
  }
}

/** اسم بديل يطابق دليل الربط — نفس generateBasicPlan (تُرجع { exercises, dietPlan }) */
export async function generateFlexZonePlan(userData) {
  return generateBasicPlan(userData);
}

export { genAI };
