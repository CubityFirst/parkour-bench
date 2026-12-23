/**
 * The contract check of the course renderer: what you see is what you collide with.
 *
 * Draws every visible solid of a course the way the renderer does, without making a single mesh,
 * and measures what was drawn: it must lie inside the solid's box (plus a few centimetres of
 * surface detail) and there must be something. The extras the course contract lets stick out, a
 * mast's cross-arms and lamp, are not measured; contact shadows lie on the deck and are not part
 * of the solid.
 */
import type { LevelData, Solid } from './LevelTypes';
import { acquireMaterials, releaseMaterials } from './Materials';
import { WorldBatches } from './WorldBatches';
import { drawDecor } from './WorldDecor';
import { WorldSite } from './WorldSite';
import { drawSolid, type WorldContext } from './WorldSolids';
import { WorldStops } from './WorldStops';

/** Marks stand up to 2 cm proud of their enamel; the rest is rounding. */
const DEFAULT_TOLERANCE = 0.03;

export interface SolidFinding {
  id: number;
  kind: string;
  tone: string;
  style: string;
  name: string;
  /** 'empty': nothing was drawn. 'outside': the drawing leaves the box by `excess` metres. */
  problem: 'empty' | 'outside';
  excess: number;
}

export interface CourseAudit {
  /** Visible solids drawn and measured. */
  checked: number;
  /** The farthest any drawing reaches outside its box, in metres. */
  worstExcess: number;
  /** Solids that break the contract. Empty when the course passes. */
  findings: SolidFinding[];
  /** Scenery items drawn without the renderer throwing (decor has no box to hold it to). */
  decorDrawn: number;
}

export function auditCourse(level: LevelData, tolerance = DEFAULT_TOLERANCE): CourseAudit {
  const materials = acquireMaterials();
  const out = new WorldBatches(materials, level, true);
  const probe = out.probe!;
  const stops = new WorldStops(materials, probe);
  const context: WorldContext = { materials, out, site: new WorldSite(level), stops };
  const audit: CourseAudit = { checked: 0, worstExcess: 0, findings: [], decorDrawn: 0 };
  const report = (solid: Solid, problem: SolidFinding['problem'], excess: number): void => {
    audit.findings.push({
      id: solid.id,
      kind: solid.kind,
      tone: solid.tone,
      style: solid.style ?? '',
      name: solid.name ?? '',
      problem,
      excess: Math.round(excess * 1000) / 1000,
    });
  };

  for (const solid of level.solids) {
    if (!solid.visible) continue;
    probe.reset();
    drawSolid(solid, context);
    audit.checked++;
    if (probe.isEmpty) {
      report(solid, 'empty', 0);
      continue;
    }
    const excess = Math.max(
      solid.minX - probe.minX,
      solid.minY - probe.minY,
      solid.minZ - probe.minZ,
      probe.maxX - solid.maxX,
      probe.maxY - solid.maxY,
      probe.maxZ - solid.maxZ,
    );
    audit.worstExcess = Math.max(audit.worstExcess, excess);
    if (excess > tolerance) report(solid, 'outside', excess);
  }
  for (const item of level.decor) {
    drawDecor(item, context, level.finish);
    audit.decorDrawn++;
  }

  stops.dispose();
  out.dispose();
  releaseMaterials();
  return audit;
}
