import { GoogleGenAI } from "@google/genai";
import { Customer, Transaction } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const generateEmailDraft = async (customer: Customer, overdueAmount: number, daysOverdue: number): Promise<string> => {
  if (!process.env.API_KEY) return "API Key missing. Please configure your environment.";

  try {
    const prompt = `
      Write a professional but firm debt collection email to a customer named "${customer.name}".
      They have an overdue balance of $${overdueAmount.toFixed(2)} for bulk fuel purchases.
      The amount is currently ${daysOverdue} days past their agreed ${customer.creditTerm}-day payment terms.
      
      Tone: Professional, polite, but urgent.
      Include placeholders for specific invoice numbers if needed.
      Keep it concise (under 200 words).
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
    });

    return response.text || "Could not generate email draft.";
  } catch (error) {
    console.error("Gemini Error:", error);
    return "Error generating content. Please check your API key.";
  }
};

export const analyzeRisk = async (customer: Customer, transactions: Transaction[]): Promise<string> => {
  if (!process.env.API_KEY) return "API Key missing.";

  try {
    // Summarize recent transaction history for the prompt
    const recentTx = transactions.slice(-10).map(t => ({
      date: t.date,
      type: t.type,
      amount: t.totalValue
    }));

    const prompt = `
      Analyze the credit risk for this fuel customer:
      Name: ${customer.name}
      Credit Limit: ${customer.creditLimit}
      Term: ${customer.creditTerm} days
      Status: ${customer.status}
      
      Recent Transactions (Last 10):
      ${JSON.stringify(recentTx, null, 2)}
      
      Provide a brief 3-sentence risk assessment. Should we increase their limit, hold deliveries, or maintain status quo?
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
    });

    return response.text || "Analysis unavailable.";
  } catch (error) {
    console.error("Gemini Error:", error);
    return "Error generating analysis.";
  }
};
