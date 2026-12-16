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
      entry: { "dovetail-designer": "src/index.ts", core: "src/core/index.ts" },
      formats: ["es"],
      fileName: (_format, name) => `${name}.js`,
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
