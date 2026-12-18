import { inline, type Block } from "@/lib/help";
import { tableWrapClass } from "@mc/portal-core/ui-classes";
import { guideClass, guideMetaClass, guideShotClass, guideTocClass } from "@mc/portal-core/ui-misc";
import { kickerClass } from "@mc/portal-core/ui-annual";

// Help: one guide drawn from its file, in the portal's design. Headings get anchors so "Help for this page"
// and the contents list can jump to them.

const Text = ({ text }: { text: string }) => (
  <>
    {inline(text).map((p, i) => (p.bold ? <strong key={i}>{p.text}</strong> : p.code ? <code key={i}>{p.text}</code> : <span key={i}>{p.text}</span>))}
  </>
);

export function GuideView({ blocks }: { blocks: Block[] }) {
  const sections = blocks.filter((b): b is Extract<Block, { pages: string[] }> => b.kind === "h2");
  return (
    <article className={guideClass}>
      {blocks.map((b, i) => {
        switch (b.kind) {
          case "h1":
            return (
              <div key={i}>
                <h1>{b.text}</h1>
                {sections.length > 2 && (
                  <nav className={guideTocClass} aria-label="Contents">
                    <p className={kickerClass}>Contents</p>
                    <ol>{sections.map((s) => <li key={s.id}><a href={`#${s.id}`}>{s.text}</a></li>)}</ol>
                  </nav>
                )}
              </div>
            );
          case "h2":
            return <h2 key={i} id={b.id} tabIndex={-1}>{b.text}</h2>;
          case "h3":
            return <h3 key={i} id={b.id} tabIndex={-1}>{b.text}</h3>;
          case "meta":
            return (
              <dl key={i} className={guideMetaClass}>
                {b.items.map((m) => <div key={m.label}><dt>{m.label}</dt><dd>{m.value}</dd></div>)}
              </dl>
            );
          case "p":
            return <p key={i}><Text text={b.text} /></p>;
          case "ol":
          case "ul": {
            const L = b.kind;
            return (
              <L key={i}>
                {b.items.map((it, j) => (
                  <li key={j}>
                    <Text text={it.text} />
                    {it.sub.length > 0 && <ul>{it.sub.map((s, k) => <li key={k}><Text text={s} /></li>)}</ul>}
                  </li>
                ))}
              </L>
            );
          }
          case "img":
            return (
              <figure key={i} className={guideShotClass}>
                { }
                <img src={b.src} alt={b.alt} loading="lazy" />
                <figcaption>{b.alt} (sample data)</figcaption>
              </figure>
            );
          case "table":
            return (
              <div key={i} data-ui="table-wrap" className={tableWrapClass}>
                <table>
                  <thead><tr>{b.head.map((h, j) => <th key={j} scope="col"><Text text={h} /></th>)}</tr></thead>
                  <tbody>{b.rows.map((r, j) => <tr key={j}>{r.map((c, k) => <td key={k}><Text text={c} /></td>)}</tr>)}</tbody>
                </table>
              </div>
            );
        }
      })}
    </article>
  );
}
