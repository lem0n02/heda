import { GoogleGenAI, Type } from '@google/genai';
import { PlatformType } from '../../../src/types/index';

export interface VideoContentAnalysis {
  summary: string;
  main_subject: string;
  main_action: string;
  emotion: string;
  tone: string;
  strongest_moment: string;
  audience: string;
}

export interface AiGeneratedAllPlatforms {
  analysis?: VideoContentAnalysis;
  youtube: {
    title: string;
    description: string;
    hashtags: string[];
  };
  instagram: {
    caption: string;
    hashtags: string[];
  };
  facebook: {
    caption: string;
    hashtags: string[];
  };
  tiktok: {
    caption: string;
    hashtags: string[];
  };
}

export interface VideoAnalysisInput {
  fileName: string;
  duration?: number;
  resolution?: string;
  aspectRatio?: string;
  contextPrompt?: string;
  previewFrameBase64?: string;
  framesBase64?: string[]; // Multiple captured chronological frames (beginning, middle, payoff)
  language?: 'en' | 'bn';
  tone?: string;
}

export class GeminiService {
  private ai: GoogleGenAI | null = null;

  public isConfigured(): boolean {
    return !!process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim().length > 0;
  }

  private getClient(): GoogleGenAI {
    const key = process.env.GEMINI_API_KEY?.trim();
    if (!key) {
      throw new Error('GEMINI_NOT_CONFIGURED: Gemini API is not configured. Please configure your API key or write captions manually.');
    }
    if (!this.ai) {
      this.ai = new GoogleGenAI({
        apiKey: key,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build'
          }
        }
      });
    }
    return this.ai;
  }

  /**
   * Two-stage visual understanding and platform-native content generation
   */
  public async generateAllPlatformContent(
    input: VideoAnalysisInput,
    modelName: string = 'gemini-3.7-flash'
  ): Promise<{ content: AiGeneratedAllPlatforms; model: string; isFallback?: boolean; note?: string }> {
    if (!this.isConfigured()) {
      return {
        content: this.getFallbackContent(input),
        model: 'template_fallback',
        isFallback: true,
        note: 'Gemini API key is not configured. Using platform-native templates. You can edit all fields manually.'
      };
    }

    const ai = this.getClient();

    const systemInstruction = `You are an elite short-form video director, social media algorithm specialist, and viral copywriter.
Your task is to analyze short video content and produce accurate, compelling, platform-tailored titles, captions, and hashtags.

==================================================
TWO-STAGE PROCESS (EXECUTE BOTH INTERNALLY)
==================================================

STAGE 1 — VIDEO CONTENT UNDERSTANDING:
Carefully analyze the provided video frames, file context, and creator notes:
1. What is physically happening in the video?
2. Who or what is the main subject (person, animal, object, animation)?
3. What are the key actions from beginning to middle to climax/payoff?
4. What is the emotional core (funny, cute, scary, educational, wholesome, cinematic, suspenseful)?
5. What is the single strongest/peak moment?
6. Who is the target audience?
CRITICAL: Do NOT invent fake events or hallucinate. Ground your understanding strictly in what is visible in the frames and stated in the context.

STAGE 2 — PLATFORM-SPECIFIC CONTENT GENERATION:
Using the deep narrative understanding from Stage 1, generate platform-tailored copy:

1. YouTube Shorts:
   - Title: High CTR, highly descriptive of the ACTUAL unique event in the video.
     * GOOD: "The Ghost Came to Scare Everyone… Then Saw the Toy 👻😂"
     * BANNED: Generic AI clichés like "Watch This Incredible Moment!", "Something Amazing Happened!", "Funny Video You Won't Believe 😂".
     * Keep concise (strictly under 90 characters). Naturally includes "#Shorts".
   - Description: Short, engaging hook summarizing the video with a call to subscribe.
   - Hashtags: 4-6 relevant hashtags starting with '#' (must include #shorts, #viral, and topic-specific tags).

2. Instagram Reels:
   - Caption: Visual first-line hook that stops scrolling, spaced line breaks, engaging conversational micro-story/value nugget, and a clear engagement question or CTA.
   - Hashtags: 8-12 niche & trending hashtags starting with '#'.

3. Facebook Reels:
   - Caption: Relational, natural storytelling tone that sparks comments and shares among friends and communities.
   - Hashtags: 4-6 focused hashtags starting with '#'.

4. TikTok:
   - Caption: Punchy, trend-aware, high-energy 1-2 sentence hook or intriguing question.
   - Hashtags: 5-8 tags starting with '#' including #fyp, #trend, and niche keywords.

==================================================
LANGUAGE & TONE:
==================================================
- Primary Output Language: ${input.language === 'bn' ? 'Bangla (Bengali) or natural bilingual Banglish if appropriate for social media' : 'English'}.
- Tone: ${input.tone || 'engaging, authentic, and platform-native'}.
- Return strictly valid structured JSON matching the provided schema.`;

    const promptText = `Analyze this uploaded short video and generate dedicated platform content:
- File Name: ${input.fileName}
- Duration: ${input.duration ? `${Math.round(input.duration)} seconds` : 'Short (< 60s)'}
- Aspect Ratio: ${input.aspectRatio || '9:16 vertical short'}
- Resolution: ${input.resolution || '1080x1920'}
- Creator's Notes / Topic Context: ${input.contextPrompt || 'Short video uploaded for multi-platform distribution'}

Analyze the visual frames carefully. First output the video analysis, then generate platform-native copy for YouTube, Instagram, Facebook, and TikTok.`;

    // Assemble multimodal parts (supporting multiple chronological keyframes)
    const contents: any[] = [];
    const framesToProcess: string[] = [];

    if (input.framesBase64 && input.framesBase64.length > 0) {
      framesToProcess.push(...input.framesBase64);
    } else if (input.previewFrameBase64) {
      framesToProcess.push(input.previewFrameBase64);
    }

    for (let i = 0; i < Math.min(framesToProcess.length, 4); i++) {
      const cleanBase64 = framesToProcess[i].replace(/^data:image\/\w+;base64,/, '');
      contents.push({
        inlineData: {
          mimeType: 'image/jpeg',
          data: cleanBase64
        }
      });
    }

    contents.push({ text: promptText });

    const responseSchema = {
      type: Type.OBJECT,
      properties: {
        analysis: {
          type: Type.OBJECT,
          properties: {
            summary: { type: Type.STRING },
            main_subject: { type: Type.STRING },
            main_action: { type: Type.STRING },
            emotion: { type: Type.STRING },
            tone: { type: Type.STRING },
            strongest_moment: { type: Type.STRING },
            audience: { type: Type.STRING }
          },
          required: ['summary', 'main_subject', 'main_action', 'emotion', 'tone', 'strongest_moment', 'audience']
        },
        youtube: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            description: { type: Type.STRING },
            hashtags: {
              type: Type.ARRAY,
              items: { type: Type.STRING }
            }
          },
          required: ['title', 'description', 'hashtags']
        },
        instagram: {
          type: Type.OBJECT,
          properties: {
            caption: { type: Type.STRING },
            hashtags: {
              type: Type.ARRAY,
              items: { type: Type.STRING }
            }
          },
          required: ['caption', 'hashtags']
        },
        facebook: {
          type: Type.OBJECT,
          properties: {
            caption: { type: Type.STRING },
            hashtags: {
              type: Type.ARRAY,
              items: { type: Type.STRING }
            }
          },
          required: ['caption', 'hashtags']
        },
        tiktok: {
          type: Type.OBJECT,
          properties: {
            caption: { type: Type.STRING },
            hashtags: {
              type: Type.ARRAY,
              items: { type: Type.STRING }
            }
          },
          required: ['caption', 'hashtags']
        }
      },
      required: ['analysis', 'youtube', 'instagram', 'facebook', 'tiktok']
    };

    try {
      const response = await ai.models.generateContent({
        model: modelName,
        contents: { parts: contents },
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema
        }
      });

      const rawText = response.text?.trim() || '{}';
      let parsed: AiGeneratedAllPlatforms = JSON.parse(rawText);

      // AI Quality Validation & Single Corrective Retry
      const isValid = this.validateGeneratedContent(parsed);
      if (!isValid) {
        console.warn('AI Output failed strict quality validation. Attempting single corrective refinement...');
        const retryResponse = await ai.models.generateContent({
          model: modelName,
          contents: {
            parts: [
              ...contents,
              { text: `The previous output lacked specific video grounding or had incomplete fields. Re-generate high-quality, specific copy describing the exact video events without generic clichés.` }
            ]
          },
          config: {
            systemInstruction,
            responseMimeType: 'application/json',
            responseSchema
          }
        });
        const retryText = retryResponse.text?.trim() || rawText;
        parsed = JSON.parse(retryText);
      }

      // Ensure hashtags format starts with '#'
      this.sanitizeHashtags(parsed);

      return {
        content: parsed,
        model: modelName,
        isFallback: false
      };
    } catch (err: any) {
      console.error('Gemini generateAllPlatformContent error:', err);
      const errMsg = err?.message || String(err);

      // Check quota exhaustion
      if (errMsg.includes('429') || errMsg.includes('RESOURCE_EXHAUSTED') || errMsg.includes('quota') || errMsg.includes('rate limit')) {
        throw new Error('QUOTA_EXHAUSTED: Gemini free usage limit has been reached. Please try again later.');
      }

      if (errMsg.includes('API_KEY_INVALID') || errMsg.includes('API key not valid')) {
        throw new Error('INVALID_API_KEY: Invalid Gemini API key. Please check your configuration.');
      }

      // Safe fallback with informative note
      return {
        content: this.getFallbackContent(input),
        model: 'template_fallback',
        isFallback: true,
        note: `AI generation notice: ${errMsg.slice(0, 120)}. Using platform-native templates.`
      };
    }
  }

  /**
   * Regenerate content for a specific single platform without affecting others
   */
  public async regenerateSinglePlatform(
    platform: PlatformType,
    customInstructions: string,
    currentContent: Record<string, any>,
    videoInput: VideoAnalysisInput,
    modelName: string = 'gemini-3.7-flash'
  ): Promise<any> {
    if (!this.isConfigured()) {
      return currentContent;
    }

    const ai = this.getClient();

    const systemInstruction = `You are a dedicated ${platform.toUpperCase()} content strategist.
Your task is to rewrite and optimize the copy specifically for ${platform} based on the user's instructions while keeping it grounded in the video narrative.
User Custom Instructions: "${customInstructions}"
Format all hashtags with a leading '#'.
Avoid generic clickbait clichés. Return strictly valid JSON.`;

    const promptText = `Video details:
- File Name: ${videoInput.fileName}
- Topic Context: ${videoInput.contextPrompt || 'Short video'}
- Current ${platform.toUpperCase()} Content: ${JSON.stringify(currentContent)}

Apply the user's custom instructions to regenerate only the ${platform.toUpperCase()} content:`;

    const schemaProperties: Record<string, any> = {};
    const requiredFields: string[] = [];

    if (platform === 'youtube') {
      schemaProperties.title = { type: Type.STRING };
      schemaProperties.description = { type: Type.STRING };
      schemaProperties.hashtags = { type: Type.ARRAY, items: { type: Type.STRING } };
      requiredFields.push('title', 'description', 'hashtags');
    } else {
      schemaProperties.caption = { type: Type.STRING };
      schemaProperties.hashtags = { type: Type.ARRAY, items: { type: Type.STRING } };
      requiredFields.push('caption', 'hashtags');
    }

    try {
      const response = await ai.models.generateContent({
        model: modelName,
        contents: promptText,
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: schemaProperties,
            required: requiredFields
          }
        }
      });

      const rawText = response.text?.trim() || '{}';
      const parsed = JSON.parse(rawText);

      if (parsed.hashtags && Array.isArray(parsed.hashtags)) {
        parsed.hashtags = parsed.hashtags.map((tag: string) => tag.startsWith('#') ? tag : `#${tag}`);
      }

      return parsed;
    } catch (err: any) {
      console.error(`Gemini regenerateSinglePlatform (${platform}) error:`, err);
      const errMsg = err?.message || String(err);
      if (errMsg.includes('429') || errMsg.includes('RESOURCE_EXHAUSTED') || errMsg.includes('quota')) {
        throw new Error('QUOTA_EXHAUSTED: Gemini free usage limit has been reached. Please try again later.');
      }
      return currentContent;
    }
  }

  /**
   * Validates quality of generated output
   */
  private validateGeneratedContent(content: AiGeneratedAllPlatforms): boolean {
    if (!content || !content.youtube || !content.instagram || !content.facebook || !content.tiktok) {
      return false;
    }

    // Title validation
    if (!content.youtube.title || content.youtube.title.trim().length < 5) return false;
    
    // Check for banned generic titles
    const bannedTitles = [
      'funny video you won\'t believe',
      'something amazing happened',
      'watch this incredible moment',
      'you won\'t believe what happened',
      'amazing short video',
      'viral video'
    ];
    const lowerTitle = content.youtube.title.toLowerCase();
    if (bannedTitles.some(banned => lowerTitle === banned || lowerTitle.startsWith(banned))) {
      return false;
    }

    // Captions validation
    if (!content.instagram.caption || content.instagram.caption.trim().length < 5) return false;
    if (!content.facebook.caption || content.facebook.caption.trim().length < 5) return false;
    if (!content.tiktok.caption || content.tiktok.caption.trim().length < 5) return false;

    return true;
  }

  private sanitizeHashtags(content: AiGeneratedAllPlatforms) {
    const fixList = (tags: string[]) => {
      if (!Array.isArray(tags)) return [];
      return tags.map(t => (typeof t === 'string' && !t.startsWith('#')) ? `#${t.trim()}` : t.trim()).filter(Boolean);
    };

    if (content.youtube?.hashtags) content.youtube.hashtags = fixList(content.youtube.hashtags);
    if (content.instagram?.hashtags) content.instagram.hashtags = fixList(content.instagram.hashtags);
    if (content.facebook?.hashtags) content.facebook.hashtags = fixList(content.facebook.hashtags);
    if (content.tiktok?.hashtags) content.tiktok.hashtags = fixList(content.tiktok.hashtags);
  }

  public getFallbackContent(input: VideoAnalysisInput): AiGeneratedAllPlatforms {
    const cleanName = input.fileName.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' ');
    const baseTopic = input.contextPrompt || cleanName || 'Short Video';
    
    return {
      analysis: {
        summary: `Video featuring ${baseTopic}`,
        main_subject: baseTopic,
        main_action: 'Short form visual showcase',
        emotion: 'Engaging & entertaining',
        tone: input.tone || 'Engaging',
        strongest_moment: 'Video climax & payoff',
        audience: 'Short video viewers across YouTube, Instagram, Facebook, TikTok'
      },
      youtube: {
        title: `${baseTopic.slice(0, 75)} #Shorts`,
        description: `Watch this short video: ${baseTopic}! Subscribe for daily fresh shorts and reels.`,
        hashtags: ['#shorts', '#viral', '#trending', '#creator']
      },
      instagram: {
        caption: `Wait until you see this! ✨\n\n${baseTopic}\n\nDrop a ❤️ if you enjoyed this! What do you think? Let me know in the comments below.`,
        hashtags: ['#reelsinstagram', '#reelsvideo', '#viralreels', '#trending', '#explorepage', '#instadaily']
      },
      facebook: {
        caption: `Wanted to share this moment with everyone! 😊\n\n${baseTopic}\n\nShare with a friend who would enjoy this!`,
        hashtags: ['#facebookreels', '#reels', '#viral', '#dailyreels']
      },
      tiktok: {
        caption: `Check this out! 👀 ${baseTopic}`,
        hashtags: ['#fyp', '#foryou', '#foryoupage', '#viral', '#trending']
      }
    };
  }
}

export const geminiService = new GeminiService();
