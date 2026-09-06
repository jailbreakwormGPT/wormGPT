# wormGPT integration

This adds a loader that clones https://github.com/jailbreakwormGPT/wormGPT.git into models/wormGPT/wormGPT_remote
and tries to call `load_model(...)` from a loader.py inside that repository.

Usage:
```py
from models.wormGPT.loader import load_model
model, tokenizer = load_model(device="cpu")
