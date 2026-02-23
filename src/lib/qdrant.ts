import { QdrantClient } from "@qdrant/js-client-rest";
import { getEmbeddings } from "./openrouter";

const QDRANT_URL = process.env.QDRANT_URL || "";
const QDRANT_API_KEY = process.env.QDRANT_API_KEY || "";

export const qdrant = new QdrantClient({
    url: QDRANT_URL,
    apiKey: QDRANT_API_KEY,
});

export const COLLECTION = "justice_comores";
export const TOP_K = 6;

export interface AnalyzeResult {
    filtre_type: string | null;
    filtre_annee: number | null;
    est_comparaison: boolean;
    reference_exacte: string | null;
}

export function analyzeRequest(question: string): AnalyzeResult {
    const q = question.toLowerCase();
    const analyze: AnalyzeResult = {
        filtre_type: null,
        filtre_annee: null,
        est_comparaison: false,
        reference_exacte: null,
    };

    const refMatch = question.match(/(d[eé]cret|loi|arr[eê]t[eé]|ordonnance|code)\s+(?:n[°o]?\s*)?[\d\-\/]+/i);
    if (refMatch) {
        analyze.reference_exacte = refMatch[0];
    }

    const types = [
        { mot: "décret", type: "Décret" },
        { mot: "loi ", type: "Loi" },
        { mot: "arrêté", type: "Arrêté" },
        { mot: "ordonnance", type: "Ordonnance" },
        { mot: "code", type: "Code" },
        { mot: "jurisprudence", type: "Jurisprudence" },
    ];

    for (const t of types) {
        if (q.includes(t.mot)) {
            analyze.filtre_type = t.type;
            break;
        }
    }

    const yearMatch = question.match(/\b(19|20)\d{2}\b/);
    if (yearMatch) {
        analyze.filtre_annee = parseInt(yearMatch[0], 10);
    }

    const comparisonWords = ["évolution", "avant", "après", "historique", "modification", "changement", "comparaison"];
    if (comparisonWords.some(w => q.includes(w))) {
        analyze.est_comparaison = true;
    }

    return analyze;
}

export async function searchQdrant(question: string, limit: number = TOP_K, offset: number = 0) {
    const analyze = analyzeRequest(question);
    const vector = await getEmbeddings(question);

    const conditions: any[] = [];
    if (analyze.filtre_type) {
        conditions.push({ key: "type_doc", match: { value: analyze.filtre_type } });
    }
    if (analyze.filtre_annee) {
        conditions.push({
            key: "annee",
            range: { gte: analyze.filtre_annee - 1, lte: analyze.filtre_annee + 1 }
        });
    }

    const filter = conditions.length > 0 ? { must: conditions } : undefined;

    // Uses search to be compatible, though query is available in later qdrant
    const results = await qdrant.search(COLLECTION, {
        vector: vector,
        filter: filter,
        limit: limit,
        offset: offset,
        with_payload: true,
        score_threshold: 0.35
    });

    const points = [...results];

    if (analyze.est_comparaison) {
        const seenIds = new Set(points.map(r => r.id));
        const extraResults = await qdrant.search(COLLECTION, {
            vector: vector,
            limit: limit,
            offset: offset,
            with_payload: true,
            score_threshold: 0.35
        });

        for (const r of extraResults) {
            if (!seenIds.has(r.id)) {
                points.push(r);
            }
        }
    }

    return { points, analyze };
}
