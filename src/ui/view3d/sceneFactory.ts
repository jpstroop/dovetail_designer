import { createContext } from "react";
import type { SceneFactory } from "./cornerScene";
import { createCornerScene } from "./cornerScene";

/** What makes the 3D view's scene: three.js in a WebGL canvas, unless a provider gives another. */
export const SceneFactoryContext = createContext<SceneFactory>(createCornerScene);
