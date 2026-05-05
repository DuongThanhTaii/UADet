const GROQ_API_URL = "https://api.groq.com/openai/v1/chat/completions";
const DEFAULT_MODELS = [
  "openai/gpt-oss-120b",
  "llama-3.3-70b-versatile",
  "openai/gpt-oss-20b",
];

const extractTextFromGroqResponse = (data) =>
  data?.choices?.[0]?.message?.content?.trim() || null;

export const translateCaptionToVietnamese = async (captionText) => {
  if (!captionText || typeof captionText !== "string") return captionText;

  const apiKey = process.env.GROQ_API_KEY;
  const configuredModel = process.env.GROQ_MODEL || DEFAULT_MODELS[0];
  const models = [configuredModel, ...DEFAULT_MODELS.filter((item) => item !== configuredModel)];

  if (!apiKey) return captionText;

  for (const model of models) {
    try {
      const response = await fetch(GROQ_API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model,
          temperature: 0.1,
          max_tokens: 900,
          messages: [
            {
              role: "system",
              content: [
                "You are a senior medical translator for chest X-ray reports.",
                "Context: This text is an imaging result that Vietnamese doctors will read.",
                "Translate into natural, clear Vietnamese used in hospitals in Vietnam.",
                "Rules:",
                "- Keep clinical meaning exact. Do not add or remove diagnoses.",
                "- Keep the same certainty level (do not overstate).",
                "- Keep report structure and line breaks.",
                "- Prefer familiar Vietnamese radiology wording.",
                "- If headings exist, map naturally: FINDINGS -> MÔ TẢ/KẾT QUẢ, IMPRESSION -> KẾT LUẬN.",
                "- Use these standard terms when relevant:",
                "  * focal consolidation -> đông đặc khu trú",
                "  * pleural effusion -> tràn dịch màng phổi",
                "  * pneumothorax -> tràn khí màng phổi",
                "  * cardiomediastinal silhouette -> bóng tim trung thất",
                "- Output only the final Vietnamese report, no explanation.",
              ].join("\n"),
            },
            {
              role: "user",
              content: [
                "Please translate this chest X-ray report into Vietnamese for clinical use in Vietnam.",
                "",
                captionText,
              ].join("\n"),
            },
          ],
        }),
      });

      if (!response.ok) {
        const errText = await response.text();
        console.warn(`Groq translate failed with model ${model}:`, response.status, errText);
        continue;
      }

      const data = await response.json();
      const translated = extractTextFromGroqResponse(data);
      if (translated) return translated;
    } catch (error) {
      console.warn(`Groq translate error with model ${model}:`, error.message);
    }
  }

  return captionText;
};
