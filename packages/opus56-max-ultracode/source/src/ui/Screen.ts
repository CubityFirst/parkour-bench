import { element, uniqueId } from './dom';
import type { Row } from './rows';

export type ScreenName = 'title' | 'pause' | 'controls' | 'settings' | 'finish';

/** One page of the menu: a heading, whatever it has to say, and its rows. */
export interface Screen {
  readonly name: ScreenName;
  readonly element: HTMLElement;
  /** From top to bottom, in the order the arrow keys visit them. */
  readonly rows: readonly Row[];
}

/** Builds a page. `content` includes the rows' elements, laid out as the page likes. */
export function createScreen(name: ScreenName, heading: HTMLElement, rows: readonly Row[], ...content: Node[]): Screen {
  heading.id = uniqueId('heading');
  const page = element('section', `screen screen--${name}`, heading, ...content);
  page.setAttribute('aria-labelledby', heading.id);
  if (name !== 'title') {
    page.setAttribute('role', 'dialog');
    page.setAttribute('aria-modal', 'true');
  }
  page.hidden = true;
  return { name, element: page, rows };
}

/** The heading of every page but the title. */
export function screenHeading(text: string): HTMLElement {
  return element('h2', 'heading line', text);
}

/** Stacks rows into a list. */
export function rowList(...rows: readonly Row[]): HTMLElement {
  return element('div', 'rows', ...rows.map((row) => row.element));
}
