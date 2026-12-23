import axios from "axios";
import { env } from "../configs/env.js";

export const askAI = async (messages) => {
  if (!Array.isArray(messages) || messages.length === 0) {
    throw new Error("Messages array is empty.");
  }

  if (!env.openRouterApiKey) {
    const error = new Error("AI generation is not configured on the server.");
    error.statusCode = 503;
    throw error;
  }

  try {
    const response = await axios.post(
      "https://openrouter.ai/api/v1/chat/completions",
      {
        model: env.openRouterModel,
        messages,
        temperature: 0.7,
        max_tokens: 2000,
        response_format: { type: "json_object" },
      },
      {
        headers: {
          Authorization: `Bearer ${env.openRouterApiKey}`,
          "Content-Type": "application/json",
          "HTTP-Referer": env.appUrl,
          "X-Title": "VirtualUI Component Generator",
        },
        timeout: 60_000,
      },
    );

    const content = response?.data?.choices?.[0]?.message?.content;

    if (!content?.trim()) {
      throw new Error("AI returned an empty response.");
    }

    return content;
  } catch (error) {
    if (error.statusCode) throw error;

    console.error("OpenRouter error:", error.response?.data || error.message);
    const providerError = new Error(
      error.response?.data?.error?.message ||
        "The AI provider could not generate a component.",
    );
    providerError.statusCode = error.response?.status || 502;
    throw providerError;
  }
};
