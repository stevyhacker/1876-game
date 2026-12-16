declare module '*.svg?raw' {
  const svg: string;
  export default svg;
}

declare module '*.wav?inline' {
  const dataURL: string;
  export default dataURL;
}

declare module '*.mp3?inline' {
  const dataURL: string;
  export default dataURL;
}
