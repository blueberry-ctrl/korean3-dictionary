import { X } from 'lucide-react';
import { CHOSEONG_LIST, JUNGSEONG_LIST } from '../logic/koreanSort';

interface HangulChartModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const DOUBLE_CONSONANTS = new Set(['ㄲ', 'ㄸ', 'ㅃ', 'ㅆ', 'ㅉ']);
const BASIC_CHOSEONG_LIST = CHOSEONG_LIST.filter((jamo) => !DOUBLE_CONSONANTS.has(jamo));

export function HangulChartModal({ isOpen, onClose }: HangulChartModalProps) {
  if (!isOpen) return null;

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="hangul-chart-title"
      onClick={onClose}
    >
      <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 id="hangul-chart-title" className="modal-title">
            가나다순 국어사전 길잡이표
          </h2>
          <button
            type="button"
            id="close-hangul-chart"
            className="icon-btn"
            onClick={onClose}
            aria-label="순서표 닫기"
          >
            <X size={22} />
          </button>
        </div>

        <div className="chart-section">
          <h3 className="chart-label">1. 첫소리(자음) 순서</h3>
          <div className="jamo-grid">
            {BASIC_CHOSEONG_LIST.map((jamo, idx) => (
              <span key={jamo} className="jamo-chip" title={`${idx + 1}번째 자음`}>
                {jamo}
              </span>
            ))}
          </div>
        </div>

        <div className="chart-section">
          <h3 className="chart-label">2. 가운뎃소리(모음) 순서</h3>
          <div className="jamo-grid">
            {JUNGSEONG_LIST.map((jamo, idx) => (
              <span key={jamo} className="jamo-chip jamo-chip--vowel" title={`${idx + 1}번째 모음`}>
                {jamo}
              </span>
            ))}
          </div>
        </div>

        <div className="chart-section chart-section--note">
          <h3 className="chart-label">3. 받침과 글자 수 규칙</h3>
          <ul className="chart-rules">
            <li>
              <strong>받침 없는 글자</strong>가 받침 있는 글자보다 먼저 와요. (예: <code>가</code> → <code>각</code>)
            </li>
            <li>
              받침도 자음 순서대로 와요. (예: <code>각</code> → <code>간</code> → <code>감</code> → <code>강</code>)
            </li>
            <li>
              첫 글자가 같으면 <strong>둘째 글자</strong>를 비교하고, 앞이 같으면 <strong>짧은 낱말</strong>이 먼저 와요.
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}
