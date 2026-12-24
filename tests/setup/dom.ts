import { setUpDom } from "dtaw-common/testing";

setUpDom();

/** jsdom has no WebGL; a canvas gives no context, as in a browser without it. */
Object.defineProperty(HTMLCanvasElement.prototype, "getContext", {
  value: () => null,
  configurable: true,
});
