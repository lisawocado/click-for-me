# SPDX-License-Identifier: Apache-2.0
"""The compressed Qwen3-Omni answers whole requests (system text, picture, words, sound) on a CPU, without a server.
usage: ask.py INT4_FOLDER ASKED_DIR ANSWERS_DIR [AT_ONCE]
ASKED_DIR holds one KEY.json per question: {"messages": [...], "max_tokens": n, "hint": ["a likely answer, only for speed"]}. The answer goes to ANSWERS_DIR/KEY.json.
Pictures and sound can stand in one question, and questions with the same system text are answered together.
It also guesses ahead: words that are likely to come (from the hint) are checked together in one pass. A guess is only kept when the model itself would have written it, so the answer is the same as without."""
import base64, ctypes, gc, hashlib, io, json, mmap, os, pathlib, sys, time, wave
from concurrent.futures import ThreadPoolExecutor
import numpy as np, torch, torch.nn.functional as F
from PIL import Image
from transformers import AutoConfig, AutoImageProcessor, AutoTokenizer, WhisperFeatureExtractor
from transformers.models.qwen3_omni_moe import modeling_qwen3_omni_moe as M
folder, asked, answers = map(pathlib.Path, sys.argv[1:4]); AT_ONCE = int(sys.argv[4]) if len(sys.argv) > 4 else 16; AHEAD = int(os.environ.get("AHEAD", 14)); start = time.time(); say = lambda *x: print(f"[{time.time() - start:.0f} s, {used()}]", *x, flush=True)
def used(): r = {l.split(":")[0]: int(l.split()[1]) / 1e6 for l in open("/proc/self/status") if l[:5] in ("VmRSS", "VmHWM")}; return f"{r['VmRSS']:.1f} GB, at most {r['VmHWM']:.1f}"
torch.set_num_threads(4); torch.set_grad_enabled(False); G = ctypes.CDLL(str(pathlib.Path(__file__).with_name("fast.so"))); ptr = lambda x: ctypes.c_void_p(x.data_ptr())
W = json.load(open(folder / "model.safetensors.index.json"))["weight_map"]; files = {}; KIND = {"I32": torch.int32, "F16": torch.float16, "BF16": torch.bfloat16, "F32": torch.float32}


