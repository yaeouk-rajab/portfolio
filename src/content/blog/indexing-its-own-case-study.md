---
title: "I indexed my assistant's own case study, and my evals caught the regression"
description: "Adding one page about the assistant to its own index pushed a correct answer out of the top results. What the first CI run showed, what I measured, and what I changed."
date: 2026-12-11
tags: ["rag", "evals", "ai-engineering"]
draft: false
---

The assistant on this site answers questions about me from my pages and the READMEs of nine public repos. After I wrote its case study, I added that page to its sources so it could answer questions about itself. The first CI run of the answer evals then scored 38/40 and went red.

## What went red

The script exits with an error on any miss, so GitHub marked the run failed. But two questions that had passed before now failed:

- **"What award has Ahmed received?"** The answer mentioned an Olympiad award, then described how the assistant's own retrieval had once missed it. It was answering from the case study, not from the resume.
- **"Where is Ahmed studying?"** The answer said it had no information.

## Measuring before changing anything

I built two indexes from the live site, one with the case-study page and one without, and ran the 35 retrieval questions against both:

- With the page: hit@4 0.89, hit@8 0.97, MRR 0.77.
- Without it: hit@4 0.91, hit@8 1.00, MRR 0.83.

For the award question, the case study took the top two slots and the resume chunk that actually contains the award fell to rank 6. The page is about Ahmed, an award and retrieval, so it matches a lot of questions about him. Adding content *about* the system to the system's own inputs changes what the system retrieves.

## The second failure was a different problem

With the page removed the award question passed, but "Where is Ahmed studying?" still failed. The top four chunks held no education text, yet "Which university does Ahmed attend?" found it immediately. The resume says "Education: IT student" and never "studying", which is probably why, though I did not verify the mechanism.

Raising top-k from 4 to 6 retrieved the chunk. Three local runs of the answer evals then separated the two effects:

- Without the page, top-4: the 20 grounded cases scored 19/20.
- Without the page, top-6: 40/40 overall.
- With the page, top-6: 38/40.

So a larger top-k fixed the vocabulary miss but did not rescue the page. I took the page out of the index and kept top-6.

## Two smaller lessons

**A failure that flips is not a known failure.** My README listed two cases as known failures. In CI both passed, and later one of them failed again in a local rerun. Sampling makes some cases flaky, so requiring 40/40 was a bad gate. The workflow now passes at 90%.

**Test the index you ship.** My earlier numbers were from an index without the new page. The regression only appeared because the CI job re-fetched the live sources, which is the same thing production does.

## What this does not show

- Each score is a single run, and model output is not deterministic.
- The hit@4 change is one question out of 35. The MRR drop and the award question's rank are better evidence, but the sets are small and I wrote the questions myself.
- The judge and the answering model are the same family, Gemini.
- I did not try to keep the page in the index by other means, such as excluding it from generic questions about me.
- The assistant can no longer answer from its own case study. That is a real cost.

The full write-up is in the [README](https://github.com/yaeouk-rajab/portfolio-assistant#what-the-first-ci-run-found), and the project page is at [portfolio-assistant](/projects/portfolio-assistant).
