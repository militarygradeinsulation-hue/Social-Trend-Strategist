# System Brain & Features Roadmap

The user has requested the integration of the following AI capabilities into the "System Brain". We have updated the core strategy prompt to suggest execution using these features, and they are recorded here for future implementation:

## Multi-Modal Generation
- **Image Generation & Editing**: Use `gemini-3.1-flash-image-preview` and `gemini-3-pro-image-preview` for generating and editing images with aspect ratio control (1:1, 16:9, 9:16, etc.).
- **Video Generation**: Use `veo-3.1-fast-generate-preview` to generate video from text or animate images (16:9 or 9:16).
- **Music Generation**: Use `lyria-3-clip-preview` (up to 30s) or `lyria-3-pro-preview` (full tracks) for custom audio.

## Multi-Modal Understanding
- **Image/Video Analysis**: Use `gemini-3.1-pro-preview` to analyze visual content.
- **Audio Transcription**: Use `gemini-3.5-flash` for speech-to-text.

## Intelligence & Real-Time
- **Search Grounding**: Use `gemini-3.5-flash` (or pro) with the `googleSearch` tool for live data.
- **High Thinking**: Use `gemini-3.1-pro-preview` with `thinkingLevel: "HIGH"` for complex reasoning.
- **Low-Latency**: Use `gemini-3.1-flash-lite` for fast tasks.
- **Voice Conversations**: Use `gemini-3.1-flash-live-preview` for real-time voice interactions.

## Infrastructure
- **Database & Auth**: Connect to Firebase/Firestore for data persistence and Google Sign-in.
