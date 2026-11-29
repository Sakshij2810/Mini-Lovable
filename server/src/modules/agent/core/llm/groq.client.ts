import Groq from "groq-sdk";

// Groq client
export const client = new Groq({
  apiKey: process.env.GROQ_API_KEY,
});