def t(k):   # straight from the file, nothing is copied
    f = W[k]
    if f not in files:
        m_ = mmap.mmap(os.open(folder / f, os.O_RDONLY), 0, prot=mmap.PROT_READ | mmap.PROT_WRITE, flags=mmap.MAP_PRIVATE); n = int.from_bytes(m_[:8], "little"); files[f] = (m_, json.loads(m_[8:8 + n]), 8 + n)
    m_, h, at = files[f]; h = h[k]; a, b = h["data_offsets"]; d = KIND[h["dtype"]]
    return torch.frombuffer(m_, dtype=d, count=(b - a) // d.itemsize, offset=at + a).view(h["shape"])


def times(q, s, x):   # few rows: straight from the packed numbers, a small piece at a time. Many: the matrix unpacked once, for the processor's matrix unit
    x = x.contiguous(); i, o = q.shape[0] * 8, q.shape[1]
    if x.shape[0] > 40: w = torch.empty(i, o, dtype=torch.bfloat16); G.whole(ptr(q), ptr(s), i, o, ptr(w)); return torch.matmul(x.bfloat16(), w).float()
    y = torch.empty(x.shape[0], o); G.mul2(ptr(q), ptr(s), i, o, ptr(x), ctypes.c_long(x.shape[0]), ptr(y)); return y


class Shelf:
    """The experts take 15 GB. As many layers as fit stay in memory, the others are read from one file again and again, the next one while a layer is computed."""
    KINDS = ("gate_proj", "up_proj", "down_proj")
    def __init__(self, layers, in_memory, file):
        self.layers, self.n, self.file = layers, in_memory, file; w = lambda e, k: f"thinker.model.layers.0.mlp.experts.{e}.{k}"; self.shapes = [tuple(t(w(0, k) + ".qweight").shape) for k in self.KINDS]
        self.sizes = [(a * b * 4, a // 16 * b * 4) for a, b in self.shapes]; self.one = sum(map(sum, self.sizes)); self.size = -(-self.one * 128 // 4096) * 4096
        if not file.exists():
            with open(file.with_suffix(".part"), "wb") as f:
                for l in range(in_memory, layers): f.write(self.pack(l).ljust(self.size, b"\0"))
            os.rename(file.with_suffix(".part"), file)
        room = lambda n: (lambda m_: (m_.madvise(mmap.MADV_HUGEPAGE), m_)[1])(mmap.mmap(-1, n, flags=mmap.MAP_PRIVATE | mmap.MAP_ANONYMOUS)); self.memory = room(self.size * in_memory); self.turns = [room(self.size) for _ in range(2)]; self.held = {}; self.fd = os.open(file, os.O_RDONLY | os.O_DIRECT); self.pool = ThreadPoolExecutor(1)
        for l in range(in_memory): b = self.pack(l); self.memory[l * self.size:l * self.size + len(b)] = b
        for f in files.values(): f[0].madvise(mmap.MADV_DONTNEED)
    def pack(self, l): return b"".join(x.numpy().tobytes() for e in range(128) for k in self.KINDS for x in (t(f"thinker.model.layers.{l}.mlp.experts.{e}.{k}.qweight"), t(f"thinker.model.layers.{l}.mlp.experts.{e}.{k}.scales").float()))
    def fetch(self, l):
        view = memoryview(self.turns[l % 2]); at = 0
        while at < self.size: at += os.preadv(self.fd, [view[at:at + (1 << 24)]], (l - self.n) * self.size + at)
    def layer(self, l):   # a function that gives the matrices of one expert
        ahead = l + 1 if l + 1 < self.layers else self.n
        if l < self.n: buffer, base = self.memory, l * self.size
        else:
            if l not in self.held: self.held = {l: self.pool.submit(self.fetch, l)}
            self.held.pop(l).result(); buffer, base = self.turns[l % 2], 0
        if ahead >= self.n and ahead > l and ahead not in self.held: self.held = {ahead: self.pool.submit(self.fetch, ahead)}
        def expert(e):
            at, out = base + e * self.one, []
            for (a, b), (x, y) in zip(self.shapes, self.sizes): out.append((torch.frombuffer(buffer, dtype=torch.int32, count=a * b, offset=at).view(a, b), torch.frombuffer(buffer, dtype=torch.float32, count=a // 16 * b, offset=at + x).view(a // 16, b))); at += x + y
            return out
        return expert


class Experts(torch.nn.Module):
    def __init__(self, layer): super().__init__(); self.layer = layer
    def forward(self, x, idx, w):
        y = torch.zeros_like(x); expert = shelf.layer(self.layer)
        for e in idx.unique().tolist():
            tok_, pos = torch.where(idx == e); h = x[tok_]; gate, up, down = expert(e); y.index_add_(0, tok_, times(*down, F.silu(times(*gate, h)) * times(*up, h)) * w[tok_, pos, None])
        return y


c = AutoConfig.from_pretrained(folder).thinker_config; c._attn_implementation = "sdpa"; tok = AutoTokenizer.from_pretrained(folder)
with torch.device("meta"): m = M.Qwen3OmniMoeThinkerForConditionalGeneration(c)
m.eval(); model, ear, eye, lm = m.model, m.model.audio_tower, m.model.visual, m.model.language_model
eyes = AutoImageProcessor.from_pretrained(folder, size={"shortest_edge": 3136, "longest_edge": 1048576})   # as in the deploy file of the card
listen = WhisperFeatureExtractor(feature_size=128, sampling_rate=16000, hop_length=160, chunk_length=30, n_fft=400, padding_value=0.0, return_attention_mask=True, dither=0.0)
def senses():
    ear.load_state_dict({k: t("thinker.audio_tower." + k).float() for k, _ in ear.named_parameters()}, strict=False, assign=True)
    eye.load_state_dict({k: t("thinker.visual." + k).float() for k, _ in eye.named_parameters()}, strict=False, assign=True)
def tables(part):
  for name, mod in list(part.named_modules()):
    kind = type(mod).__name__
    if kind == "SinusoidsPositionEmbedding": new = M.SinusoidsPositionEmbedding(c.audio_config.max_source_positions, c.audio_config.d_model)
    elif kind == "Qwen3OmniMoeVisionRotaryEmbedding": new = M.Qwen3OmniMoeVisionRotaryEmbedding(c.vision_config)
    elif kind == "Qwen3OmniMoeThinkerTextRotaryEmbedding": new = M.Qwen3OmniMoeThinkerTextRotaryEmbedding(c.text_config)
    else: continue
    for b, v in new.named_buffers(): mod.register_buffer(b, v, persistent=False)
    for b, v in new.__dict__.items():
        if isinstance(v, torch.Tensor): setattr(mod, b, v)
def sound(url):
    with wave.open(io.BytesIO(base64.b64decode(url))) as w: assert (w.getframerate(), w.getnchannels(), w.getsampwidth()) == (16000, 1, 2); return np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32768


raw_of = lambda p: p["image_url"]["url"] if p["type"] == "image_url" else p["input_audio"]["data"]
place_of = lambda p: felt / (hashlib.sha256(raw_of(p).encode()).hexdigest()[:24] + ".pt")
def feel(p):   # what the ear or the eye makes of one part, kept on the disk
    raw, f = raw_of(p), place_of(p)
    if f.exists(): return torch.load(f)
    if p["type"] == "image_url": im = eyes(images=[Image.open(io.BytesIO(base64.b64decode(raw.split(",")[1]))).convert("RGB")], return_tensors="pt"); r = model.get_image_features(im["pixel_values"], im["image_grid_thw"]); d = dict(e=r.pooler_output[0], deep=[x[0] for x in r.deepstack_features], grid=im["image_grid_thw"][0])
    else: x = listen(sound(raw), sampling_rate=16000, padding=True, truncation=False, return_tensors="pt", return_attention_mask=True); r = model.get_audio_features(x["input_features"], feature_attention_mask=x["attention_mask"]); h = getattr(r, "last_hidden_state", r); d = dict(e=h.reshape(-1, h.shape[-1]), long=int(x["attention_mask"].sum()))
    torch.save(d, f); return d


answers.mkdir(parents=True, exist_ok=True); felt = folder.parent / "felt"; felt.mkdir(exist_ok=True); todo = {}
for f in sorted(asked.glob("*.json")):
    if not (answers / f.name).exists(): q = json.load(open(f)); todo.setdefault(q["messages"][0]["content"][:400], []).append((f.stem, q))
if not todo: say("nothing to answer"); sys.exit()
new = [p for questions in todo.values() for _, q in questions for p in q["messages"][1]["content"] if p["type"] != "text" and not place_of(p).exists()]
if new: senses(); tables(ear); tables(eye)
for p in new: feel(p)
model.audio_tower = model.visual = None; del ear, eye; gc.collect(); say("seen and heard", len(new))
for i, l in enumerate(lm.layers):
    l.mlp.experts = Experts(i)
    for p in ("q_proj", "k_proj", "v_proj", "o_proj"): delattr(l.self_attn, p)
tables(lm); lm.embed_tokens = None; lm.load_state_dict({k: t("thinker.model." + k).float() for k, _ in lm.named_parameters()}, strict=False, assign=True); words, head = t("thinker.model.embed_tokens.weight"), t("thinker.lm_head.weight"); embed = lambda x: F.embedding(x, words).float(); part_of = [head[i:i + 32768] for i in range(0, len(head), 32768)]; narrow = {f"thinker.model.layers.{i}.self_attn.{p}": (t(f"thinker.model.layers.{i}.self_attn.{p}.qweight").clone(), t(f"thinker.model.layers.{i}.self_attn.{p}.scales").float()) for i in range(len(lm.layers)) for p in ("q_proj", "k_proj", "v_proj", "o_proj")}
left = [k for k, v in list(lm.named_buffers()) + list(lm.named_parameters()) if v.is_meta]; say("loaded, missing:", left); assert not left
shelf = Shelf(len(lm.layers), int(os.environ.get("IN_MEMORY", 21)), folder.parent / f"rest-{os.environ.get('IN_MEMORY', 21)}.bin"); say("experts ready")


def choose(h):   # the likeliest word. The eight best by quick, rounded numbers, then exactly among these
    top = torch.cat([F.linear(h.bfloat16(), p) for p in part_of], -1).topk(8).indices; return top.gather(-1, (head[top].float() @ h[..., None]).squeeze(-1).argmax(-1, keepdim=True)).squeeze(-1)


class Row:   # one question, from the user's part on
    def __init__(self, key, q):
        self.key, self.most, self.said, self.done = key, q["max_tokens"], [], False; text, see, hear, grid, long = "", [], [], [], []
        for p in q["messages"][1]["content"]:
            if p["type"] == "text": text += p["text"]
            elif p["type"] == "image_url": r = feel(p); see.append(r); grid.append(r["grid"]); text += "<|vision_start|>" + "<|image_pad|>" * len(r["e"]) + "<|vision_end|>"
            else: r = feel(p); hear.append(r["e"]); long.append(r["long"]); text += "<|audio_start|>" + "<|audio_pad|>" * len(r["e"]) + "<|audio_end|>"
        x = tok(f"<|im_start|>system\n{q['messages'][0]['content']}<|im_end|>\n<|im_start|>user\n{text}<|im_end|>\n<|im_start|>assistant\n", return_tensors="pt")["input_ids"][0]; self.ids = x.tolist(); self.e = embed(x)
        self.sees, at = x == c.image_token_id, x == c.audio_token_id; assert at.sum() == sum(map(len, hear)) and self.sees.sum() == sum(len(s["e"]) for s in see)
        if see: self.e[self.sees] = torch.cat([s["e"] for s in see]).float(); self.deep = [torch.cat([s["deep"][i] for s in see]) for i in range(len(see[0]["deep"]))]
        else: self.deep = None
        if hear: self.e[at] = torch.cat(hear).float()
        whole = x[None]
        if see: self.place = m.get_rope_index(whole, image_grid_thw=torch.stack(grid), attention_mask=torch.ones_like(whole), audio_seqlens=torch.tensor(long) if long else None)[0][:, 0].long()
        else: self.place = torch.arange(whole.shape[1])[None].expand(3, -1)
        self.next = int(self.place.max()) + 1; self.tokens = whole.shape[1]; self.hint = [tok(h)["input_ids"] for h in q.get("hint", [])]
    def cut(self, n): self.e, self.sees, self.place = self.e[n:], self.sees[n:], self.place[:, n:]
    def guess(self):   # what followed the last words the last time they were written
        if not self.said: return self.hint[0][:AHEAD] if self.hint else []
        for size in (6, 3, 2):
            end = self.said[-size:]
            for h in self.hint + [self.said[:-1]]:
                for i in range(len(h) - size - 1, -1, -1):
                    if h[i:i + size] == end and len(end) == size: return h[i + size:i + size + AHEAD]
        return []


D, HK, HQ = c.text_config.head_dim, c.text_config.num_key_value_heads, c.text_config.num_attention_heads   # size of a head, heads that are read, heads that ask
def read(x, there, place, own, shared, deep=None, sees=None):
    """The text model by hand. x: rows x new words. there: which of them are real. own: per layer what each row has read. shared: per layer what all rows have in common. own["mask"]: rows x words, False is never looked at."""
    n, wide = x.shape[:2]; cos, sin = lm.rotary_emb(x, place); old = own["mask"].shape[1]; own["mask"] = torch.cat([own["mask"], there], 1); at = there.nonzero(as_tuple=True)
    first = shared[0][0].shape[1] if shared else 0; wall = own["mask"][:, None].repeat(1, wide, 1); wall[:, :, old:] &= torch.ones(wide, wide, dtype=torch.bool).tril(); wall = F.pad(wall, (first, 0), value=True).repeat_interleave(HK, 0)[:, None]   # True: may be looked at
    def part(name, h): q, s = narrow[name]; y = torch.zeros(n, wide, q.shape[1]); y[at] = times(q, s, h[at]); return y
    for i, l in enumerate(lm.layers):
        name, h = f"thinker.model.layers.{i}.self_attn.", l.input_layernorm(x); q = l.self_attn.q_norm(part(name + "q_proj", h).view(n, wide, HQ, D)).transpose(1, 2); k = l.self_attn.k_norm(part(name + "k_proj", h).view(n, wide, HK, D)).transpose(1, 2); v = part(name + "v_proj", h).view(n, wide, HK, D).transpose(1, 2)
        q, k = M.apply_rotary_pos_emb(q, k, cos, sin)
        if i in own: own[i] = [torch.cat([a, b.bfloat16()], 2) for a, b in zip(own[i], (k, v))]
        else: own[i] = [k.bfloat16(), v.bfloat16()]
        K, V = (torch.cat([shared[i][j].expand(n, -1, -1, -1), own[i][j]], 2) if shared else own[i][j] for j in (0, 1))
        out = F.scaled_dot_product_attention(q.reshape(n * HK, HQ // HK, wide, D).bfloat16(), *(y.reshape(n * HK, 1, -1, D).expand(-1, HQ // HK, -1, -1) for y in (K, V)), attn_mask=wall).float().reshape(n, HQ, wide, D)   # in small blocks, or the prompt of 16 rows needs gigabytes
        x = x + part(name + "o_proj", out.transpose(1, 2).reshape(n, wide, HQ * D)); h = l.post_attention_layernorm(x)[at][None]; y = l.mlp(h); y = y[0] if isinstance(y, tuple) else y; x[at] += y.view(-1, x.shape[-1])
        if deep is not None and i < len(deep): x[sees] += deep[i]
    return lm.norm(x)


def group(rows, shared):   # greedy, all rows at once, filled up on the left
    n, wide = len(rows), max(len(r.e) for r in rows); e = torch.zeros(n, wide, rows[0].e.shape[1]); there = torch.zeros(n, wide, dtype=torch.bool); place = torch.zeros(3, n, wide, dtype=torch.long); sees = torch.zeros(n, wide, dtype=torch.bool)
    for i, r in enumerate(rows): k = wide - len(r.e); e[i, k:] = r.e; there[i, k:] = True; place[:, i, k:] = r.place; sees[i, k:] = r.sees
    passes, last, parts = 0, [], []
    for i in range(0, n, 4):   # four prompts at a time, more need too much memory
        some = rows[i:i + 4]; mine = {"mask": torch.zeros(len(some), 0, dtype=torch.bool)}; deep = [torch.cat([r.deep[d] for r in some]).float() for d in range(len(some[0].deep))] if some[0].deep else None
        say("prompts from", i) if i else None; last.append(read(e[i:i + 4].clone(), there[i:i + 4], place[:, i:i + 4], mine, shared, deep, sees[i:i + 4])[:, -1:].clone()); parts.append(mine)
    own = {"mask": torch.cat([p.pop("mask") for p in parts])}
    for k in range(len(lm.layers)): some = [p.pop(k) for p in parts]; own[k] = [torch.cat([p[j] for p in some]) for j in (0, 1)]; del some   # layer by layer, twice everything is too much
    h = torch.cat(last); tried = [[] for _ in rows]; say(wide, "read")
    while True:
        best = choose(h); at = own["mask"].shape[1] - h.shape[1]; passes += 1
        for i, r in enumerate(rows):
            if r.done: continue
            good = 0
            while good < len(tried[i]) and tried[i][good] == int(best[i, good]): good += 1
            new = best[i, :good + 1].tolist(); own["mask"][i, at + good + 1:] = False; r.next += good
            for b in new:
                if b in (151645, 151643) or len(r.said) >= r.most: r.done = True; break
                r.said.append(b)
        if all(r.done for r in rows): return passes
        tried = [[] if r.done else r.guess() for r in rows]; wide = 1 + max(map(len, tried)); x = torch.full((n, wide), 151643); there = torch.zeros(n, wide, dtype=torch.bool); place = torch.zeros(3, n, wide, dtype=torch.long)
        for i, r in enumerate(rows):
            if r.done: continue
            row = [r.said[-1]] + tried[i]; x[i, :len(row)] = torch.tensor(row); there[i, :len(row)] = True; place[:, i] = torch.arange(wide) + r.next; r.next += 1
        h = read(embed(x), there, place, own, shared)
        if passes in (1, 2, 5, 20): say("pass", passes)


count, all_ = 0, sum(map(len, todo.values())); began = time.time()
for questions in todo.values():   # the same kind of question together
    shared = common = None
    for i in range(0, len(questions), AT_ONCE):
        rows = [Row(k, q) for k, q in questions[i:i + AT_ONCE]]; ids = [r.ids for r in rows]; same = next((j for j, x in enumerate(zip(*ids)) if len(set(x)) > 1), 0) if len(rows) > 1 else 0; same = min([same] + [int(r.sees.nonzero()[0]) for r in rows if r.sees.any()])
        if common is None or common != ids[0][:len(common)] or len(common) + 50 < same or any(x[:len(common)] != common for x in ids):
            common = ids[0][:same]; own = {"mask": torch.zeros(1, 0, dtype=torch.bool)}
            if same: read(rows[0].e[None, :same].clone(), torch.ones(1, same, dtype=torch.bool), rows[0].place[:, None, :same], own, None); shared = [[own[j][0][0], own[j][1][0]] for j in range(len(lm.layers))]; say("the first", same, "tokens are the same in all, read once")
            else: shared = None
        for r in rows: r.cut(len(common))
        passes = group(rows, shared); count += len(rows)
        for r in rows: (answers / f"{r.key}.json").write_text(json.dumps(dict(text=tok.decode(r.said), tokens=r.tokens, new=len(r.said)), ensure_ascii=False))
        say(f"{count} of {all_} answered, {passes} passes for at most {max(len(r.said) for r in rows)} words, {(time.time() - began) / count:.1f} s each")
