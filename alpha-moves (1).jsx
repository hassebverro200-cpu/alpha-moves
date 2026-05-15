import { useState, useRef, useEffect } from "react";

const GENRES = [
  { id: "fantasy", label: "Fantasy", icon: "✦", color: "#a78bfa" },
  { id: "thriller", label: "Thriller", icon: "◈", color: "#f87171" },
  { id: "romance", label: "Romance", icon: "◇", color: "#f9a8d4" },
  { id: "scifi", label: "Sci-Fi", icon: "◉", color: "#67e8f9" },
  { id: "horror", label: "Horror", icon: "▲", color: "#fb923c" },
  { id: "adventure", label: "Adventure", icon: "◆", color: "#4ade80" },
];

const VOICES_CONFIG = [
  { id: "narrator", label: "Epic Narrator", pitch: 0.85, rate: 0.88 },
  { id: "dramatic", label: "Dramatic", pitch: 0.75, rate: 0.82 },
  { id: "whisper", label: "Mysterious", pitch: 1.05, rate: 0.75 },
  { id: "energetic", label: "Energetic", pitch: 1.1, rate: 1.05 },
];

export default function AlphaMoves() {
  const [genre, setGenre] = useState("fantasy");
  const [prompt, setPrompt] = useState("");
  const [story, setStory] = useState("");
  const [loading, setLoading] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [voiceIdx, setVoiceIdx] = useState(0);
  const [progress, setProgress] = useState(0);
  const [charIdx, setCharIdx] = useState(0);
  const [availVoices, setAvailVoices] = useState([]);
  const utterRef = useRef(null);
  const intervalRef = useRef(null);
  const storyRef = useRef(story);
  storyRef.current = story;

  useEffect(() => {
    const load = () => setAvailVoices(window.speechSynthesis.getVoices());
    load();
    window.speechSynthesis.onvoiceschanged = load;
    return () => { window.speechSynthesis.cancel(); clearInterval(intervalRef.current); };
  }, []);

  const pickVoice = () => {
    const preferred = ["Google UK English Male", "Google UK English Female", "Microsoft David", "Alex", "Daniel"];
    for (const name of preferred) {
      const v = availVoices.find(v => v.name.includes(name.split(" ")[0]));
      if (v) return v;
    }
    return availVoices.find(v => v.lang.startsWith("en")) || availVoices[0] || null;
  };

  const generateStory = async () => {
    if (!prompt.trim()) return;
    setLoading(true);
    setStory("");
    setProgress(0);
    setCharIdx(0);
    window.speechSynthesis.cancel();
    setPlaying(false);

    const genreLabel = GENRES.find(g => g.id === genre)?.label || "Fantasy";

    try {
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 1000,
          messages: [{
            role: "user",
            content: `You are Alpha Moves — an elite cinematic story narrator. Write a short, gripping ${genreLabel} story narration (150–200 words) for voice acting based on this theme: "${prompt}". 

Rules:
- Write as a vivid spoken narration, not a script with stage directions
- Use dramatic, evocative language perfect for voice performance
- Start with a powerful hook line
- No character dialogue tags, just pure narrative voice
- End with a cliffhanger or haunting final line
- Output ONLY the narration text, nothing else`
          }]
        })
      });
      const data = await res.json();
      const text = data.content?.[0]?.text || "Story could not be generated. Please try again.";
      setStory(text);
    } catch {
      setStory("Connection lost in the void... Please check your network and try again.");
    }
    setLoading(false);
  };

  const speakStory = () => {
    const text = storyRef.current;
    if (!text) return;
    window.speechSynthesis.cancel();
    clearInterval(intervalRef.current);

    const utter = new SpeechSynthesisUtterance(text);
    const vc = VOICES_CONFIG[voiceIdx];
    const voice = pickVoice();
    if (voice) utter.voice = voice;
    utter.pitch = vc.pitch;
    utter.rate = vc.rate;
    utter.volume = 1;

    const totalChars = text.length;
    let elapsed = 0;
    const estDuration = (totalChars / 14) / vc.rate * 1000;

    utter.onstart = () => {
      setPlaying(true);
      setCharIdx(0);
      intervalRef.current = setInterval(() => {
        elapsed += 120;
        const p = Math.min((elapsed / estDuration) * 100, 98);
        setProgress(p);
        setCharIdx(Math.floor((p / 100) * totalChars));
      }, 120);
    };
    utter.onend = () => {
      setPlaying(false);
      setProgress(100);
      setCharIdx(totalChars);
      clearInterval(intervalRef.current);
    };
    utter.onerror = () => {
      setPlaying(false);
      clearInterval(intervalRef.current);
    };
    utterRef.current = utter;
    window.speechSynthesis.speak(utter);
  };

  const stopSpeech = () => {
    window.speechSynthesis.cancel();
    clearInterval(intervalRef.current);
    setPlaying(false);
    setProgress(0);
    setCharIdx(0);
  };

  const selectedGenre = GENRES.find(g => g.id === genre);

  return (
    <div style={{
      minHeight: "100vh",
      background: "#0a0908",
      fontFamily: "'Georgia', serif",
      color: "#e8e0d4",
      padding: "0",
      position: "relative",
      overflow: "hidden"
    }}>
      {/* Ambient background */}
      <div style={{
        position: "fixed", inset: 0, pointerEvents: "none",
        background: `radial-gradient(ellipse 80% 50% at 50% -20%, ${selectedGenre?.color}18 0%, transparent 60%)`,
        transition: "background 0.8s ease"
      }} />

      <div style={{ position: "relative", zIndex: 1, maxWidth: 720, margin: "0 auto", padding: "48px 24px 80px" }}>

        {/* Header */}
        <div style={{ textAlign: "center", marginBottom: 48 }}>
          <div style={{
            display: "inline-flex", alignItems: "center", gap: 10,
            background: "#1a1512", border: "1px solid #2e2620",
            borderRadius: 4, padding: "6px 16px", marginBottom: 20
          }}>
            <span style={{ fontSize: 10, letterSpacing: 4, color: "#7a6f63", textTransform: "uppercase" }}>AI Voice Generator</span>
          </div>
          <h1 style={{
            fontSize: 52, fontWeight: 700, margin: "0 0 8px",
            color: "#f5ede0",
            letterSpacing: -1,
            lineHeight: 1
          }}>
            Alpha<span style={{ color: selectedGenre?.color, transition: "color 0.5s" }}> Moves</span>
          </h1>
          <p style={{ fontSize: 15, color: "#6b6058", margin: 0, letterSpacing: 1 }}>
            Cinematic Storytelling · Powered by AI
          </p>
        </div>

        {/* Genre Selector */}
        <div style={{ marginBottom: 32 }}>
          <label style={{ fontSize: 11, letterSpacing: 3, color: "#5a524a", textTransform: "uppercase", display: "block", marginBottom: 12 }}>
            Choose Your Genre
          </label>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {GENRES.map(g => (
              <button
                key={g.id}
                onClick={() => setGenre(g.id)}
                style={{
                  background: genre === g.id ? `${g.color}20` : "#12100e",
                  border: `1px solid ${genre === g.id ? g.color : "#2a2320"}`,
                  borderRadius: 4,
                  color: genre === g.id ? g.color : "#6b6058",
                  padding: "8px 16px",
                  fontSize: 13,
                  cursor: "pointer",
                  transition: "all 0.25s",
                  display: "flex", alignItems: "center", gap: 6,
                  letterSpacing: 0.5
                }}
              >
                <span>{g.icon}</span> {g.label}
              </button>
            ))}
          </div>
        </div>

        {/* Story Prompt Input */}
        <div style={{ marginBottom: 24 }}>
          <label style={{ fontSize: 11, letterSpacing: 3, color: "#5a524a", textTransform: "uppercase", display: "block", marginBottom: 12 }}>
            Your Story Theme or Idea
          </label>
          <div style={{ position: "relative" }}>
            <textarea
              value={prompt}
              onChange={e => setPrompt(e.target.value)}
              placeholder={`Describe your ${selectedGenre?.label || "story"} idea... e.g. "A lone knight discovers a cursed sword that speaks in riddles"`}
              rows={3}
              style={{
                width: "100%",
                background: "#12100e",
                border: "1px solid #2a2320",
                borderRadius: 6,
                color: "#e8e0d4",
                fontSize: 15,
                padding: "16px",
                resize: "none",
                outline: "none",
                fontFamily: "Georgia, serif",
                lineHeight: 1.6,
                boxSizing: "border-box",
                transition: "border-color 0.2s"
              }}
              onFocus={e => e.target.style.borderColor = selectedGenre?.color}
              onBlur={e => e.target.style.borderColor = "#2a2320"}
            />
          </div>
        </div>

        {/* Voice Style */}
        <div style={{ marginBottom: 32 }}>
          <label style={{ fontSize: 11, letterSpacing: 3, color: "#5a524a", textTransform: "uppercase", display: "block", marginBottom: 12 }}>
            Voice Style
          </label>
          <div style={{ display: "flex", gap: 8 }}>
            {VOICES_CONFIG.map((v, i) => (
              <button
                key={v.id}
                onClick={() => setVoiceIdx(i)}
                style={{
                  background: voiceIdx === i ? "#1e1a16" : "#12100e",
                  border: `1px solid ${voiceIdx === i ? "#5a4f42" : "#2a2320"}`,
                  borderRadius: 4,
                  color: voiceIdx === i ? "#d4c4b0" : "#5a524a",
                  padding: "7px 14px",
                  fontSize: 12,
                  cursor: "pointer",
                  letterSpacing: 0.5
                }}
              >
                {v.label}
              </button>
            ))}
          </div>
        </div>

        {/* Generate Button */}
        <button
          onClick={generateStory}
          disabled={loading || !prompt.trim()}
          style={{
            width: "100%",
            background: loading || !prompt.trim() ? "#1a1512" : `linear-gradient(135deg, ${selectedGenre?.color}22, ${selectedGenre?.color}10)`,
            border: `1px solid ${loading || !prompt.trim() ? "#2a2320" : selectedGenre?.color}`,
            borderRadius: 6,
            color: loading || !prompt.trim() ? "#4a4238" : selectedGenre?.color,
            padding: "16px",
            fontSize: 15,
            fontFamily: "Georgia, serif",
            letterSpacing: 2,
            cursor: loading || !prompt.trim() ? "not-allowed" : "pointer",
            transition: "all 0.3s",
            textTransform: "uppercase",
            marginBottom: 40
          }}
        >
          {loading ? (
            <span style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 10 }}>
              <span style={{ display: "inline-block", width: 14, height: 14, border: "1.5px solid currentColor", borderTopColor: "transparent", borderRadius: "50%", animation: "spin 0.8s linear infinite" }} />
              Crafting Your Story...
            </span>
          ) : "✦ Generate Story"}
        </button>

        {/* Story Output */}
        {story && (
          <div style={{
            background: "#0e0c0a",
            border: `1px solid #2a2320`,
            borderRadius: 8,
            overflow: "hidden",
            marginBottom: 24,
            animation: "fadeIn 0.5s ease"
          }}>
            {/* Story header bar */}
            <div style={{
              background: "#12100e",
              borderBottom: "1px solid #2a2320",
              padding: "12px 20px",
              display: "flex", alignItems: "center", gap: 8
            }}>
              <span style={{ fontSize: 10, letterSpacing: 3, color: "#4a4238", textTransform: "uppercase" }}>
                {selectedGenre?.icon} {selectedGenre?.label} Narration
              </span>
              <span style={{ marginLeft: "auto", fontSize: 11, color: "#3a3428" }}>
                {story.split(" ").length} words
              </span>
            </div>

            {/* Story text with highlight */}
            <div style={{ padding: "28px 28px 24px", lineHeight: 1.9, fontSize: 16, position: "relative" }}>
              {playing ? (
                <span>
                  <span style={{ color: selectedGenre?.color, transition: "all 0.1s" }}>
                    {story.slice(0, charIdx)}
                  </span>
                  <span style={{ color: "#4a4238" }}>
                    {story.slice(charIdx)}
                  </span>
                </span>
              ) : (
                <span style={{ color: "#c8b89e" }}>{story}</span>
              )}
            </div>

            {/* Progress bar */}
            {(playing || progress > 0) && (
              <div style={{ height: 2, background: "#1a1512" }}>
                <div style={{
                  height: "100%", background: selectedGenre?.color,
                  width: `${progress}%`, transition: "width 0.12s linear"
                }} />
              </div>
            )}

            {/* Controls */}
            <div style={{
              padding: "16px 20px",
              borderTop: "1px solid #1e1a14",
              display: "flex", alignItems: "center", gap: 12
            }}>
              <button
                onClick={playing ? stopSpeech : speakStory}
                style={{
                  background: playing ? "#1e1208" : `${selectedGenre?.color}20`,
                  border: `1px solid ${playing ? "#5a3a08" : selectedGenre?.color}`,
                  borderRadius: 4,
                  color: playing ? "#fb923c" : selectedGenre?.color,
                  padding: "10px 24px",
                  fontSize: 13,
                  cursor: "pointer",
                  letterSpacing: 1,
                  fontFamily: "Georgia, serif",
                  display: "flex", alignItems: "center", gap: 8,
                  transition: "all 0.2s"
                }}
              >
                {playing ? (
                  <><span style={{ fontSize: 10 }}>■</span> Stop</>
                ) : (
                  <><span style={{ fontSize: 10 }}>▶</span> Play Narration</>
                )}
              </button>
              <span style={{ fontSize: 12, color: "#3a3428" }}>
                {VOICES_CONFIG[voiceIdx].label} voice
              </span>
              <button
                onClick={() => { navigator.clipboard?.writeText(story); }}
                style={{
                  marginLeft: "auto",
                  background: "transparent", border: "1px solid #2a2320",
                  borderRadius: 4, color: "#4a4238",
                  padding: "8px 14px", fontSize: 12, cursor: "pointer"
                }}
              >
                Copy
              </button>
            </div>
          </div>
        )}

        {/* Tip */}
        {!story && !loading && (
          <div style={{ textAlign: "center", marginTop: 20 }}>
            <p style={{ fontSize: 13, color: "#3a3428", letterSpacing: 0.5 }}>
              Enter a theme above and let Alpha Moves craft your cinematic narration
            </p>
          </div>
        )}
      </div>

      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        @keyframes fadeIn { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: translateY(0); } }
        textarea::placeholder { color: #3a3428; }
        textarea::-webkit-scrollbar { width: 4px; }
        textarea::-webkit-scrollbar-track { background: #12100e; }
        textarea::-webkit-scrollbar-thumb { background: #2a2320; border-radius: 2px; }
        button:hover:not(:disabled) { opacity: 0.88; transform: translateY(-1px); }
      `}</style>
    </div>
  );
}
