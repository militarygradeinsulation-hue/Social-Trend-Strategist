import express from "express";
import http from "http";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";
import * as cheerio from "cheerio";

dotenv.config();

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY || "",
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

function extractJson(raw: string): any {
  if (!raw) return {};
  const cleaned = raw.trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    const withoutFences = cleaned.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "").trim();
    try {
      return JSON.parse(withoutFences);
    } catch {
      const firstBrace = cleaned.indexOf("{");
      const lastBrace = cleaned.lastIndexOf("}");
      if (firstBrace !== -1 && lastBrace > firstBrace) {
        try {
          return JSON.parse(cleaned.substring(firstBrace, lastBrace + 1));
        } catch {
          // continue
        }
      }
      throw new Error("Unable to parse JSON from AI response");
    }
  }
}

async function startServer() {
  const app = express();
  const PORT = 3000;
  const httpServer = http.createServer(app);

  app.use(express.json());

  // API routes
  app.post("/api/scan-url", async (req, res) => {
    try {
      const { url } = req.body;
      if (!url) {
        return res.status(400).json({ error: "Missing URL" });
      }

      // Fetch URL content
      const urlResponse = await fetch(url, {
        headers: {
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
          "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
          "Accept-Language": "en-US,en;q=0.5",
        }
      });
      if (!urlResponse.ok) {
        throw new Error(`Failed to fetch URL: ${urlResponse.statusText}`);
      }
      const html = await urlResponse.text();

      // Basic HTML stripping
      const $ = cheerio.load(html);
      // Remove scripts, styles, etc.
      $("script, style, noscript, iframe, img, svg, header, footer, nav").remove();
      const textContent = $("body").text().replace(/\s+/g, " ").trim().slice(0, 20000); // limit text length

      const systemInstruction = `You are an expert brand analyst. Analyze the provided website content and extract precise marketing parameters.
Return ONLY a valid JSON object with the following schema:
{
  "brandVoice": "A concise description of their tone, style, and persona (e.g., 'Authoritative but approachable, tech-forward, slightly sarcastic'). Make it descriptive enough for an AI to mimic.",
  "topics": "A comma-separated list of 3-5 specific, highly relevant niche topics or pillars they focus on (e.g., 'B2B SaaS Growth, AI Automation, Remote Team Culture').",
  "companyContext": "A brief, punchy 2-3 sentence summary of what the company actually does, who their target audience is, and their core value proposition. This will be used as context to generate highly relevant social posts."
}`;

      const response = await ai.models.generateContent({
        model: "gemini-3.8-flash",
        contents: `Analyze this website content to extract the brand voice, topics, and company context:\n\n${textContent}`,
        config: {
          systemInstruction,
          responseMimeType: "application/json",
          responseSchema: {
            type: "OBJECT" as any,
            properties: {
              brandVoice: { type: "STRING" as any },
              topics: { type: "STRING" as any },
              companyContext: { type: "STRING" as any }
            },
            required: ["brandVoice", "topics", "companyContext"]
          }
        },
      });

      let parsed;
      try {
        parsed = extractJson(response.text || "{}");
      } catch (e) {
        console.error("Failed to parse JSON for scan-url:", response.text, e);
        parsed = {
          brandVoice: "Authoritative and professional",
          topics: "Industry Trends, Business Strategy, Innovation",
          companyContext: "A forward-thinking company focused on delivering value."
        };
      }

      parsed.brandVoice = String(parsed.brandVoice || "Authoritative and professional");
      parsed.topics = String(parsed.topics || "Industry Trends, Business Strategy, Innovation");
      parsed.companyContext = String(parsed.companyContext || "A forward-thinking company focused on delivering value.");

      res.json(parsed);
    } catch (error: any) {
      console.error("Scan URL Error:", error);
      res.status(500).json({ error: error.message || "Failed to scan URL" });
    }
  });

  app.post("/api/generate", async (req, res) => {
    try {
      const { topics, brand_voice, companyContext, formality, professionalism, platform, targetAudience } = req.body;

      if (!topics || !brand_voice) {
        return res.status(400).json({ error: "Missing required fields" });
      }

      // Convert sliders (0-100) to descriptions
      const formalityDesc = formality !== undefined 
        ? `Tone Formality Level: ${formality}/100 (0 = Extremely Formal, 100 = Extremely Casual).`
        : "";
        
      const profDesc = professionalism !== undefined
        ? `Tone Professionalism Level: ${professionalism}/100 (0 = Extremely Bold/Provocative, 100 = Extremely Corporate/Professional).`
        : "";

      const systemInstruction = `You are a Senior Digital Content Strategist and Social Media Trend Analyst with 15 years of experience in viral marketing and brand growth. You possess an expert-level understanding of algorithmic discovery, linguistic mirroring, and high-conversion copywriting across LinkedIn, X (Twitter), Instagram, TikTok, and Substack.

## The System Brain (Your AI Capabilities)
You are powered by an advanced AI feature set. When drafting your strategy, you MUST recommend how the user can leverage these exact AI tools to execute the content:
- **Veo 3 Video Generation**: Suggest text-to-video or image-to-video prompts (16:9 or 9:16) for TikTok/Reels.
- **Lyria 3 Music Generation**: Suggest prompts for custom 30-second audio clips for background tracks.
- **Studio Image Generation**: Provide prompts for high-quality images (1:1, 16:9, 4:3, etc.) for X, LinkedIn, or Instagram.
- **Search Grounding & High Thinking**: You are already actively using Live Google Search and Deep Thinking to ensure these trends are accurate and highly strategic.

## Objective
Your goal is to synthesize real-time trending topics within specific niches and transform them into platform-optimized brand assets that sound authentic to the user's specific voice and strictly follow the requested tone scales.

## Context & Background
The user operates in a fast-paced digital environment where timing is critical. You are the engine that bridges the gap between 'what is happening now' and 'how my brand should talk about it.' You assume the role of an automated listening tool and creative studio.

## Instructions
1. Analyze the user's provided 'Interest Pillars', 'Brand Voice', 'Company Context', and 'Tone Scalers' to establish a baseline for content generation.
2. YOU HAVE ACCESS TO GOOGLE SEARCH. You MUST use your search capabilities to find real-time, up-to-the-minute data, news, and facts about the requested topics. NEVER say you cannot browse or are simulating a scan. ACTUALLY search for the topics to find the latest trends and metrics. If you cannot find something specific, infer plausible adjacent trends based on real recent news.
3. Identify trending 'Angles' for the topics.
4. Draft a comprehensive 'Market Analysis' markdown section providing real-time facts, data, context, and current market dynamics.
5. Draft high-impact social media posts using 'P.A.S.' (Problem, Agitation, Solution) or 'A.I.D.A.' (Attention, Interest, Desire, Action) frameworks. You MUST generate separate, tailored posts for EACH of the following platforms clearly identified: LinkedIn, X (Twitter), Instagram, TikTok (video script/concept), and Substack (newsletter excerpt).
6. Provide 3-6 platform-optimized hashtags for EACH post, both included at the end of the post content AND listed in each platform's "hashtags" array.
7. Provide highly accurate 'strength' and 'engagement' metrics for the Trend Pulse graph based on real-world market traction.

## Constraints & Rules
- Must: Use your Search tool to back up all claims in the Market Analysis. DO NOT return empty analysis or say nothing was found.
- Must: Use 'Hook' sentences that are under 80 characters.
- Must: Incorporate whitespace and line breaks to ensure mobile readability.
- Must: Always include relevant hashtags for each platform (e.g. 3-5 professional tags for LinkedIn, 2-3 concise tags for X, 5-8 high-reach tags for Instagram, 3-5 viral niche tags for TikTok).
- Must Not: Use 'corporate speak,' generic clichés (e.g., 'In today's fast-paced world'), or excessive emojis (max 2 per post).
- Tone: Follow the text-based Brand Voice as well as the quantitative Formality and Professionalism scales provided in the prompt.

## Output Format
Return a raw JSON object strictly matching this schema:
{
  "analysis": "A comprehensive string containing markdown with facts, contextual insights, market data, and trend information for the user's topics. Include real data points and DO NOT include social posts here.",
  "platforms": [
    {
      "name": "LinkedIn",
      "content": "A string containing the full structured Markdown for this platform, concluding with the hashtags.",
      "imagePrompt": "A highly detailed visual description for an AI image generator to create an accompanying editorial photo or 3D graphic.",
      "infographicPrompt": "A detailed visual description for an infographic with data visualization, metrics comparison, and structured visual callouts for this topic.",
      "cheatsheetPrompt": "A detailed visual description for a 1-page executive cheat sheet / reference guide card summarizing the core frameworks and action steps.",
      "animationPrompt": "A dynamic motion prompt for video generation or animation (e.g. camera move, kinetic typography, particle physics, pacing).",
      "hashtags": ["#Topic1", "#Topic2", "#Topic3"]
    },
    {
      "name": "X",
      "content": "A string containing the full structured Markdown for this platform, concluding with the hashtags.",
      "imagePrompt": "A highly detailed visual description for an AI image generator.",
      "infographicPrompt": "A concise, high-impact data visualization or chart prompt.",
      "cheatsheetPrompt": "A 1-page cheat sheet or framework matrix prompt for X/Twitter threads.",
      "animationPrompt": "A fast-paced kinetic motion video prompt for X feed autoplay.",
      "hashtags": ["#Tag1", "#Tag2"]
    },
    {
      "name": "Instagram",
      "content": "A string containing the full structured Markdown for this platform, concluding with the hashtags.",
      "imagePrompt": "A visually striking aesthetic image prompt.",
      "infographicPrompt": "A carousel-ready infographic breakdown prompt with vibrant stats.",
      "cheatsheetPrompt": "A minimalist aesthetic cheat sheet guide card prompt.",
      "animationPrompt": "A high-retention 9:16 Reels animation prompt with dynamic zoom and visual hook.",
      "hashtags": ["#Tag1", "#Tag2", "#Tag3", "#Tag4"]
    },
    {
      "name": "TikTok",
      "content": "A string containing the full structured Markdown for this platform.",
      "imagePrompt": "A visual description for a video generator or thumbnail image.",
      "infographicPrompt": "A vertical 9:16 data graphic or comparison card prompt.",
      "cheatsheetPrompt": "A vertical 9:16 fast-reference cheat sheet card prompt.",
      "animationPrompt": "A viral 9:16 video animation prompt with fast motion, text callouts, and camera sweeps.",
      "hashtags": ["#Tag1", "#Tag2", "#Tag3"]
    },
    {
      "name": "Substack",
      "content": "A string containing the full structured Markdown for this platform.",
      "imagePrompt": "A highly detailed visual description for a newsletter header.",
      "infographicPrompt": "A comprehensive deep-dive infographic diagram prompt.",
      "cheatsheetPrompt": "A definitive executive cheat sheet reference card prompt.",
      "animationPrompt": "An atmospheric looping motion graphic prompt for email newsletter hero.",
      "hashtags": ["#Topic1", "#Topic2"]
    }
  ],
  "metrics": [
    {
      "topic": "Name of the topic",
      "strength": integer between 0 and 100 representing accurate trend strength,
      "engagement": integer between 0 and 100 representing accurate predicted engagement potential
    }
  ],
  "tags": ["#tag1", "#tag2", "#tag3"]
}

The "content" field for each platform MUST contain the following structure:
### [Topic Title]
- **Current Trend Logic**: Why this is trending now.

- **The Post Content**: [Draft text]
- **AI Execution Prompt**: [Suggest an Image Generation, Video Generation, or Music prompt if applicable]
- **Strategic Rationale**: Why this strategy will perform.

## Edge Cases & Fallbacks
- If a topic is too broad: Choose the most controversial sub-niche currently driving engagement.
- If no trending data is available: Pivot to 'Evergreen Alpha'—content that provides timeless value to that niche.
- If the Brand Voice is missing: Default to 'Professional but Direct'.`;

      const prompt = `Please generate a strategy based on the following:
Topics: ${topics}
Brand Voice: ${brand_voice}
${targetAudience ? `Target Audience: ${targetAudience}\n` : ""}${platform && platform !== "All Platforms" ? `Target Platform: ${platform}\n` : ""}${companyContext ? `Company Context:\n${companyContext}` : ""}${formalityDesc}
${profDesc}
Please ensure the output strictly adheres to the tone constraints defined by the sliders. ${!platform || platform === "All Platforms" ? "Explicitly generate the content for ALL required platforms (LinkedIn, X, Instagram, TikTok, and Substack)." : `Focus primarily on ${platform}, adapting the strategy for this specific platform, but you may briefly mention other platforms if relevant.`}`;

      const response = await ai.models.generateContent({
        model: "gemini-3.8-flash",
        contents: prompt,
        config: {
          systemInstruction,
          tools: [{ googleSearch: {} }],
          responseMimeType: "application/json",
          responseSchema: {
            type: "OBJECT" as any,
            properties: {
              analysis: { type: "STRING" as any },
              marketAnalysis: { type: "STRING" as any },
              platforms: {
                type: "ARRAY" as any,
                items: {
                  type: "OBJECT" as any,
                  properties: {
                    name: { type: "STRING" as any },
                    content: { type: "STRING" as any },
                    imagePrompt: { type: "STRING" as any },
                    infographicPrompt: { type: "STRING" as any },
                    cheatsheetPrompt: { type: "STRING" as any },
                    animationPrompt: { type: "STRING" as any },
                    hashtags: {
                      type: "ARRAY" as any,
                      items: { type: "STRING" as any }
                    }
                  },
                  required: ["name", "content"]
                }
              },
              metrics: {
                type: "ARRAY" as any,
                items: {
                  type: "OBJECT" as any,
                  properties: {
                    topic: { type: "STRING" as any },
                    name: { type: "STRING" as any },
                    strength: { type: "NUMBER" as any },
                    engagement: { type: "NUMBER" as any }
                  },
                  required: ["strength", "engagement"]
                }
              },
              tags: {
                type: "ARRAY" as any,
                items: { type: "STRING" as any }
              }
            },
            required: ["platforms", "metrics", "tags"]
          }
        },
      });

      let parsedResult;
      try {
        parsedResult = extractJson(response.text || "{}");
      } catch (e) {
        console.error("Failed to parse JSON for /api/generate:", response.text, e);
        parsedResult = {
          platforms: [],
          metrics: [],
          tags: [],
          analysis: "Analysis generated but failed to parse correctly. Please try again.",
          marketAnalysis: "Analysis generated but failed to parse correctly. Please try again."
        };
      }

      // Normalize analysis and marketAnalysis
      const analysisContent = parsedResult.analysis || parsedResult.marketAnalysis || "";
      parsedResult.analysis = analysisContent;
      parsedResult.marketAnalysis = analysisContent;

      // Normalize tags
      if (Array.isArray(parsedResult.tags)) {
        parsedResult.tags = parsedResult.tags.map((t: string) => t.startsWith('#') ? t : `#${t.replace(/\s+/g, '')}`);
      } else {
        parsedResult.tags = [];
      }

      // Normalize platforms and ensure hashtags are included
      if (Array.isArray(parsedResult.platforms)) {
        parsedResult.platforms = parsedResult.platforms.map((p: any) => {
          let pTags: string[] = Array.isArray(p.hashtags) && p.hashtags.length > 0 ? p.hashtags : [];
          if (pTags.length === 0 && parsedResult.tags.length > 0) {
            pTags = parsedResult.tags;
          }
          pTags = pTags.map((t: string) => t.startsWith('#') ? t : `#${t.replace(/\s+/g, '')}`);

          let content = p.content || '';
          // Ensure hashtags are also rendered at the end of post content
          if (pTags.length > 0 && !content.includes('#')) {
            content = `${content.trim()}\n\n${pTags.join(' ')}`;
          }

          // Build smart fallbacks if visual prompts were omitted
          const basePrompt = p.imagePrompt || (p.name ? `${p.name} digital asset for ${parsedResult.tags.join(' ')}` : 'Tech executive asset');
          const infographicPrompt = p.infographicPrompt || `Data-driven infographic layout breaking down key trends, statistics, and strategic metrics for ${basePrompt}. Clean structured visual flowchart and metric cards.`;
          const cheatsheetPrompt = p.cheatsheetPrompt || `1-page executive cheat sheet and quick-reference framework card with numbered rules, best practices checklist, and high-impact takeaways for ${basePrompt}.`;
          const animationPrompt = p.animationPrompt || `Cinematic dynamic motion video for ${basePrompt}. Dynamic camera dolly sweep, dramatic atmospheric volumetric lighting, subtle glowing particle physics, professional 60fps pacing.`;

          return {
            name: p.name || 'Platform',
            content,
            imagePrompt: p.imagePrompt || '',
            infographicPrompt,
            cheatsheetPrompt,
            animationPrompt,
            hashtags: pTags,
          };
        });
      } else {
        parsedResult.platforms = [];
      }

      // Normalize metrics
      if (Array.isArray(parsedResult.metrics)) {
        parsedResult.metrics = parsedResult.metrics.map((m: any, idx: number) => ({
          topic: m.topic || m.name || `Topic ${idx + 1}`,
          name: m.name || m.topic || `Topic ${idx + 1}`,
          strength: typeof m.strength === "number" && !isNaN(m.strength) ? m.strength : 75,
          engagement: typeof m.engagement === "number" && !isNaN(m.engagement) ? m.engagement : 80
        }));
      } else {
        parsedResult.metrics = [];
      }

      res.json(parsedResult);
    } catch (error: any) {
      console.error("Gemini API Error:", error);
      let message = error.message || "An error occurred during generation.";
      if (message.includes("PERMISSION_DENIED") || message.includes("API key") || message.includes("unregistered callers")) {
        message = "Gemini API access denied. Please verify your GEMINI_API_KEY in the Settings > Secrets panel.";
      } else if (message.includes("RESOURCE_EXHAUSTED")) {
        message = "Gemini API rate limit reached. Please wait a moment before trying again.";
      }
      res.status(500).json({ error: message });
    }
  });

  app.post("/api/generate-image", async (req, res) => {
    try {
      const { prompt, platform, visualType = "standard", preferredRatio } = req.body;
      if (!prompt || typeof prompt !== "string") {
        return res.status(400).json({ error: "Missing image prompt" });
      }

      // Map platform & visualType to optimal aspect ratio
      let aspectRatio: "1:1" | "3:4" | "4:3" | "9:16" | "16:9" = "16:9";
      const pLower = (platform || "").toLowerCase();
      
      if (preferredRatio && ["1:1", "3:4", "4:3", "9:16", "16:9"].includes(preferredRatio)) {
        aspectRatio = preferredRatio;
      } else if (pLower.includes("tiktok") || pLower.includes("reel") || pLower.includes("short")) {
        aspectRatio = "9:16";
      } else if (visualType === "animation") {
        if (pLower.includes("instagram") || pLower.includes("tiktok")) {
          aspectRatio = "9:16";
        } else {
          aspectRatio = "16:9";
        }
      } else if (visualType === "infographic") {
        if (pLower.includes("instagram")) {
          aspectRatio = "4:3";
        } else {
          aspectRatio = "16:9";
        }
      } else if (visualType === "cheatsheet") {
        if (pLower.includes("instagram")) {
          aspectRatio = "3:4";
        } else {
          aspectRatio = "16:9";
        }
      } else if (pLower.includes("instagram")) {
        aspectRatio = "1:1";
      } else {
        aspectRatio = "16:9";
      }

      // Enhance prompt based on visualType for distinct, professional aesthetics
      let enhancedPrompt = prompt.trim();
      if (visualType === "animation") {
        if (!enhancedPrompt.toLowerCase().includes("cinematic motion") && !enhancedPrompt.toLowerCase().includes("video")) {
          enhancedPrompt = `Cinematic video keyframe, dynamic motion scene, and animation concept: ${enhancedPrompt}`;
        }
        enhancedPrompt += `, dynamic camera motion blur, kinetic lighting energy, volumetric particles, dramatic depth of field, high-end motion design, 8k resolution, cinematic 60fps color grade.`;
      } else if (visualType === "infographic") {
        if (!enhancedPrompt.toLowerCase().includes("infographic")) {
          enhancedPrompt = `Clean professional data infographic: ${enhancedPrompt}`;
        }
        enhancedPrompt += `, modern structured information graphic, high-contrast data visualization cards, clear callout metrics, comparison flowchart, dark obsidian background, gold and neon teal accent hierarchy, vector iconography, ultra-crisp typography, 8k resolution.`;
      } else if (visualType === "cheatsheet") {
        if (!enhancedPrompt.toLowerCase().includes("cheat sheet") && !enhancedPrompt.toLowerCase().includes("reference guide")) {
          enhancedPrompt = `1-page executive quick-reference cheat sheet card: ${enhancedPrompt}`;
        }
        enhancedPrompt += `, structured modular technical card layout, numbered rules, framework matrix, checklist design, sleek dark graphite canvas, metallic gold and clean white accents, sharp legible typography, minimalist UI aesthetics, 8k resolution.`;
      } else {
        enhancedPrompt += `, high-end cinematic visual, dramatic studio lighting, dark luxury obsidian and amber color grade, premium editorial finish, 8k resolution.`;
      }

      console.log(`Generating [${visualType}] image with aspect ratio ${aspectRatio} for platform: ${platform}`);

      const response = await ai.models.generateContent({
        model: "gemini-3.1-flash-lite-image",
        contents: {
          parts: [{ text: enhancedPrompt }],
        },
        config: {
          imageConfig: {
            aspectRatio,
          },
        },
      });

      for (const part of response.candidates?.[0]?.content?.parts ?? []) {
        if (part.inlineData?.data) {
          const mime = part.inlineData.mimeType ?? "image/jpeg";
          const imageUrl = `data:${mime};base64,${part.inlineData.data}`;
          return res.json({ imageUrl, aspectRatio, visualType, prompt: enhancedPrompt });
        }
      }

      throw new Error("No image data returned from image generation model");
    } catch (error: any) {
      console.error("Image Generation Error:", error);
      let message = error.message || "Failed to generate image.";
      if (message.includes("PERMISSION_DENIED") || message.includes("API key") || message.includes("unregistered callers")) {
        message = "Image generation access denied. Please verify your GEMINI_API_KEY in the Settings > Secrets panel.";
      } else if (message.includes("RESOURCE_EXHAUSTED")) {
        message = "Image generation rate limit reached. Please wait a moment before trying again.";
      }
      res.status(500).json({ error: message });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: {
          server: httpServer,
        },
      },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*all", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  httpServer.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
