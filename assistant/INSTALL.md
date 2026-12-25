# Install

You need Linux, [`uv`](https://docs.astral.sh/uv/), Chrome 121 or newer, and an NVIDIA card. The compressed model runs on a card with 24 GB, the full one needs 96 GB. The model can run on another computer than the browser, see [below](#the-model-runs-on-another-computer).

The model runs on [vLLM-Omni](https://github.com/vllm-project/vllm-omni). The assistant needs a few changes to it that aren't merged yet, so install exactly the version below. It is vLLM-Omni of December 23, 2026 plus these changes:

- the part of the model that hears and sees runs without the part that speaks ([#12986](https://github.com/vllm-project/vllm-omni/pull/12986)). Without this it doesn't fit on one card.
- the model keeps what it has already done in mind ([#12941](https://github.com/vllm-project/vllm-omni/pull/12941)), and several steps of one answer stay together ([#12864](https://github.com/vllm-project/vllm-omni/pull/12864)).

## 1. The server

```bash
git clone https://github.com/lisawocado/vllm-omni.git
cd vllm-omni
git checkout 30ec8c707
uv venv --python 3.12 && source .venv/bin/activate
uv pip install vllm==0.35.0
uv pip install -e '.[server-vad]'
```

- `server-vad` brings the speech detection. Without it the server starts, but no conversation with a microphone opens.
- vLLM 0.35.0 is built with CUDA 13.2, which needs the NVIDIA driver 595 or newer. An older driver refuses some parts of it unless NVIDIA's `cuda-compat-13-2` is installed too and its folder is in `LD_LIBRARY_PATH`. It ran that way with driver 580.
- If starting fails because `libGL` is missing, replace `opencv-python` with `opencv-python-headless==5.1.0.95`.
- A warning that the versions of vLLM and vLLM-Omni don't match is normal here.

## 2. The model

Choose one of the two. The download comes first, because the server gives up when a part isn't ready in time. After that, the start takes about three minutes.

### Compressed model, 24 GB card

The download is about 25 GB. On an NVIDIA L4 the running server used 21,400 of 23,000 MiB, so close other programs that use the card.

Save this as `qwen3_omni_24gb.yaml` in the `vllm-omni` folder:

```yaml
base_config: vllm_omni/deploy/qwen3_omni_duplex_thinker_only.yaml
duplex_session:
  max_sessions: 8
stages:
  - stage_id: 0
    moe_backend: auto
    gpu_memory_utilization: 0.97
    max_model_len: 16384
    max_num_seqs: 4
    max_num_batched_tokens: 2048
    mm_processor_cache_gb: 1
    limit_mm_per_prompt: {image: 64, audio: 32, video: 0}
    mm_processor_kwargs:
      size: {shortest_edge: 3136, longest_edge: 1048576}
platforms:
  cuda:
    stages:
      - stage_id: 0
        compilation_config: {mode: 0, cudagraph_mode: FULL_DECODE_ONLY, cudagraph_capture_sizes: [1, 2, 4], custom_ops: ["+rotary_embedding"]}
```

```bash
hf download Intel/Qwen3-Omni-30B-A3B-Instruct-int4-AutoRound --revision c3ef7bbf0b9d866866136c1d08b6314d27f7e151
export VLLM_USE_FLASHINFER_SAMPLER=0
vllm serve Intel/Qwen3-Omni-30B-A3B-Instruct-int4-AutoRound \
    --revision c3ef7bbf0b9d866866136c1d08b6314d27f7e151 \
    --omni --trust-remote-code --host 127.0.0.1 --port 8091 \
    --allowed-origins '["http://localhost:7870", "chrome-extension://mmgcldiolbafjmclfhbpjefihfignino"]' \
    --stage-init-timeout 600 --init-timeout 700 \
    --deploy-config qwen3_omni_24gb.yaml
```

`max_num_seqs: 4` matters: the page asks several small questions at once. With 1 they wait for each other, the first step takes about 10 seconds instead of 2, and a "stop" can be understood too late. `compilation_config` makes the answers faster. It has to stand under `platforms`, because the base file has its own one there, which would replace it. `moe_backend: auto` can go once [#11065](https://github.com/vllm-project/vllm-omni/pull/11065) is merged.

### Full model, 96 GB card

Save this as `qwen3_omni_96gb.yaml` in the `vllm-omni` folder:

```yaml
base_config: vllm_omni/deploy/qwen3_omni_duplex_thinker_only.yaml
duplex_session:
  max_sessions: 8
```

```bash
hf download Qwen/Qwen3-Omni-30B-A3B-Instruct --revision 26291f793822fb6be9555850f06dfe95f2d7e695
export VLLM_USE_FLASHINFER_SAMPLER=0
vllm serve Qwen/Qwen3-Omni-30B-A3B-Instruct \
    --revision 26291f793822fb6be9555850f06dfe95f2d7e695 \
    --omni --trust-remote-code --host 127.0.0.1 --port 8091 \
    --allowed-origins '["http://localhost:7870", "chrome-extension://mmgcldiolbafjmclfhbpjefihfignino"]' \
    --stage-init-timeout 600 --init-timeout 700 \
    --deploy-config qwen3_omni_96gb.yaml
```

The server is ready when `curl http://127.0.0.1:8091/health` answers without an error.

## 3. The page

It is plain JavaScript, so there is nothing to build. In a second terminal, on the computer with the browser:

```bash
git clone https://github.com/lisawocado/click-for-me.git
python3 -m http.server 7870 --bind 127.0.0.1 --directory click-for-me/assistant/web
```

1. Open <http://localhost:7870> in Chrome.
2. With the compressed model, change the field **Model** to `Intel/Qwen3-Omni-30B-A3B-Instruct-int4-AutoRound`. The page starts with the name of the full one.
3. Choose a **Task**, press **Start**, allow the microphone and speak when it says "Listening".

What to say:

| Task | Try |
| --- | --- |
| Moving squares | "Keep clicking the blue square every time it moves." |
| Order form | "My name is Ada, I live in Paris and I want a large. Then send it." |
| Pretend computer | "Put eggs on the shopping list." |

**Stop** or the Esc key ends it at once.

## 4. The Chrome extension

This is an early version. It works on the website that is open in one tab, and there it acts as you.

1. Open `chrome://extensions`, turn on **Developer mode**, press **Load unpacked** and choose the folder `click-for-me/assistant/web`.
2. Open a website and press the button **Let vLive use this tab** in the toolbar. It may hide behind the puzzle piece, where it is called "vLive in this tab". The assistant opens at the side.
3. Set **Model** as above and press **Start**. The first time, a tab opens that asks for the microphone. Allow it, go back and press **Start** again.
4. Say what you want done, or type it into the field under the picture.

It asks before a press that seems to send, buy or delete something. It goes by the words on the page, and it can misunderstand you, so don't try it first where a mistake would hurt. [What it can and can't do](web/README.md#one-real-tab-the-chrome-extension) has the details.

## The model runs on another computer

Start the server there and the page here, and connect the two:

```text
ssh -L 8091:localhost:8091 <that computer>
```

Nothing else changes. Browsers allow the microphone only on `localhost` or HTTPS, so open the page from your own computer.

## Good to know

- **Keep the server to yourself.** `--host 127.0.0.1` lets only programs on the same computer reach it. Without it, it answers on every network address, so others in your network could use it.
- **`--allowed-origins`** names the page and the extension. If you serve the page from another address, put that address there. It doesn't cover everything: another website that is open in your browser may still start a live conversation with the server and use your card. So stop the server when you don't need it.
- **`max_sessions: 8`** is there because the server takes one conversation at a time by default. A second tab would be refused. After a lost connection you would be refused too, for about half a minute.
