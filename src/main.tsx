import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { DovetailDesigner } from "./ui/DovetailDesigner";
import "./ui/styles.css";
import "./page.css";

const root = document.getElementById("root");
if (root === null) {
  throw new Error("The page has no #root element.");
}
createRoot(root).render(
  <StrictMode>
    <DovetailDesigner />
  </StrictMode>,
);
