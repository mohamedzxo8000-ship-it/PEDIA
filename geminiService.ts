
import { GoogleGenAI } from "@google/genai";

export async function summarizePatientProgress(notes: string) {
  // Safely check for API key to prevent 'process is not defined' or property access errors
  const apiKey = typeof process !== 'undefined' ? process.env?.API_KEY : null;
  
  if (!apiKey) {
    return "خطأ: لم يتم ضبط مفتاح برمجة التطبيقات (API Key). يرجى التأكد من إعداد المفتاح في البيئة.";
  }

  const ai = new GoogleGenAI({ apiKey });
  
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `بناءً على الملاحظات التالية لمريض علاج طبيعي، قم بتلخيص الحالة في 3 نقاط واضحة ومباشرة باللغة العربية: \n\n ${notes}`,
    });
    
    if (!response.text) {
      throw new Error("Empty response");
    }
    
    return response.text;
  } catch (error: any) {
    console.error("Gemini Error:", error);
    return "حدث خطأ أثناء تحليل البيانات، يرجى المحاولة لاحقاً.";
  }
}
