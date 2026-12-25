# SPDX-License-Identifier: Apache-2.0
"""Downloads the thinker of the compressed model, 19 GB. usage: get.py FOLDER"""
import json, sys
from huggingface_hub import HfApi, hf_hub_download, snapshot_download
m, r = "Intel/Qwen3-Omni-30B-A3B-Instruct-int4-AutoRound", "c3ef7bbf0b9d866866136c1d08b6314d27f7e151"
d = sys.argv[1]
i = hf_hub_download(m, "model.safetensors.index.json", revision=r, local_dir=d, token=False)
w = json.load(open(i))["weight_map"]; need = {f for k, f in w.items() if k.startswith("thinker.")}
have = {s.rfilename: s.size for s in HfApi().model_info(m, revision=r, files_metadata=True, token=False).siblings}
small = [f for f, s in have.items() if f not in set(w.values()) and (s or 0) < 5e7]
print(len(need), "of", len(set(w.values())), "weight files", sum(have[f] or 0 for f in need) / 1e9, "GB", flush=True)
snapshot_download(m, revision=r, local_dir=d, allow_patterns=sorted(need) + small, max_workers=8, token=False); print("DONE")
