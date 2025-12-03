// Temporary dummy Gemini service so your app can run without errors

export const analyzeRisk = async (input?: string) => {
  console.warn("Gemini analyzeRisk() disabled — returning dummy data");
  return {
    score: 0,
    reason: "Gemini API disabled (dummy value)."
  };
};

export const generateWithGemini = async (input?: string) => {
  console.warn("Gemini generateWithGemini() disabled — returning dummy data");
  return "Gemini is disabled (dummy response).";
};

export const generateEmailDraft = async (customer?: any) => {
  console.warn("Gemini generateEmailDraft() disabled — returning dummy email");
  return `
    Hello,

    This is a placeholder email because Gemini is disabled.
    No real AI content was generated.

    Regards,
    Dummy System
  `;
};
