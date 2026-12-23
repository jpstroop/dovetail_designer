import { Component } from "react";
import type { JSX } from "react";
import type { ReactNode } from "react";
import type { Design } from "../../core/design/design";
import { ProblemText } from "../ProblemText";

interface BoundaryProps {
  readonly design: Design;
  readonly onNew: () => void;
  readonly children: ReactNode;
}

interface BoundaryState {
  readonly design: Design;
  readonly failure: string | undefined;
}

/**
 * Shows its children for a design, or if they fail to render it, says so and offers a new design,
 * leaving the header to open another. A different design tries its children again.
 */
export class DesignBoundary extends Component<BoundaryProps, BoundaryState> {
  override state: BoundaryState = { design: this.props.design, failure: undefined };

  static getDerivedStateFromError(error: unknown): Partial<BoundaryState> {
    return { failure: String(error) };
  }

  static getDerivedStateFromProps(
    props: BoundaryProps,
    state: BoundaryState,
  ): Partial<BoundaryState> | null {
    return props.design === state.design ? null : { design: props.design, failure: undefined };
  }

  override render(): ReactNode {
    const { failure } = this.state;
    return failure === undefined ? this.props.children : this.fallback(failure);
  }

  private fallback(failure: string): JSX.Element {
    return (
      <main className="workspace">
        <div className="sections">
          <div className="dtaw-panel empty">
            <p>This design can’t be shown because of an error.</p>
            <ProblemText text={failure} />
            <p>Open another design, or start a new one.</p>
            <div>
              <button
                type="button"
                className="dtaw-button dtaw-button-primary"
                onClick={this.props.onNew}
              >
                New design
              </button>
            </div>
          </div>
        </div>
      </main>
    );
  }
}
