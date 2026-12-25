# Credits

Nothing from the projects below is copied into this repository, except for the texts of practice jobs, and the page in `assistant`, which I wrote for vLLM-Omni. The rest is what I tested with.

## The server

[vLLM-Omni](https://github.com/vllm-project/vllm-omni), Apache 2.0. Its live server runs the model. I wrote the page in `assistant/web` and its tests as a browser demo for vLLM-Omni, so its files carry the copyright line of that project.

## Models

| Model | What it did here |
| --- | --- |
| [Qwen3-Omni-30B-A3B-Instruct](https://huggingface.co/Qwen/Qwen3-Omni-30B-A3B-Instruct) | hears, sees and clicks: the "full" model |
| [Intel's 4-bit version of it](https://huggingface.co/Intel/Qwen3-Omni-30B-A3B-Instruct-int4-AutoRound) | the "small" model |
| Qwen3.8-27B | the bigger model for web pages |
| MolmoWeb2 9B | the model trained for web pages |
| Gemma 4 12B, Nemotron 3 Nano Omni | in the tests with several models |
| MiniCPM-o 4.5 | in the findings about pauses |
| Whisper tiny, Moonshine tiny, Qwen3-ASR-1.7B | speech recognisers |

Each model has a licence of its own. Please read it on the model's page before you use it.

## Practice pages

Many jobs come from [MiniWoB++](https://github.com/Farama-Foundation/miniwob-plusplus) 1.1.0, MIT licence. The texts of the jobs in `tests/worked-examples` are made by its pages. Its papers:

- Shi and others, *World of Bits: An Open-Domain Platform for Web-Based Agents*, ICML 2017
- Liu and others, *Reinforcement Learning on Web Interfaces using Workflow-Guided Exploration*, ICLR 2018

## Voices

Most sentences in the tests were spoken by computer voices. There are no recordings in this repository.
