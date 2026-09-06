import os
import subprocess
from pathlib import Path
import importlib.util

REPO_URL = "https://github.com/jailbreakwormGPT/wormGPT.git"
LOCAL_REPO_DIR = Path(__file__).resolve().parent / "wormGPT_remote"

def _ensure_repo_cloned():
    LOCAL_REPO_DIR.parent.mkdir(parents=True, exist_ok=True)
    if not LOCAL_REPO_DIR.exists():
        print(f"Cloning {REPO_URL} ...")
        subprocess.check_call(["git", "clone", REPO_URL, str(LOCAL_REPO_DIR)])
    return LOCAL_REPO_DIR

def _import_from_path(module_path, module_name):
    spec = importlib.util.spec_from_file_location(module_name, str(module_path))
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module

def load_model(model_name=None, device="cpu", **kwargs):
    """
    Clones the remote repo (if needed) and tries to call load_model(...) from a loader.py inside it.
    """
    repo_path = _ensure_repo_cloned()
    candidates = [
        repo_path / "loader.py",
        repo_path / "models" / "loader.py",
        repo_path / "src" / "loader.py",
    ]
    for p in candidates:
        if p.exists():
            module = _import_from_path(p, f"wormGPT_remote_{hash(str(p))}")
            if hasattr(module, "load_model"):
                return module.load_model(model_name=model_name, device=device, **kwargs)
            raise RuntimeError(f"Found loader at {p} but it has no load_model(...)")
    raise FileNotFoundError("No loader.py found in cloned repo; update this loader to point to the correct entrypoint.")
