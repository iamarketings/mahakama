"use client";

import { useState, useRef, useEffect } from "react";
import ReactMarkdown from "react-markdown";
import rehypeSanitize from "rehype-sanitize";
import { Search, Scale, Sparkles, FileText, Send, ChevronRight, PlusCircle, Info, BookOpen, ShieldCheck } from "lucide-react";

type TabType = "search" | "chat" | "about";

interface Source {
  type: string;
  titre: string;
  article: string;
  annee: string;
  url: string;
  texte?: string;
  pertinence: string;
}

interface Message {
  role: "user" | "assistant";
  content: string;
  sources?: Source[];
}

export default function Home() {
  const [activeTab, setActiveTab] = useState<TabType>("search");

  // Search State
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<Source[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState("");
  const [searchPage, setSearchPage] = useState(1);
  const [hasMoreSearch, setHasMoreSearch] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);

  // Chat State
  const [chatInput, setChatInput] = useState("");
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "assistant",
      content: "Bonjour. Je suis Mahakama, votre assistant juridique pour le droit comorien. Posez-moi une question ou demandez l'analyse d'un texte de loi."
    }
  ]);
  const [isChatting, setIsChatting] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Auto-scroll chat
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;

    setIsSearching(true);
    setSearchError("");
    setSearchResults([]);
    setSearchPage(1);

    try {
      const res = await fetch("/api/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: searchQuery, page: 1 }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.erreur || "Erreur de recherche");

      setSearchResults(data.sources || []);
      setHasMoreSearch(data.hasMore || false);
    } catch (err: any) {
      setSearchError(err.message);
    } finally {
      setIsSearching(false);
    }
  };

  const handleLoadMore = async () => {
    if (!searchQuery.trim() || isLoadingMore) return;
    setIsLoadingMore(true);

    const nextPage = searchPage + 1;

    try {
      const res = await fetch("/api/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: searchQuery, page: nextPage }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.erreur || "Erreur de recherche");

      setSearchResults(prev => [...prev, ...(data.sources || [])]);
      setSearchPage(nextPage);
      setHasMoreSearch(data.hasMore || false);
    } catch (err: any) {
      console.error(err);
    } finally {
      setIsLoadingMore(false);
    }
  };

  const handleChatSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim() || isChatting) return;

    const userMessage = chatInput.trim();
    setChatInput("");

    // Take the history, exclude the static initial message because we don't need it to cost tokens context
    // The server injects the expert persona anyway
    const conversationHistory = messages.filter((m, idx) => idx > 0);

    setMessages(prev => [...prev, { role: "user", content: userMessage }]);
    setIsChatting(true);

    try {
      const res = await fetch("/api/rag", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: userMessage,
          history: conversationHistory
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.erreur || "Erreur de l'assistant");

      setMessages(prev => [
        ...prev,
        {
          role: "assistant",
          content: data.reponse,
          sources: data.sources
        }
      ]);
    } catch (err: any) {
      setMessages(prev => [
        ...prev,
        { role: "assistant", content: `❌ Erreur : ${err.message}` }
      ]);
    } finally {
      setIsChatting(false);
    }
  };

  const handleNewChat = () => {
    setMessages([
      {
        role: "assistant",
        content: "Bonjour. Je suis Mahakama, votre assistant juridique pour le droit comorien. Posez-moi une question ou demandez l'analyse d'un texte de loi."
      }
    ]);
  };

  const renderDocumentUrl = (url: string) => {
    if (!url) return "#";

    // Replace textes_extraits path with documents_comores API path (.txt -> .pdf)
    const matchExtracted = url.match(/textes_extraits[\\\/](.*)\.txt$/i);
    if (matchExtracted && matchExtracted[1]) {
      const relativePath = matchExtracted[1].split(/[\\\/]/).map(encodeURIComponent).join("/");
      return "/documents_comores/" + relativePath + ".pdf";
    }

    const match = url.match(/documents_comores[\\\/](.*)/);
    if (match && match[1]) {
      return "/documents_comores/" + match[1].split(/[\\\/]/).map(encodeURIComponent).join("/");
    }

    return url;
  };

  return (
    <>
      <header className="app-header">
        <div className="logo-container">
          <div className="logo-icon">
            <Scale size={20} color="white" strokeWidth={2.5} />
          </div>
          <h1>Mahakama</h1>
        </div>

        {/* Desktop Tabs injected into Header for cleaner look */}
        <div className="desktop-tabs">
          <button
            className={`tab-button ${activeTab === "search" ? "active" : ""}`}
            onClick={() => setActiveTab("search")}
          >
            <Search size={16} /> Recherche
          </button>
          <button
            className={`tab-button ${activeTab === "chat" ? "active" : ""}`}
            onClick={() => setActiveTab("chat")}
          >
            <Sparkles size={16} /> Assistant IA
          </button>
        </div>
      </header>

      <main>
        {activeTab === "search" && (
          <div className="search-container fade-in">
            <form onSubmit={handleSearch} className="search-box">
              <div className="search-input-wrapper">
                <Search className="search-icon-left" size={20} />
                <input
                  type="text"
                  className="search-input"
                  placeholder="Ex: conditions de licenciement, Code Pénal..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
              <button type="submit" className="search-btn" disabled={isSearching || !searchQuery.trim()}>
                {isSearching ? <span className="loader-dots"><span className="dot"></span><span className="dot"></span></span> : <ChevronRight size={20} />}
              </button>
            </form>

            {searchError && <div style={{ color: "#ef4444", textAlign: "center" }}>{searchError}</div>}

            <div className="results-grid">
              {searchResults.map((source, i) => (
                <div key={i} className="source-card fade-in" style={{ animationDelay: `${i * 0.1}s` }}>
                  <div className="source-header">
                    <span className="source-badge">{source.type}</span>
                    <span className="source-relevance">{source.pertinence}</span>
                  </div>
                  <h3 className="source-title">{source.titre}</h3>
                  <div className="source-meta">
                    Article: {source.article} • Année: {source.annee}
                  </div>
                  <div className="source-excerpt">
                    {source.texte}
                  </div>
                  <a href={renderDocumentUrl(source.url)} target="_blank" rel="noopener noreferrer" className="source-link">
                    <FileText size={16} /> Lire le document
                  </a>
                </div>
              ))}
            </div>

            {hasMoreSearch && (
              <div style={{ display: 'flex', justifyContent: 'center', marginTop: '2rem' }}>
                <button
                  onClick={handleLoadMore}
                  className="tab-button active"
                  disabled={isLoadingMore}
                  style={{ borderRadius: '24px', padding: '0.75rem 2rem' }}
                >
                  {isLoadingMore ? "Chargement..." : "Voir plus"}
                </button>
              </div>
            )}

            {!isSearching && searchResults.length === 0 && searchQuery && !searchError && (
              <p style={{ textAlign: "center", color: "var(--text-muted)", marginTop: "2rem" }}>
                Tapez une requête pour chercher dans les documents de loi.
              </p>
            )}
          </div>
        )}

        {activeTab === "chat" && (
          <div className="chat-container fade-in">
            <div className="chat-header">
              <button className="new-chat-btn" onClick={handleNewChat} title="Nouvelle Conversation">
                <PlusCircle size={18} /> Nouvelle Conversation
              </button>
            </div>
            <div className="chat-messages">
              {messages.map((m, i) => (
                <div key={i} className={`message ${m.role}`}>
                  <div className="message-bubble">
                    <div className="markdown-wrapper">
                      <ReactMarkdown rehypePlugins={[rehypeSanitize]}>
                        {m.content}
                      </ReactMarkdown>
                    </div>

                    {m.sources && m.sources.length > 0 && (
                      <div className="chat-sources">
                        <div className="chat-sources-title">Sources utilisées</div>
                        <div className="chat-sources-list">
                          {m.sources.map((s, j) => (
                            <a
                              key={j}
                              href={renderDocumentUrl(s.url)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="chat-source-tag"
                            >
                              📄 {s.type} - {s.titre} (Art. {s.article})
                            </a>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              ))}
              {isChatting && (
                <div className="message assistant">
                  <div className="message-bubble">
                    <div className="loader-dots">
                      <div className="dot"></div>
                      <div className="dot"></div>
                      <div className="dot"></div>
                    </div>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>
            <form onSubmit={handleChatSubmit} className="chat-input-container">
              <div className="search-box">
                <input
                  type="text"
                  className="search-input"
                  placeholder="Posez votre question à Mahakama..."
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  disabled={isChatting}
                  style={{ borderRadius: "24px", paddingLeft: "1.5rem" }}
                />
                <button type="submit" className="search-btn" disabled={isChatting || !chatInput.trim()}>
                  <Send size={18} />
                </button>
              </div>
            </form>
          </div>
        )}

        {/* --- A PROPOS VIEW --- */}
        {activeTab === "about" && (
          <div className="about-container fade-in">
            <div className="about-card">
              <div className="about-header">
                <div className="about-icon-wrapper">
                  <Scale size={48} color="white" />
                </div>
                <h2>À propos de Mahakama</h2>
                <p className="about-tagline">Votre assistant intelligent dédié à la jurisprudence comorienne</p>
              </div>

              <div className="about-content">
                <div className="about-feature">
                  <div className="feature-icon"><BookOpen size={24} /></div>
                  <div className="feature-text">
                    <h3>Base de données intégrale</h3>
                    <p>Mahakama indexe toutes les lois fondamentales, codes (pénal, civil, électoral), décrets et arrêtés de l'Union des Comores.</p>
                  </div>
                </div>

                <div className="about-feature">
                  <div className="feature-icon"><Sparkles size={24} /></div>
                  <div className="feature-text">
                    <h3>Intelligence Artificielle (RAG)</h3>
                    <p>Notre technologie de pointe comprend vos questions en langage naturel et vous répond précisément en croisant les vrais textes de lois.</p>
                  </div>
                </div>

                <div className="about-feature">
                  <div className="feature-icon"><ShieldCheck size={24} /></div>
                  <div className="feature-text">
                    <h3>Confidentialité et Fiabilité</h3>
                    <p>Les sources officielles sont toujours citées pour référence afin que vous puissiez lire le document original hébergé en toute sécurité.</p>
                  </div>
                </div>
              </div>

              <div className="about-footer">
                <p>Propulsé par <strong>IAmarketings</strong> © 2026</p>
                <p className="about-version">V 1.0.0</p>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Mobile Bottom Navigation */}
      <nav className="bottom-nav">
        <button
          className={`nav-item ${activeTab === "search" ? "active" : ""}`}
          onClick={() => setActiveTab("search")}
        >
          <Search size={22} className="nav-icon" />
          <span className="nav-label">Recherche</span>
        </button>
        <button
          className={`nav-item ${activeTab === "chat" ? "active" : ""}`}
          onClick={() => setActiveTab("chat")}
        >
          <Scale size={22} className="nav-icon" />
          <span className="nav-label">Mahakama IA</span>
        </button>
        <button
          className={`nav-item ${activeTab === "about" ? "active" : ""}`}
          onClick={() => setActiveTab("about" as any)}
        >
          <Info size={22} className="nav-icon" />
          <span className="nav-label">À Propos</span>
        </button>
      </nav>

      {/* Desktop Footer (Hidden on Mobile) */}
      <footer className="app-footer">
        <div className="footer-content">
          <div className="footer-brand">
            <Scale size={20} className="footer-logo" />
            <span>Mahakama</span>
          </div>
          <p className="footer-copyright">Propulsé par <strong>IAmarketings</strong> © 2026. Tous droits réservés.</p>
        </div>
      </footer>
    </>
  );
}
