
import { RAJBARI_DATA } from './constants.tsx';

// Declare puter for TypeScript environment
declare const puter: any;

export const db = {
  extractJSON: (text: string) => {
    if (!text) return null;
    try {
      const jsonMatch = text.match(/\[[\s\S]*\]|\{[\s\S]*\}/);
      if (jsonMatch) return JSON.parse(jsonMatch[0]);
      return null;
    } catch (e) { return null; }
  },

  /**
   * AI Call using Puter.js (No API Key Required)
   * 
   * NOTE: Puter.js chat() does not natively support Gemini 'tools' like {googleSearch: {}}.
   * We incorporate search requests directly into the prompt to leverage Puter's model capabilities.
   */
  callAI: async (params: { 
    contents: any; 
    systemInstruction?: string; 
    model?: string;
    tools?: any[];
    responseMimeType?: string;
    responseSchema?: any;
  }) => {
    // 1. Check if Puter.js is loaded
    if (typeof puter === 'undefined') {
      console.error("Puter.js script is missing or not loaded yet.");
      throw new Error("Puter.js লোড হয়নি। দয়া করে ইন্টারনেট কানেকশন চেক করে পেজটি রিফ্রেশ করুন।");
    }

    try {
      // 2. Prepare the prompt from contents
      // Puter's chat method accepts a string or an array of messages
      let userPrompt = "";
      if (Array.isArray(params.contents)) {
        userPrompt = params.contents.map((m: any) => {
          // Extract text from parts or string
          const partText = m.parts?.[0]?.text || (typeof m.parts === 'string' ? m.parts : "");
          return `${m.role === 'user' ? 'User' : 'Assistant'}: ${partText}`;
        }).join("\n");
      } else {
        userPrompt = typeof params.contents === 'string' ? params.contents : JSON.stringify(params.contents);
      }

      // 3. Handle 'tools' logic by modifying the system instruction
      // Puter.js doesn't take the tools param, so we move the intent to the prompt
      let enhancedSystemInstruction = params.systemInstruction || "আপনি রাজবাড়ী জেলার একজন ডিজিটাল সহকারী।";
      if (params.tools?.some(t => t.googleSearch)) {
        enhancedSystemInstruction += "\nগুরুত্বপূর্ণ: আপনার অভ্যন্তরীণ সার্চ ক্ষমতা ব্যবহার করে রাজবাড়ী জেলার সর্বশেষ তথ্য দিন।";
      }

      const finalPrompt = `${enhancedSystemInstruction}\n\n${userPrompt}`;

      // 4. Execute Puter AI Chat
      // We use 'gemini-3-flash-preview' as requested, Puter handles the routing
      const response = await puter.ai.chat(finalPrompt, {
        model: params.model || 'gemini-3-flash-preview'
      });

      // 5. Map response back to the format expected by AIChat.tsx and CategoryView.tsx
      // Puter returns a plain string, but we need an object with text and metadata
      return {
        text: response.toString(),
        mode: 'puter_cloud_native',
        groundingMetadata: { 
          groundingChunks: [] // Puter doesn't expose raw grounding chunks like Gemini SDK
        }
      };
    } catch (e: any) {
      console.error("Puter AI Invocation Error:", e.message);
      
      // Check for common Puter errors (rate limits, etc)
      if (e.message.includes("rate limit") || e.message.includes("429")) {
        throw new Error("দুঃখিত, বর্তমানে এআই সার্ভারে অতিরিক্ত চাপ রয়েছে। দয়া করে ১ মিনিট পর আবার চেষ্টা করুন।");
      }
      
      throw new Error("এআই সার্ভার সাড়া দিচ্ছে না। কারিগরি সমস্যা হতে পারে।");
    }
  },

  getCategory: async (category: string) => {
    return (RAJBARI_DATA as any)[category] || [];
  }
};
