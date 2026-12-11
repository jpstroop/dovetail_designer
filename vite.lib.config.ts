import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { CSS_TARGET } from "./vite.config";

export default defineConfig({
  plugins: [react()],
  build: {
    outDir: "lib",
    cssTarget: CSS_TARGET,
    emptyOutDir: true,
    copyPublicDir: false,
    lib: {
      entry: "src/index.ts",
      formats: ["es"],
      fileName: "dovetail-designer",
      cssFileName: "dovetail-designer",
    },
    rolldownOptions: {
      external: [
        "react",
        "react-dom",
        "react/jsx-runtime",
        "three",
        /^three\//,
        "dtaw-common",
        /^dtaw-common\//,
      ],
    },
  },
});
