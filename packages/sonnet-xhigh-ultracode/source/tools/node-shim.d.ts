// The dev scripts in this folder run under Node but the project deliberately ships no
// @types/node; this declares the only Node globals they touch.
declare const process: {
  argv: string[];
  exit(code?: number): never;
};
