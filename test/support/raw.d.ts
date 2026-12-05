// Vite's `?raw` suffix imports a file's text as a string, with no Node types needed.
declare module '*?raw' {
  const content: string;
  export default content;
}

// Vite's `import.meta.glob`, as the tests use it: eager imports of every matching file.
interface ImportMeta {
  glob<T>(
    pattern: string,
    options: { eager: true; import: 'default'; query?: string },
  ): Record<string, T>;
}
