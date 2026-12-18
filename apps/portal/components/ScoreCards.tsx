import { scoreText } from "@/lib/annual/review";
import {
  scoreBigImpactClass,
  scoreBigOverallClass,
  scoreBigWellnessClass,
  scoreImpactClass,
  scoreNameClass,
  scoreNameOverallClass,
  scoreOverallClass,
  scoresClass,
  scoreWeightClass,
  scoreWeightOverallClass,
  scoreWellnessClass,
} from "@mc/portal-core/ui-board";

// Task 4.5: score cards in the approved design. The overall score leads in gold; Wellness teal, Impact pink.
export function ScoreCards({ wellness, impact, overall, note }: { wellness: number | null; impact: number | null; overall: number | null; note?: string }) {
  return (
    <div className={scoresClass}>
      <div className={scoreOverallClass}>
        <div className={scoreBigOverallClass}>{scoreText(overall)}<small> / 10</small></div>
        <div><div className={scoreNameOverallClass}>Overall performance score</div><div className={scoreWeightOverallClass}>40% Wellness plus 60% Impact.{note ? ` ${note}` : ""}</div></div>
      </div>
      <div className={scoreWellnessClass}><div className={scoreBigWellnessClass}>{scoreText(wellness)}<small> / 10</small></div><div className={scoreNameClass}>Wellness score</div><div className={scoreWeightClass}>Operational health. 40% of the total.</div></div>
      <div className={scoreImpactClass}><div className={scoreBigImpactClass}>{scoreText(impact)}<small> / 10</small></div><div className={scoreNameClass}>Impact score</div><div className={scoreWeightClass}>Community value. 60% of the total.</div></div>
    </div>
  );
}
