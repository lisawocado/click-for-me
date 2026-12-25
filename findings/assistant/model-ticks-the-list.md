# The model does the steps, the page only ticks them off

**Didn't pass.** Where: a helper that hears a request and carries it out on other web pages or on a pretend computer.

## What went wrong

See [The page carries out a settled list](settled-list.md).

## What I changed or tried

The list is the same, but the model does each step itself.

## Numbers

| Small model (4-bit) | Full model |
| --- | --- |
| 100 to 91 of 154 jobs, harmful starts 18 to 3 | not run |

Safer than today (3 harmful starts against 18), but it finished no more jobs: 91 of 154 against 100.

## Code and data

Rule, sentences and every outcome: [tests/settled-list](../../tests/settled-list).
