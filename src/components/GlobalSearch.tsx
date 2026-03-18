"use client";

import { useState, useEffect, useRef } from "react";
import { Search, User, Folder, CheckCircle, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";

interface SearchResult {
  id: string;
  type: 'project' | 'user' | 'task';
  title: string;
  subtitle: string;
  url: string;
}

export default function GlobalSearch() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    if (query.length < 2) {
      setResults([]);
      return;
    }

    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(query)}`);
        if (res.ok) {
          setResults(await res.json());
          setIsOpen(true);
        }
      } catch (err) {
        console.error("Search error:", err);
      } finally {
        setLoading(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [query]);

  const handleResultClick = (url: string) => {
    router.push(url);
    setIsOpen(false);
    setQuery("");
  };

  return (
    <div ref={containerRef} className="global-search-container">
      <div className="search-input-wrapper">
        <Search className="search-icon" size={20} />
        <input
          type="text"
          className="search-input"
          placeholder="Search for projects, teammates, or tasks..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => query.length >= 2 && setIsOpen(true)}
        />
        {query && (
          <button className="search-clear" onClick={() => setQuery("")}>
            <X size={14} />
          </button>
        )}
      </div>

      {isOpen && (results.length > 0 || loading) && (
        <div className="search-results-panel">
          {loading ? (
            <div className="search-loading">Searching...</div>
          ) : (
            <div className="search-results-list">
              {results.map((result, idx) => (
                <div
                  key={`${result.type}-${result.id}-${idx}`}
                  className="search-result-item"
                  onClick={() => handleResultClick(result.url)}
                >
                  <div className={`search-result-icon ${result.type}`}>
                    {result.type === 'project' && <Folder size={14} />}
                    {result.type === 'user' && <User size={14} />}
                    {result.type === 'task' && <CheckCircle size={14} />}
                  </div>
                  <div className="search-result-info">
                    <div className="search-result-title">{result.title}</div>
                    <div className="search-result-subtitle">{result.subtitle}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <style jsx>{`
        .global-search-container {
          position: relative;
          width: 100%;
          max-width: 500px;
        }
        .search-input-wrapper {
          position: relative;
          display: flex;
          align-items: center;
        }
        .search-icon {
          position: absolute;
          left: 18px;
          color: var(--primary);
          pointer-events: none;
          opacity: 0.8;
        }
        .search-clear {
          position: absolute;
          right: 12px;
          background: transparent;
          border: none;
          color: var(--muted);
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 4px;
        }
        .search-clear:hover {
          color: var(--foreground);
        }
        .search-input {
          width: 100%;
          background: rgba(255, 255, 255, 0.8);
          backdrop-filter: blur(8px);
          border: 1px solid rgba(0, 0, 0, 0.08);
          border-radius: var(--radius-full);
          padding: 12px 40px 12px 48px;
          font-size: 15px;
          font-weight: 500;
          color: var(--foreground);
          outline: none;
          transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
          box-shadow: 0 4px 15px rgba(0,0,0,0.03);
        }
        .search-input:focus {
          background: var(--surface);
          border-color: var(--primary);
          box-shadow: 0 6px 20px rgba(0,0,0,0.08), 0 0 0 4px var(--primary-light);
          width: 550px;
        }
        .search-results-panel {
          position: absolute;
          top: calc(100% + 12px);
          left: 0;
          width: 550px;
          background: var(--surface);
          border: 1px solid var(--border);
          border-radius: var(--radius-lg);
          box-shadow: 0 10px 30px rgba(0,0,0,0.15);
          z-index: 2000;
          overflow: hidden;
          animation: slideDown 0.2s ease-out;
        }
        @keyframes slideDown {
          from { opacity: 0; transform: translateY(-10px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .search-loading {
          padding: 20px;
          text-align: center;
          color: var(--muted);
          font-size: 14px;
        }
        .search-results-list {
          max-height: 400px;
          overflow-y: auto;
          padding: 8px;
        }
        .search-result-item {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 10px 12px;
          border-radius: var(--radius-md);
          cursor: pointer;
          transition: background 0.2s;
        }
        .search-result-item:hover {
          background: var(--muted-bg);
        }
        .search-result-icon {
          width: 32px;
          height: 32px;
          border-radius: 8px;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .search-result-icon.project { background: var(--primary-light); color: var(--primary); }
        .search-result-icon.user { background: var(--success-light); color: var(--success); }
        .search-result-icon.task { background: var(--warning-light); color: var(--warning); }
        
        .search-result-info {
          flex: 1;
          min-width: 0;
        }
        .search-result-title {
          font-size: 14px;
          font-weight: 600;
          color: var(--foreground);
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
        .search-result-subtitle {
          font-size: 12px;
          color: var(--muted);
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }
      `}</style>
    </div>
  );
}
