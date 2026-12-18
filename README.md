# NotATutor

Learn by explaining a document to Minion, then watch the exam. The browser stores one lesson and its original file in IndexedDB until you return home or select Try again. The draft stays in the current tab. Refresh resumes the last completed turn and pauses any exam. Use one tab per browser profile.

## Run locally

Use Node.js 22.13+ and npm. Run `npm ci`, then `npm run dev` and open http://localhost:3000/demo. For a rehearsal use `npm run build` followed by `npm start -- --hostname 127.0.0.1 --port 3218`.

## Start a lesson

Choose TXT, Markdown, DOCX or PDF with a text layer. The browser extracts text on **Start lesson**. Image-only scans require OCR outside the app. Each file can be up to 12 MiB, 80,000 extracted characters and 350 passages. **Start quick demo** covers loss, learning rate, minimum and overshoot with at most one follow-up and four exam questions. **Home** clears your lesson. **Show QR code** on the report opens a shareable code for https://not-a-tutor.vercel.app/demo.

The built-in sample offers two one-tap demo replies per topic, including a common misconception. They are hidden for uploaded files. You can also type your own explanation. The professor awards 1 point for the correct core idea, ½ for partial understanding and 0 for an incorrect or missing answer.

The lesson planner selects ideas from groups of up to ten passages and writes beginner questions. Offline, distinct passages become ideas. The map starts empty. Answer Minion below the map. A new explanation adds a memory, and connections appear only between taught ideas. Select an idea to see its note beside Minion. Zoom controls appear for larger maps.

Minion may ask one follow-up per idea. A new detail adds a purple node connected to the first explanation. Repeating the same words or skipping the follow-up leaves the map unchanged. Skipping a topic adds no memory. Clicking Minion triggers a short cartoon impact with no effect on memory or scores.

**Send to the exam** asks the professor for fresh questions based on the source. The professor sees earlier prompts to avoid repeating them. Minion answers each question using only the notes for that topic, including its follow-up. The professor marks that answer against the matching passage, then the topic and any follow-up take on its grade. Skipped topics earn zero and remain absent from the map. **Pause** freezes playback, **Next** advances one beat and **Try again** returns to the picker.

## Live agents

Copy `.env.example` to `.env.local` if missing. Set `LLM_BASE_URL` to the provider’s OpenAI-compatible API base, `LLM_MODEL` to a model supporting strict JSON Schema and temperature, and `LLM_API_KEY` to its server-side key. Keep `DEMO_MODE=live`. Restart Next.js after changing the file. The demo uses Chat Completions. A bare origin defaults to `/v1`.

**Live AI** means credentials are configured. The file itself stays in the browser. In live mode extracted text, explanations and graph data go to the configured provider and may incur charges. The routes have no authentication or rate limiting. Run on localhost. Use `DEMO_MODE=scripted` or leave the key empty to keep the lesson local. Offline grading compares concepts within sentences, some English and Russian synonyms, direction and negation. These heuristics have limited coverage. In live mode Minion may paraphrase notes. A second model call checks support before grading. Unverified answers fall back to the original notes.

The student request excludes source passages, planned links and professor comments. Notes retain up to 240 characters for each input plus a possible follow-up. Invalid responses trigger a retry within the time budget of 35 seconds per planning batch, 25 per exam question batch or 12 per student or grading call. A failed call uses a local fallback. **Agent debug** shows the projected student view, with the original passage separately available during the exam and results.

## Verify

- `npm test` checks variable lesson sizes, graph relationships, note isolation and score bands.
- `npm run test:agents` exercises the HTTP integration against a temporary local OpenAI-compatible stub.
- `npm run test:browser` needs Chrome and the server on port 3218. It blocks model requests, tests file formats and map navigation, and rehearses full lessons including both hammer and celebration.
