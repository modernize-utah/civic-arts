import { scoreText } from "@/lib/annual/review";

// Task 4.5: score cards in the approved design. The overall score leads in gold; Wellness teal, Impact pink.
export function ScoreCards({ wellness, impact, overall, note }: { wellness: number | null; impact: number | null; overall: number | null; note?: string }) {
  return (
    <div className="scores">
      <div className="score overall">
        <div className="big">{scoreText(overall)}<small> / 10</small></div>
        <div><div className="name">Overall performance score</div><div className="weight">40% Wellness plus 60% Impact.{note ? ` ${note}` : ""}</div></div>
      </div>
      <div className="score wellness"><div className="big">{scoreText(wellness)}<small> / 10</small></div><div className="name">Wellness score</div><div className="weight">Operational health. 40% of the total.</div></div>
      <div className="score impact"><div className="big">{scoreText(impact)}<small> / 10</small></div><div className="name">Impact score</div><div className="weight">Community value. 60% of the total.</div></div>
    </div>
  );
}
