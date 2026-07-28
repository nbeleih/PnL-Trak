import { describe, expect, it } from "vitest"
import { APICallError } from "@ai-sdk/provider"
import { RetryError } from "ai"

import { describeProviderError } from "@/lib/ai/errors"

function apiError(statusCode: number, body?: unknown) {
  return new APICallError({
    message: "You exceeded your current quota, please check your plan and billing details.",
    url: "https://api.openai.com/v1/responses",
    requestBodyValues: {},
    statusCode,
    responseBody: body === undefined ? undefined : JSON.stringify(body),
    isRetryable: false,
  })
}

const QUOTA_BODY = {
  error: { code: "insufficient_quota", message: "You exceeded your current quota." },
}

describe("describeProviderError", () => {
  it("names credit as the cause for insufficient_quota", () => {
    const message = describeProviderError(apiError(429, QUOTA_BODY), "openai")
    expect(message).toContain("out of credit")
    expect(message).toContain("platform.openai.com/settings/organization/billing")
  })

  it("clarifies that a spend limit is not a balance", () => {
    const message = describeProviderError(apiError(429, QUOTA_BODY), "openai")
    expect(message).toContain("spend limit is not the same as a balance")
  })

  it("unwraps RetryError to classify the underlying failure", () => {
    const wrapped = new RetryError({
      message: "Failed after 3 attempts.",
      reason: "maxRetriesExceeded",
      errors: [apiError(429, QUOTA_BODY)],
    })
    expect(describeProviderError(wrapped, "openai")).toContain("out of credit")
  })

  it("distinguishes rate limiting from exhausted credit on the same status", () => {
    const body = { error: { code: "rate_limit_exceeded" } }
    const message = describeProviderError(apiError(429, body), "openai")
    expect(message).toContain("rate-limiting")
    expect(message).not.toContain("out of credit")
  })

  it("points at the key for 401", () => {
    const message = describeProviderError(apiError(401), "openai")
    expect(message).toContain("rejected this key")
    expect(message).toContain("platform.openai.com/api-keys")
  })

  it("points at the model for 404", () => {
    expect(describeProviderError(apiError(404), "openai")).toContain(
      "doesn't recognize the selected model"
    )
  })

  it("blames the provider for 5xx", () => {
    expect(describeProviderError(apiError(503), "openai")).toContain(
      "trouble on their end"
    )
  })

  it("uses provider-specific billing links", () => {
    const message = describeProviderError(apiError(429, QUOTA_BODY), "anthropic")
    expect(message).toContain("Anthropic")
    expect(message).toContain("console.anthropic.com/settings/billing")
  })

  it("survives a malformed response body", () => {
    const broken = new APICallError({
      message: "boom",
      url: "https://api.openai.com/v1/responses",
      requestBodyValues: {},
      statusCode: 429,
      responseBody: "<html>not json</html>",
      isRetryable: false,
    })
    // Falls back to the generic 429 branch rather than throwing.
    expect(describeProviderError(broken, "openai")).toContain("rate-limiting")
  })

  it("handles non-API errors such as network failures", () => {
    const message = describeProviderError(new TypeError("fetch failed"), "openai")
    expect(message).toContain("Couldn't reach OpenAI")
    expect(message).toContain("fetch failed")
  })
})
