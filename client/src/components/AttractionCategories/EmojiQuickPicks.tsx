const COMMON_EMOJIS = [
  '📍',
  '🍽️',
  '🏨',
  '☕',
  '🍰',
  '🍻',
  '🛍️',
  '🎡',
  '⛩️',
  '🏛️',
  '🌳',
  '🏖️',
  '♨️',
  '🚉',
];

interface Props {
  /** The emoji currently chosen. */
  value: string;
  onPick: (emoji: string) => void;
}

/** Buttons that fill in a common category emoji with one click. */
export default function EmojiQuickPicks({ value, onPick }: Props) {
  return (
    <div className='flex flex-wrap gap-1'>
      {COMMON_EMOJIS.map(emoji => (
        <button
          key={emoji}
          type='button'
          aria-label={`使用 ${emoji}`}
          aria-pressed={value === emoji}
          onClick={() => onPick(emoji)}
          className='size-8 rounded-lg transition-colors hover:bg-accent aria-pressed:bg-primary/10 aria-pressed:ring-1 aria-pressed:ring-primary pointer-coarse:size-10'
        >
          {emoji}
        </button>
      ))}
    </div>
  );
}
