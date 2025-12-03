// Temporary dummy function so the app can run without Gemini

export const generateWithGemini = async (text?: string) => {
  console.warn("Gemini temporarily disabled. Returning dummy text.");
  return "Gemini is disabled for now.";
};
