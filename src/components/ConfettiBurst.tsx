interface ConfettiBurstProps {
  active: boolean;
}

const CONFETTI_PIECES = [
  { left: '8%', delay: '0s', color: '#f59e0b' },
  { left: '16%', delay: '0.08s', color: '#2563eb' },
  { left: '25%', delay: '0.04s', color: '#10b981' },
  { left: '34%', delay: '0.12s', color: '#ef4444' },
  { left: '43%', delay: '0.02s', color: '#8b5cf6' },
  { left: '52%', delay: '0.1s', color: '#f59e0b' },
  { left: '61%', delay: '0.05s', color: '#2563eb' },
  { left: '70%', delay: '0.14s', color: '#10b981' },
  { left: '79%', delay: '0.03s', color: '#ef4444' },
  { left: '88%', delay: '0.09s', color: '#ec4899' },
  { left: '94%', delay: '0.06s', color: '#3b82f6' },
];

export function ConfettiBurst({ active }: ConfettiBurstProps) {
  if (!active) return null;

  return (
    <div className="confetti-layer" aria-hidden="true">
      {CONFETTI_PIECES.map((piece, idx) => (
        <span
          key={idx}
          className="confetti-piece"
          style={{
            left: piece.left,
            animationDelay: piece.delay,
            backgroundColor: piece.color,
          }}
        />
      ))}
    </div>
  );
}
