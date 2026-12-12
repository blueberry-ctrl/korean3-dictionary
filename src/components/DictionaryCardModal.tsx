import { BookOpen, X } from 'lucide-react';
import type { DictionaryWord } from '../data/dictionaryWords';

interface DictionaryCardModalProps {
  entry: DictionaryWord | null;
  onClose: () => void;
}

export function DictionaryCardModal({ entry, onClose }: DictionaryCardModalProps) {
  if (!entry) return null;

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="dict-word-title"
      onClick={onClose}
    >
      <div className="modal-panel modal-panel--compact" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="dict-badge-row">
            <BookOpen size={20} className="dict-icon" />
            <span className="dict-label">미니 국어사전</span>
          </div>
          <button
            type="button"
            id="close-dict-card"
            className="icon-btn"
            onClick={onClose}
            aria-label="사전 카드 닫기"
          >
            <X size={22} />
          </button>
        </div>

        <div className="dict-entry-box">
          <div className="dict-headword-row">
            <h2 id="dict-word-title" className="dict-headword">
              {entry.word}
            </h2>
            <span className="dict-pos">{entry.pos}</span>
          </div>
          <p className="dict-meaning">{entry.meaning}</p>
          <div className="dict-example-box">
            <span className="dict-example-tag">예문</span>
            <p className="dict-example-text">{entry.example}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
