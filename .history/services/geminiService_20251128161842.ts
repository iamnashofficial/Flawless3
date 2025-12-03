// Temporary dummy Gemini service so your app can run without errors

export const analyzeRisk = async (text?: string) => {
  console.warn("Gemini analyzeRisk() disabled — returning dummy output.");
  return {
    score: 0,
    reason: "Gemini API disabled (dummy value)."
  };
};

export const generateWithGemini = async (text?: string) => {
  console.warn("Gemini generateWithGemini() disabled — returning dummy output.");
  return "Gemini is disabled (dummy response).";
};
