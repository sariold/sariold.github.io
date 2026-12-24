const rows = ["DIEGO RENZO SARIOL", "IT SENIOR ENGINEER", "@ AMERICAN AIRLINES"];
// Flip three tiles at a time, with a beat between rows. Each tile settles once.
function glyph(target: string, column: number, row: number, step: number) {
  return step >= row * 7 + Math.floor(column / 3) ? target : " ";
}

export default function FlightBoard({ frame = Infinity }: { frame?: number }) {
  return (
    <section className="flight-board" aria-label="Diego Renzo Sariol, IT Senior Engineer at American Airlines">
      {rows.map((text, row) => (
        <span key={text} aria-hidden="true">
          {Array.from(text).map((target, column) => {
            const current = glyph(target, column, row, frame);
            const previous = glyph(target, column, row, frame - 1);
            return (
              <b key={column}>
                {current}
                {previous !== current && <i key={frame} data-before={previous} data-after={current} />}
              </b>
            );
          })}
        </span>
      ))}
    </section>
  );
}
