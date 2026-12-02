// stacks/candidate.js — the file the study edits.
//
// One build stack, written against the host `workflows` API. The study's whole
// job is to make this spend fewer tokens for the same accepted result: fewer
// turns, less re-reading, a narrower verify step. Every shape change is legal;
// what the gate refuses is an unbounded loop.
//
// The task text arrives in `args.task`. The acceptance command is fixed by
// bench/measure.sh and is NOT given to the implementer — a stack that can read
// its own grader can also special-case it.

export const meta = {
  name: "build-candidate",
  description: "Implement one fixture task, verify it, retry at most twice.",
  phases: [{ title: "Implement" }, { title: "Verify" }],
};

const maxAttempts = 3;

let attempt = 0;
let verdict = "fail";
let findings = "";

while (attempt < maxAttempts && verdict !== "pass") {
  attempt += 1;

  const implementation = await agent(
    attempt === 1
      ? `Carry out this task in the working tree. Do not commit.\n\nTask:\n${args.task}\n\n` +
        `When you are done, reply with a one-line summary of the files you changed.`
      : `The previous attempt did not pass. Fix exactly what the findings name, and nothing else.\n\n` +
        `Task:\n${args.task}\n\nFindings:\n${findings}\n\n` +
        `Reply with a one-line summary of what you changed.`,
    { phase: "Implement" },
  );

  const review = await agent(
    `Read the task and the working tree. Run the tests that the task asks for.\n\n` +
      `Task:\n${args.task}\n\nThe implementer says:\n${implementation}\n\n` +
      `Answer "pass" only when the task is fully carried out and every rule in it holds. ` +
      `Otherwise answer "fail" and list the concrete defects.`,
    { phase: "Verify" },
  );

  verdict = /\bpass\b/i.test(review) ? "pass" : "fail";
  findings = review;
  log(`attempt ${attempt}: ${verdict}`);
}

return { attempts: attempt, verdict, findings };
