import express from "express";
import fetch from "node-fetch";
import multer from "multer";

const app = express();
app.use(express.json());

// Upload config
const upload = multer({ storage: multer.memoryStorage() });

// ENV
const PASS = process.env.APP_PASS;
const CHAT_KEY = process.env.CHAT_KEY;
const TTS_KEY = process.env.TTS_KEY;
const STT_KEY = process.env.STT_KEY;

// Lock semua route
app.use((req, res, next) => {
    const pass = req.headers["x-passcode"];
    if (!pass || pass !== PASS) {
        return res.status(401).json({ error: "Unauthorized" });
    }
    next();
});

// ---------- CHATBOT ----------
app.post("/chat", async (req, res) => {
    const { message } = req.body;

    try {
        const r = await fetch("https://api.deepinfra.com/v1/openai/chat-completions", {
            method: "POST",
            headers: { "Content-Type": "application/json", "Authorization": `Bearer ${CHAT_KEY}` },
            body: JSON.stringify({
                model: "meta-llama/Meta-Llama-3.1-70B-Instruct",
                messages: [{ role: "user", content: message }]
            })
        });

        const data = await r.json();
        res.json({ reply: data.choices[0].message.content });

    } catch (e) {
        res.json({ error: e.message });
    }
});

// ---------- TTS ----------
app.post("/tts", async (req, res) => {
    const { text } = req.body;

    try {
        const r = await fetch("https://api.deepinfra.com/v1/inference/suno/bark", {
            method: "POST",
            headers: { "Content-Type": "application/json", "Authorization": `Bearer ${TTS_KEY}` },
            body: JSON.stringify({ prompt: text })
        });

        const data = await r.json();
        const audioBase64 = data.audio;

        const audioBuffer = Buffer.from(audioBase64, "base64");

        res.set({ "Content-Type": "audio/wav" });
        res.send(audioBuffer);

    } catch (e) {
        res.json({ error: e.message });
    }
});

// ---------- STT ----------
app.post("/stt", upload.single("audio"), async (req, res) => {
    try {
        const r = await fetch("https://api.deepinfra.com/v1/openai/audio/transcriptions", {
            method: "POST",
            headers: { "Authorization": `Bearer ${STT_KEY}` },
            body: req.file.buffer
        });

        const text = await r.text();
        res.json({ text });

    } catch (e) {
        res.json({ error: e.message });
    }
});

// TEST
app.get("/", (req, res) => {
    res.json({ status: "OK", message: "Neuro API online" });
});

app.listen(3000, () => console.log("Server running"));
