import { NextResponse } from "next/server";
import { searchQdrant } from "@/lib/qdrant";

export async function POST(req: Request) {
    try {
        const body = await req.json();
        const { query, page = 1 } = body;

        if (!query || typeof query !== "string") {
            return NextResponse.json({ erreur: "Requête invalide ou manquante" }, { status: 400 });
        }

        const pageSize = 5;
        const offset = (Math.max(1, page) - 1) * pageSize;

        const { points: results, analyze } = await searchQdrant(query, pageSize, offset);

        const sources = results.map(r => {
            const p = r.payload;
            return {
                type: p?.type_doc || "?",
                titre: p?.titre || "?",
                article: p?.article || "?",
                annee: p?.annee || "?",
                url: p?.source_file || p?.source_url || "",
                texte: p?.texte || "",
                pertinence: `${(r.score * 100).toFixed(0)}%`,
            };
        });

        return NextResponse.json({
            sources,
            analyse: analyze,
            page,
            hasMore: results.length === pageSize
        });
    } catch (error: any) {
        console.error("Search Error:", error);
        return NextResponse.json({ erreur: error.message || "Erreur interne" }, { status: 500 });
    }
}
