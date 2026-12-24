import green from "./assets/stations/book-green.png";
import indigo from "./assets/stations/book-indigo.png";
import rust from "./assets/stations/book-rust.png";
import sand from "./assets/stations/book-sand.png";

// Each engraved mark uses the same 64-unit square and stroke weight.
const books = [
  {
    title: "Sentient Stocks", slug: "sentient-stocks", cover: indigo,
    mark: <>
      <path d="M4 33Q32-3 60 33Q32 69 4 33Z" />
      <path d="M5 33H17L24 24L31 42L39 20L44 33H59M32 4V10M15 9L18 14M49 9L46 14M32 56V60" />
    </>,
  },
  {
    title: "Imitation Learning Agent", slug: "imitation-agent", cover: rust,
    mark: <>
      <path d="M29 11C6 11 4 37 16 45V55H28V41H20L27 29M35 11C58 11 60 37 48 45V55H36V41H44L37 29" />
      <circle cx="20" cy="24" r="2" /><circle cx="44" cy="24" r="2" />
    </>,
  },
  {
    title: "Ensemble-Based Tuning", slug: "ensemble-learning", cover: green,
    mark: <>
      <path d="M6 34L21 8H43L58 34L43 56H21ZM21 8L32 32L43 8M6 34L32 32L58 34M21 56L32 32L43 56" />
      <path fill="currentColor" d="M24 32L32 22L40 32L32 42Z" />
    </>,
  },
  {
    title: "Viral Spread Simulation", slug: "viral-spread", cover: sand,
    mark: <>
      <circle cx="32" cy="32" r="13" />
      <path d="M28 29L34 36M36 27L28 37" />
      {[0, 60, 120, 180, 240, 300].map(angle => (
        <g key={angle} transform={`rotate(${angle} 32 32)`}>
          <path d="M32 19V11" /><circle cx="32" cy="8" r="3" />
        </g>
      ))}
    </>,
  },
  {
    title: "Autonomous Vehicle Ethics", slug: "autonomous-ethics", cover: indigo,
    mark: <>
      <path d="M32 7V50M21 54H43M11 19L32 14L53 19M14 19L5 38H23ZM50 19L41 38H59ZM5 38Q14 53 23 38M41 38Q50 53 59 38" />
      <circle cx="32" cy="14" r="4" fill="currentColor" />
    </>,
  },
];

export const researchPapers = books.map(({ title, slug, cover }) => ({ title, slug, cover }));

export default function Bookshelf() {
  return (
    <section className="bookshelf" aria-label="Research papers">
      {books.map(({ title, slug, cover, mark }, index) => (
        <a key={slug} className="volume" target="_blank" rel="noopener"
          href={import.meta.env.BASE_URL + slug + ".pdf"} aria-label={title + " (PDF)"}>
          <span className="book-cover">
            <img src={cover} alt="" />
            <svg className="cover-mark" viewBox="0 0 64 64" aria-hidden="true" fill="none"
              stroke={cover === sand ? "#562f18" : "currentColor"} strokeWidth="3.4"
              strokeLinejoin="round" strokeLinecap="round">
              {mark}
            </svg>
            <svg className="book-light" aria-hidden="true" viewBox="0 0 76 100" fill="none">
              <rect x="1" y="1" width="74" height="98" rx="5" pathLength="100"
                style={{ animationDelay: index * -0.58 + "s" }} />
            </svg>
          </span>
          <span className="book-label">{title} ↗</span>
        </a>
      ))}
      <span className="book-label">Choose a book</span>
    </section>
  );
}
