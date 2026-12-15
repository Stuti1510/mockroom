import { describe, expect, it } from "vitest";
import { countFillers, wordsPerMinute, paceVerdict } from "@/lib/metrics";
import { evidenceFound, scoreAnswer } from "@/lib/scoring";
import { QUESTIONS, getQuestion, pickQuestions } from "@/lib/questions";
import { headAngles, isLookingAtCamera, eyeContactPct } from "@/lib/gaze";

describe("fillers", () => {
  it("counts pause words but not real uses of 'like'", () => {
    const r = countFillers("Um, so basically a B-tree is like, sorted. It works like a stack. Uh, you know, actually yes.");
    expect(r.byWord.um).toBe(1);
    expect(r.byWord.uh).toBe(1);
    expect(r.byWord.basically).toBe(1);
    expect(r.byWord.like).toBe(1);
    expect(r.byWord["you know"]).toBe(1);
    expect(r.byWord.actually).toBe(1);
  });
  it("does not count 'you know what' style phrases", () => {
    expect(countFillers("Do you know what a mutex is").total).toBe(0);
  });
});

describe("pace", () => {
  it("computes wpm and ignores short samples", () => {
    const text = Array.from({ length: 140 }, () => "word").join(" ");
    expect(wordsPerMinute(text, 60)).toBe(140);
    expect(wordsPerMinute("too short", 60)).toBeNull();
    expect(paceVerdict(140)).toBe("good");
    expect(paceVerdict(190)).toBe("fast");
  });
});

describe("evidence check", () => {
  const answer = "A B-tree keeps keys sorted, so range queries can use it. A hash index only helps with exact matches.";
  it("accepts verbatim and punctuation-different quotes", () => {
    expect(evidenceFound("keeps keys sorted so range queries can use it", answer)).toBe(true);
    expect(evidenceFound("A hash index only helps with exact matches", answer)).toBe(true);
  });
  it("rejects words the candidate never said", () => {
    expect(evidenceFound("indexes slow down inserts and updates", answer)).toBe(false);
  });
});

describe("scoring", () => {
  const q = getQuestion("dbms-index")!;
  const answer = "An index is a separate structure so the database can find rows without scanning the whole table. A B-tree keeps keys sorted so range queries and order by work. A hash index only helps with exact equality lookups.";

  it("scores only verified points and penalises verified errors", () => {
    const g = scoreAnswer(answer, q.keyPoints, {
      covered: [
        { pointId: "what", evidence: "find rows without scanning the whole table" },
        { pointId: "btree", evidence: "A B-tree keeps keys sorted so range queries and order by work" },
        { pointId: "hash", evidence: "A hash index only helps with exact equality lookups" },
        { pointId: "cost", evidence: "indexes slow down writes" }, // not said → must be dropped
        { pointId: "made-up", evidence: "A B-tree keeps keys sorted" }, // unknown id → dropped
      ],
      errors: [{ quote: "hash indexes are great for ranges", correction: "x" }], // not said → dropped
      feedback: "ok",
      followUp: null,
    });
    expect(g.covered.map((c) => c.id).sort()).toEqual(["btree", "hash", "what"]);
    expect(g.missed.map((m) => m.id)).toEqual(["cost"]);
    expect(g.errors).toHaveLength(0);
    expect(g.score).toBe(8.6); // 6 of 7 weight
  });

  it("applies the error penalty", () => {
    const g = scoreAnswer("A hash index is better for range queries than a B-tree in every case.", q.keyPoints, {
      covered: [],
      errors: [{ quote: "A hash index is better for range queries", correction: "Hash indexes cannot serve range queries." }],
      feedback: "",
      followUp: null,
    });
    expect(g.errors).toHaveLength(1);
    expect(g.score).toBe(0);
    expect(g.verdict).toBe("incorrect");
  });

  it("gives zero for an empty answer", () => {
    expect(scoreAnswer("um", q.keyPoints, { covered: [], errors: [], feedback: "", followUp: null }).verdict).toBe("no answer");
  });
});

describe("question bank", () => {
  it("has unique ids and key points on every question", () => {
    const ids = new Set(QUESTIONS.map((q) => q.id));
    expect(ids.size).toBe(QUESTIONS.length);
    for (const q of QUESTIONS) {
      expect(q.keyPoints.length).toBeGreaterThanOrEqual(3);
      expect(new Set(q.keyPoints.map((k) => k.id)).size).toBe(q.keyPoints.length);
      expect(q.modelAnswer.length).toBeGreaterThan(100);
    }
  });
  it("picks the requested number without repeats", () => {
    const qs = pickQuestions("technical", "Mixed", 5);
    expect(new Set(qs.map((q) => q.id)).size).toBe(5);
  });
});

describe("gaze", () => {
  const rotY = (deg: number) => {
    const r = (deg * Math.PI) / 180;
    // column-major 4x4 rotation about Y
    return [Math.cos(r), 0, -Math.sin(r), 0, 0, 1, 0, 0, Math.sin(r), 0, Math.cos(r), 0, 0, 0, 0, 1];
  };
  it("reads head yaw from the matrix", () => {
    expect(Math.round(headAngles(rotY(30)).yaw)).toBe(30);
    expect(Math.round(headAngles(rotY(0)).yaw)).toBe(0);
  });
  it("counts facing the camera and rejects turned heads or eyes looking away", () => {
    expect(isLookingAtCamera(headAngles(rotY(5)), {})).toBe(true);
    expect(isLookingAtCamera(headAngles(rotY(35)), {})).toBe(false);
    expect(isLookingAtCamera(headAngles(rotY(0)), { eyeLookDownLeft: 0.8, eyeLookDownRight: 0.8 })).toBe(false);
  });
  it("needs enough samples", () => {
    expect(eyeContactPct({ samples: 5, looking: 5, noFace: 0 })).toBeNull();
    expect(eyeContactPct({ samples: 20, looking: 15, noFace: 2 })).toBe(75);
  });
});
