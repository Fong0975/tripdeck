interface Props {
  children: string;
}

/**
 * A label read top to bottom, one upright character per line.
 *
 * Built from stacked characters instead of `writing-mode: vertical-rl`: the
 * vertical advance of a CJK glyph depends on the font's vertical metrics,
 * which can leave the first and last characters unevenly placed inside their
 * box and make the space above and below the label differ. A fixed line
 * height keeps both ends symmetrical. The full text stays available to
 * assistive technology and text queries through a visually hidden copy.
 */
export default function VerticalLabel({ children }: Props) {
  return (
    <>
      <span className='sr-only'>{children}</span>
      <span
        aria-hidden
        className='flex flex-col items-center text-sm leading-4 font-semibold'
      >
        {[...children].map((char, index) => (
          <span key={index}>{char}</span>
        ))}
      </span>
    </>
  );
}
