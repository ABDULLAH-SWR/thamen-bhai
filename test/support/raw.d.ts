// Vite's `?raw` suffix imports a file's text as a string, with no Node types needed.
declare module '*?raw' {
  const content: string;
  export default content;
}
