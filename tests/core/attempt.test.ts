import { describe } from "vitest";
import { expect } from "vitest";
import { it } from "vitest";
import { attempt } from "../../src/core/attempt";
import { attemptAsync } from "../../src/core/attempt";
import { DesignError } from "../../src/core/designError";

describe("attempt", () => {
  it("returns the result when nothing is thrown", () => {
    expect(attempt(() => 3, DesignError)).toBe(3);
  });

  it("returns an error of the given kind", () => {
    const result = attempt(() => {
      throw new DesignError("too wide");
    }, DesignError);
    expect(result).toBeInstanceOf(DesignError);
  });

  it("rethrows any other error", () => {
    expect(() =>
      attempt(() => {
        throw new TypeError("a bug");
      }, DesignError),
    ).toThrow(/a bug/);
  });
});

describe("attemptAsync", () => {
  it("resolves to the result, or to an error of the given kind", async () => {
    await expect(attemptAsync(() => Promise.resolve(3), DesignError)).resolves.toBe(3);
    const error = await attemptAsync(
      () => Promise.reject(new DesignError("too wide")),
      DesignError,
    );
    expect(error).toBeInstanceOf(DesignError);
  });

  it("rejects with any other error", async () => {
    await expect(
      attemptAsync(() => Promise.reject(new TypeError("a bug")), DesignError),
    ).rejects.toThrow(/a bug/);
  });
});
