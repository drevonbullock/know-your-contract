# Know Your Contract

**A free RAG tool that helps union members find what their labor contract says, in plain language, with every answer cited to the exact article, section and page.**

**Live:** https://know-your-contract.vercel.app · **Portfolio:** https://bullock-ai-portfolio.vercel.app

![Know Your Contract home screen](docs/screenshot-home.webp)

> This tool helps you find what your contract says. Your delegate helps you act on it.

## The problem

Union members work under a roughly 320-page contract that sets their overtime, leave and discipline rights. Almost nobody reads it. When a question comes up, people guess, or they wait until they can reach a delegate.

## How it works

1. **Ask** in plain language, in any language.
2. **Retrieve:** hybrid search in Supabase combines vector embeddings (`text-embedding-3-small`) with Postgres keyword search, fused with reciprocal rank fusion.
3. **Gate:** if no passage clears a relevance score floor, **the model is never called**, and the member gets an honest refusal instead of a guess.
4. **Answer:** a small Claude model writes a plain-language answer from the retrieved passages only. Every fact ends with its citation, and the exact contract text is shown beside it.
5. **Escalate:** questions about discipline, grievances or deadlines show a banner pointing the member to their delegate.

## Design decisions

- **Refusal before generation.** The relevance floor runs before the LLM call, so the model can't be talked into answering from nothing.
- **Multilingual, with English quotes.** Answers come back in the member's language, while contract quotes stay in English because that's the binding text. Search queries are translated with a stronger model, because the small model translated Haitian Creole "konje" (leave) as "horses," which poisoned retrieval.
- **Case prep mode.** A member can describe a write-up, attach a photo of the paper, and see every contract rule that touches their case.
- **Privacy by default.** Question content is not logged. Rate limiting uses a salted SHA-256 hash of IP + cookie, never a raw IP. Chat history stays on the member's device.
- **Least-privilege database access.** The app uses the anon key with RLS and can only call four `SECURITY DEFINER` functions, with no direct table access.
- **Cost.** About half a cent per question.

## Stack

Next.js 16 · React 19 · TypeScript · Tailwind 4 · Supabase (Postgres + pgvector) · OpenRouter (Claude + OpenAI embeddings) · Vercel

## Run locally

```bash
npm install
cp .env.example .env.local   # SUPABASE_URL, SUPABASE_ANON_KEY, OPENROUTER_API_KEY, SESSION_SALT
npm run dev
```

## Disclaimer

Independent tool. Not affiliated with, endorsed by, or sponsored by any union or employer. Always confirm with your delegate before acting on any answer.

Built by Drevon Bullock.
