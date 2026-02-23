import { NextResponse } from "next/server";
import { searchQdrant } from "@/lib/qdrant";
import { chooseModel, openrouter } from "@/lib/openrouter";

function buildPrompt(question: string, results: any[], model: string) {
    let context = "";
    results.forEach((r, i) => {
        const p = r.payload;
        context += `\n[Source ${i + 1}] ${p?.type_doc || "?"} — ${p?.titre || "?"}
Article : ${p?.article || "?"} | Année : ${p?.annee || "?"}
${p?.texte || ""}
---`;
    });

    const isExpert = model.includes("r1");
    const instruction = isExpert
        ? `Tu es un juriste expert en droit comorien. Analyse en profondeur les textes fournis. Cite les articles précis, identifie les contradictions éventuelles, et donne une interprétation juridique rigoureuse.`
        : `Tu es un assistant juridique comorien accessible à tous. Réponds clairement et simplement en citant les articles applicables. Si l'utilisateur n'est pas juriste, explique en termes simples.`;

    return `TEXTES JURIDIQUES :\n${context}\n\nQUESTION : ${question}\n\nRéponds en français. Cite toujours le texte source exact (type + titre + article). Si l'information n'est pas dans les sources, dis-le clairement.`;
}

export async function POST(req: Request) {
    try {
        const body = await req.json();
        const { question, history = [] } = body;

        if (!question || typeof question !== "string") {
            return NextResponse.json({ erreur: "Question invalide ou manquante" }, { status: 400 });
        }

        const { model, info } = chooseModel(question);
        const { points: results } = await searchQdrant(question);

        if (!results || results.length === 0) {
            return NextResponse.json({
                reponse: "Aucun document pertinent trouvé. Reformulez votre question.",
                sources: [],
                modele: info
            });
        }

        const isExpert = model.includes("r1");
        const instruction = isExpert
            ? `Tu es un juriste expert en droit comorien. Analyse en profondeur les textes fournis. Cite les articles précis, identifie les contradictions éventuelles, et donne une interprétation juridique rigoureuse.`
            : `Tu es un assistant juridique comorien accessible à tous. Réponds clairement et simplement en citant les articles applicables. Si l'utilisateur n'est pas juriste, explique en termes simples.`;

        const prompt = buildPrompt(question, results, model);

        // Sanitize history to strictly contain expected role/content pairs, cutting large payloads if any
        const safeHistory: any[] = Array.isArray(history) ? history.map((m: any) => ({
            role: (m.role === "user" ? "user" : "assistant") as "user" | "assistant",
            content: m.content?.toString().slice(0, 2000) || "" // Cap history lengths just in case
        })) : [];

        const chatResponse = await openrouter.chat.completions.create({
            model: model,
            messages: [
                { role: "system", content: instruction },
                ...safeHistory,
                { role: "user", content: prompt }
            ],
            temperature: 0.1,
            max_tokens: 2000,
        });

        const sources = results.map(r => {
            const p = r.payload;
            return {
                type: p?.type_doc || "?",
                titre: p?.titre || "?",
                article: p?.article || "?",
                annee: p?.annee || "?",
                url: p?.source_file || p?.source_url || "",
                pertinence: `${(r.score * 100).toFixed(0)}%`,
            };
        });

        return NextResponse.json({
            reponse: chatResponse.choices[0]?.message?.content || "",
            sources,
            modele: info
        });
    } catch (error: any) {
        console.error("RAG Error:", error);
        return NextResponse.json({ erreur: error.message || "Erreur interne" }, { status: 500 });
    }
}
