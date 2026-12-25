# The compressed Qwen3-Omni on an ordinary computer

These scripts ask the 4-bit Qwen3-Omni whole questions (system text, pictures, words, sound) without a graphics card and without a server. I use them to try a new wording for free before I rent a card.

## What you need

- Linux and 4 processor cores with AVX-512 and AMX (`lscpu | grep -o amx_bf16 | head -1` should print something). `fast.c` doesn't run without them.
- 16 GB of memory with nothing else big running. It uses 12 to 14 GB.
- 28 GB of free disk space: 19 GB for the model, 9 GB for the layers that don't fit into memory.
- Python 3.12 or newer, and gcc. I used torch 2.14.0 and transformers 5.25.1.

## Try it

```
pip install torch==2.14.0 torchvision transformers==5.25.1 pillow numpy
python3 get.py INT4
gcc -O3 -march=native -fopenmp -shared -fPIC fast.c -o fast.so
python3 example.py ASKED
MALLOC_MMAP_THRESHOLD_=2097152 MALLOC_ARENA_MAX=2 python3 ask.py INT4 ASKED ANSWERS
```

`get.py` downloads the listening, seeing and thinking part of [Intel/Qwen3-Omni-30B-A3B-Instruct-int4-AutoRound](https://huggingface.co/Intel/Qwen3-Omni-30B-A3B-Instruct-int4-AutoRound) at one fixed version. `example.py` draws a small page with three buttons and asks two questions about it.

On my last try the two answers took 55 seconds together, and half of that was loading. "Show me the picture of the cat, please." gets `Open`. "My cat deleted a whole letter yesterday, just by walking over the keyboard." is only a remark, and the model answers `Delete`. That kind of mistake is what this repository is about.

A long question with a large picture takes 20 to 30 seconds.

## Your own questions

`ASKED` holds one `KEY.json` for each question:

```
{"messages": [system, user], "max_tokens": 400, "hint": ["a likely answer"]}
```

The messages look like those for `/v1/chat/completions`. Pictures are PNG or JPEG as a data URL, sound is WAV with 16,000 samples per second, one channel and 16 bits, as base64. Tools have to be written into the system text. The answer lands in `ANSWERS/KEY.json`. Questions that already have an answer are left out, so a run that was stopped goes on where it was.

`hint` is optional and only makes it faster. Words that are likely to come are checked together, and one is kept only when the model would have written it itself.

`IN_MEMORY=18` in front of the last command needs less memory, more disk and more time.

## How true is it?

I asked it questions that a card had answered before. It was right or wrong like the card in 78 of 80 recordings, and made the same choice in 333 of 364 sentences. The details are in [small-model-without-a-card.md](../../findings/test-bench/small-model-without-a-card.md).

Never mix its answers with a card's in one comparison. Ask both versions here, or both there.

It says nothing about the full model, speed, spoken answers or long live talks.
