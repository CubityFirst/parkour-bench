/**
 * The tests run in Node, but the project installs no Node typings (it ships nothing that runs
 * there). This declares the one function a test needs, to read the stylesheet as text: the
 * test runner itself turns an imported .css file into an empty string.
 */
declare module 'node:fs' {
  export function readFileSync(path: URL, encoding: 'utf8'): string;
}
