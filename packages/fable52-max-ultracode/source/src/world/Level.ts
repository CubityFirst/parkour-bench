/**
 * The course: Line M's first service, from Stop 01 to the Terminus. One hand-built line in six sections, each in
 * its own file under ./course, assembled here in route order. What the sections share (dimensions,
 * stops, marks, barriers, the wall run, and the coordinates on which two files meet) is ./course/Kit.
 *
 * World axes: +X east, +Y up, +Z south (north is -Z). Stop 01 is at the origin on a deck whose top
 * is y = 0, and the line runs north, east, then north again to the Terminus.
 */
import { LevelBuilder } from './LevelBuilder';
import type { LevelData } from './LevelTypes';
import { dressCourse } from './course/Dressing';
import { buildSection1 } from './course/Section1';
import { buildSection2 } from './course/Section2';
import { buildSection3 } from './course/Section3';
import { buildSection4 } from './course/Section4';
import { buildSection5 } from './course/Section5';
import { buildSection6 } from './course/Section6';

export const COURSE_NAME = 'Line M: First Service';

export function createLevel(): LevelData {
  const builder = new LevelBuilder(COURSE_NAME);
  buildSection1(builder);
  buildSection2(builder);
  buildSection3(builder);
  buildSection4(builder);
  buildSection5(builder);
  buildSection6(builder);
  dressCourse(builder);
  return builder.build();
}
