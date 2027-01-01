---
title: "One gap is rarely alone"
description: "When you find something missing, inspect the whole codebase for the same kind of gap instead of only closing the one reported."
date: 2027-01-01
tags: ["engineering", "code-review", "maintenance"]
image: "/blog/one-gap-is-rarely-alone-og.png"
draft: false
---

Someone reports that something is missing. You find the spot, fix it, test it and close the ticket. It feels finished.

It often isn't. A gap is usually a symptom, and whatever caused it has had time to cause others.

## Why gaps come in groups

A missing behaviour rarely comes from a single slip. More often something upstream allowed it: two parts of a system that should match but are built separately, a rule everyone assumes but nobody wrote down, or a change made in one place and forgotten in its twin.

None of those happen only once. If one feature drifted, others probably drifted the same way.

## Treat the report as a clue

Before closing a gap, ask three questions:

1. **What kind of mistake is this?** Describe the pattern, not just the instance. "This button is missing" becomes "these two parts no longer do the same things."
2. **Where else could it have happened?** Inspect the whole codebase for that pattern, including the parts you believe are fine.
3. **What would have stopped it?** A test, a checklist, a written rule, or an instruction to your AI assistant.

## Expect to find more than you wanted

A wide inspection can turn one small task into a long list. That isn't the inspection creating work. The work was already there, waiting for someone else to report it one piece at a time.

You may also find that the part you used as your reference has faults of its own. Compare both sides with what the user actually needs, not only with each other.

You don't have to fix everything at once. List what you find, decide what matters, and record what you're leaving. A known gap you chose to keep is very different from one you don't know about.

## The habit

Fix the reported problem. Then go looking for its siblings. Then make it harder for the next one to be born.

The report shows you where to start looking, not where to stop.
