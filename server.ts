import express from "express";
import path from "path";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = parseInt(process.env.PORT || "3000", 10);

app.use(express.json());

const getGeminiClient = (customKey?: string) => {
  const apiKey = customKey || process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY не задан. Настройте его в файле .env или используйте собственный API ключ.");
  }
  return new GoogleGenAI({ apiKey });
};

app.post("/api/ai/prioritize", async (req, res): Promise<any> => {
  try {
    const { title, description, category, metricType, customApiKey, providerUrl, customModel } = req.body;

    if (!title) {
      return res.status(400).json({ error: "Название задачи обязательно" });
    }

    if (providerUrl && customApiKey) {
      try {
        const fetchUrl = providerUrl.endsWith("/")
          ? `${providerUrl}chat/completions`
          : `${providerUrl}/chat/completions`;
        const model = customModel || "deepseek/deepseek-v4-flash";

        const systemPrompt = `You are a productivity expert. Prioritize the task: "${title}". Description: "${description || "None"}". Category: "${category || "General"}".
Return ONLY a raw JSON object with these keys values (integers 1 to 10):
{
  "reach": integer (for RICE, default 1 if not applicable),
  "impact": integer (1-10),
  "confidence": integer (1-10),
  "ease": integer (1-10),
  "effort": integer (1-10),
  "justification": "short explanation of the scores in Russian"
}`;

        const response = await fetch(fetchUrl, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${customApiKey}`,
          },
          body: JSON.stringify({
            model,
            response_format: { type: "json_object" },
            messages: [
              { role: "system", content: "You are a helpful assistant that always responds in JSON format." },
              { role: "user", content: systemPrompt },
            ],
          }),
        });

        if (response.ok) {
          const data = await response.json();
          const content = data.choices?.[0]?.message?.content;
          if (content) {
            return res.json(JSON.parse(content));
          }
        }
      } catch (err) {
        console.warn("Кастомный провайдер недоступен, переключаемся на Gemini:", err);
      }
    }

    const aiClient = getGeminiClient();
    const systemInstruction = `Вы эксперт по тайм-менеджменту и продуктивности. Оцените задачу по параметрам ICE и RICE. Верните результат строго в JSON согласно схеме. Все текстовые поля пишите на русском языке.`;

    const userPrompt = `Оцени задачу:
Название: "${title}"
Описание: "${description || "Отсутствует"}"
Категория: "${category || "Общая"}"
Тип приоритизации: ${metricType || "RICE"}`;

    const geminiResponse = await aiClient.models.generateContent({
      model: "gemini-2.0-flash",
      contents: userPrompt,
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            reach: { type: Type.INTEGER, description: "Охват (Reach) от 1 до 10" },
            impact: { type: Type.INTEGER, description: "Влияние (Impact) от 1 до 10" },
            confidence: { type: Type.INTEGER, description: "Уверенность (Confidence) от 1 до 10" },
            ease: { type: Type.INTEGER, description: "Простота реализации (Ease) от 1 до 10" },
            effort: { type: Type.INTEGER, description: "Сложность затрат (Effort) от 1 до 10" },
            justification: { type: Type.STRING, description: "Краткое обоснование оценок на русском языке" },
          },
          required: ["reach", "impact", "confidence", "ease", "effort", "justification"],
        },
      },
    });

    if (geminiResponse.text) {
      return res.json(JSON.parse(geminiResponse.text));
    }
    throw new Error("Пустой ответ от Gemini API");
  } catch (error: any) {
    console.error("AI Prioritize error:", error);
    res.status(500).json({ error: error.message || "Ошибка сервера" });
  }
});

app.post("/api/ai/strategic", async (req, res): Promise<any> => {
  try {
    const { title, description, category, customApiKey, providerUrl, customModel } = req.body;

    if (!title) {
      return res.status(400).json({ error: "Название задачи обязательно" });
    }

    if (providerUrl && customApiKey) {
      try {
        const fetchUrl = providerUrl.endsWith("/")
          ? `${providerUrl}chat/completions`
          : `${providerUrl}/chat/completions`;
        const model = customModel || "deepseek/deepseek-v4-flash";

        const systemPrompt = `You are an elite business and productivity strategist. Expand the task: "${title}". Description: "${description || "None"}". Category: "${category || "General"}".
Return ONLY a raw JSON object with these keys:
{
  "strategy": "strategic approach to solve this in Russian",
  "plan": "step-by-step tactical execution plan in Russian (multiline string)",
  "kpi": "key performance indicators in Russian",
  "justification": "why this task is valuable / business justification in Russian",
  "subtasks": ["subtask 1 in Russian", "subtask 2 in Russian", "subtask 3 in Russian"]
}`;

        const response = await fetch(fetchUrl, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${customApiKey}`,
          },
          body: JSON.stringify({
            model,
            response_format: { type: "json_object" },
            messages: [
              { role: "system", content: "You are a helpful assistant that always responds in JSON format." },
              { role: "user", content: systemPrompt },
            ],
          }),
        });

        if (response.ok) {
          const data = await response.json();
          const content = data.choices?.[0]?.message?.content;
          if (content) {
            return res.json(JSON.parse(content));
          }
        }
      } catch (err) {
        console.warn("Кастомный провайдер недоступен, переключаемся на Gemini:", err);
      }
    }

    const aiClient = getGeminiClient();
    const systemInstruction = `Вы — элитный ментор по целеполаганию и стратегии. Расписываете в деталях стратегию, план, KPI, обоснование и подзадачи. Выдавайте ответ СТРОГО на русском языке в формате JSON согласно схеме.`;

    const userPrompt = `Дело: "${title}"
Описание: "${description || "Отсутствует"}"
Категория: "${category || "Общая"}"`;

    const geminiResponse = await aiClient.models.generateContent({
      model: "gemini-2.0-flash",
      contents: userPrompt,
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            strategy: { type: Type.STRING, description: "Стратегия реализации дела" },
            plan: { type: Type.STRING, description: "Пошаговый план действий на русском" },
            kpi: { type: Type.STRING, description: "Ключевые показатели успеха (KPI)" },
            justification: { type: Type.STRING, description: "Обоснование: зачем это делать" },
            subtasks: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "Список конкретных подзадач (3-6 штук)",
            },
          },
          required: ["strategy", "plan", "kpi", "justification", "subtasks"],
        },
      },
    });

    if (geminiResponse.text) {
      return res.json(JSON.parse(geminiResponse.text));
    }
    throw new Error("Пустой ответ от Gemini API");
  } catch (error: any) {
    console.error("AI Strategic expansion error:", error);
    res.status(500).json({ error: error.message || "Ошибка сервера" });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = process.env.DIST_PATH || path.join(__dirname, "renderer");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "127.0.0.1", () => {
    console.log(`Smart Schedule сервер запущен на http://localhost:${PORT}`);
  });
}

startServer();
