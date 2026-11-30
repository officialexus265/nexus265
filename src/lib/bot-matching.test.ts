import test from "node:test";
import assert from "node:assert/strict";
import { findBestBotMatch, normalizeBotText, scoreBotMatch } from "./bot-matching";

test("normalizes case, punctuation and repeated whitespace", () => {
  assert.equal(normalizeBotText("  WEBSITE   Pricing?! "), "website pricing");
});

test("matches an exact trained question with full confidence", () => {
  assert.equal(scoreBotMatch("How much does a website cost?", "How much does a website cost"), 1);
});

test("accepts a close wording variation above the confidence threshold", () => {
  const match = findBestBotMatch(
    "How much does website development cost",
    [
      { id: "pricing", text: "How much does a website cost for development?" },
      { id: "hosting", text: "How do I renew my hosting plan?" },
    ]
  );
  assert.equal(match?.id, "pricing");
});

test("rejects unrelated questions instead of guessing", () => {
  const match = findBestBotMatch(
    "Where is my parcel delivery?",
    [
      { id: "pricing", text: "How much does a website cost?" },
      { id: "hosting", text: "How do I renew my hosting plan?" },
    ]
  );
  assert.equal(match, null);
});

test("rejects ambiguous matches when two candidates are similarly relevant", () => {
  const match = findBestBotMatch(
    "website development price",
    [
      { id: "a", text: "Website development price and packages" },
      { id: "b", text: "Price packages for website development" },
    ]
  );
  assert.equal(match, null);
});
