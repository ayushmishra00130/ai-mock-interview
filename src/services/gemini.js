const GEMINI_API_KEY = import.meta.env.VITE_GEMINI_API_KEY;
const GEMINI_MODELS = (import.meta.env.VITE_GEMINI_MODEL || "gemini-2.0-flash-lite,gemini-2.0-flash")
    .split(",")
    .map((model) => model.trim())
    .filter(Boolean);
const GEMINI_LIST_MODELS_URL = "https://generativelanguage.googleapis.com/v1beta/models";
const PREFERRED_FREE_MODEL_ORDER = [
    "gemini-2.0-flash-lite",
    "gemini-2.0-flash",
    "gemini-1.5-flash-8b",
    "gemini-1.5-flash"
];

let discoveredModelsPromise = null;

function getGeminiUrl(model) {
    return `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
}

async function getDiscoveredGenerateContentModels() {
    if (discoveredModelsPromise) {
        return discoveredModelsPromise;
    }

    discoveredModelsPromise = (async () => {
        const response = await fetch(GEMINI_LIST_MODELS_URL + "?key=" + GEMINI_API_KEY);
        if (!response.ok) {
            return [];
        }

        const data = await response.json();
        const models = data?.models || [];

        const available = models
            .filter((model) => Array.isArray(model?.supportedGenerationMethods) && model.supportedGenerationMethods.includes("generateContent"))
            .map((model) => (model?.name || "").replace(/^models\//, ""))
            .filter(Boolean);

        const preferred = PREFERRED_FREE_MODEL_ORDER.filter((name) => available.includes(name));
        const flashLike = available.filter((name) => name.includes("flash") && !preferred.includes(name));
        const rest = available.filter((name) => !name.includes("flash") && !preferred.includes(name));

        return [...preferred, ...flashLike, ...rest];
    })();

    return discoveredModelsPromise;
}

async function resolveModelCandidates() {
    const discovered = await getDiscoveredGenerateContentModels();
    const merged = [...GEMINI_MODELS, ...discovered];
    return [...new Set(merged)];
}

function cleanJsonText(text = "") {
  return text
    .replace(/```json/gi, "")
    .replace(/```/g, "")
    .trim();
}

function parseJsonPayload(text = "") {
  const cleaned = cleanJsonText(text);

  try {
    return JSON.parse(cleaned);
  } catch {
    const arrayStart = cleaned.indexOf("[");
    const arrayEnd = cleaned.lastIndexOf("]");
    if (arrayStart !== -1 && arrayEnd !== -1 && arrayEnd > arrayStart) {
      return JSON.parse(cleaned.slice(arrayStart, arrayEnd + 1));
    }

    const objStart = cleaned.indexOf("{");
    const objEnd = cleaned.lastIndexOf("}");
    if (objStart !== -1 && objEnd !== -1 && objEnd > objStart) {
      return JSON.parse(cleaned.slice(objStart, objEnd + 1));
    }

    throw new Error("Gemini API error: Response was not valid JSON");
  }
}

async function callGemini(prompt){
    try{
        if(!GEMINI_API_KEY){
            throw new Error("Missing VITE_GEMINI_API_KEY in environment variables");
        }

        let lastError = null;
        const modelCandidates = await resolveModelCandidates();

        if(modelCandidates.length === 0){
            throw new Error("Gemini API error: No generateContent models are available for this API key");
        }

        for (const model of modelCandidates) {
            const response = await fetch(getGeminiUrl(model) + "?key=" + GEMINI_API_KEY , {
                method: "POST",
                headers: { "content-type" : "application/json" },
                body: JSON.stringify({
                    contents : [{ parts: [{ text: prompt }] }],
                    generationConfig: {
                        response_mime_type: "application/json"
                    }
                })
            }
            );

            const responseText = await response.text();
            let data = null;

            if(responseText){
                try{
                    data = JSON.parse(responseText);
                }catch{
                    data = null;
                }
            }

            if(!response.ok){
                const apiMessage = data?.error?.message || response.statusText || "Unknown Gemini API error";
                lastError = new Error(`Gemini API error (${response.status}) [${model}]: ${apiMessage}`);

                // Try next free model if this one is out of quota or unavailable.
                if(response.status === 429 || response.status === 404 || response.status === 503){
                    continue;
                }

                throw lastError;
            }

            const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || "";

            if(!rawText){
                const blockReason = data?.promptFeedback?.blockReason;
                if(blockReason){
                    lastError = new Error("Gemini API blocked response [" + model + "]: " + blockReason);
                    continue;
                }
                lastError = new Error("Gemini API error [" + model + "]: No text in response");
                continue;
            }

            return cleanJsonText(rawText);
        }

        throw lastError || new Error("Gemini API error: No available model responded successfully");
    }catch(error){
        console.error("Error calling Gemini API:", error);
        throw new Error(error?.message || "Failed to get response from Gemini API");
    }
}

export async function generateInterviewQuestions(role , difficulty){
    const prompt = `Generate 5 ${difficulty} interview questions for a ${role} role. Return strictly a JSON array of strings with no explanation.`;

    try{
        const cleaned = await callGemini(prompt);
        const parsed = parseJsonPayload(cleaned);
        if(!Array.isArray(parsed)){
            throw new Error("Gemini API error: Response is not an array");
        }
        return parsed;
    }
    catch(error){
        console.error("Error generating interview questions:", error);
        throw new Error(error?.message || "Failed to generate interview questions");
    }
}

export async function evaluateAnswer(question , candidateAnswer){
    const prompt = `Evaluate the following answer and return only JSON object with keys: "score" , verdict , strengths , improve , idealAnswerSummary . Score must be between 0 to 10. Question: ${question} Answer: ${candidateAnswer}`;
    try{
        const cleaned = await callGemini(prompt);
        const parsed = parseJsonPayload(cleaned);

        if(typeof parsed !== "object" || parsed === null || !("score" in parsed) || !("verdict" in parsed)){
            throw new Error("Invalid evaluation response format");
        }

        return parsed;

    }catch(error){
        console.error("Error evaluating answer:", error);
        throw new Error(error?.message || "Failed to evaluate answer");
    }
}

export { callGemini };