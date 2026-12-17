"""Build a public-only directory. Never copies Profile.pdf or legacy screenshots."""
import argparse
import importlib.util
import shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("destination", help="New, empty output directory")
    args = parser.parse_args()
    destination = Path(args.destination).resolve()
    if destination == ROOT or ROOT in destination.parents:
        raise SystemExit("Choose a destination outside the source project.")
    if destination.exists() and any(destination.iterdir()):
        raise SystemExit("Destination is not empty. Nothing was overwritten.")
    spec = importlib.util.spec_from_file_location("public_policy", ROOT / "tools/dev_server.py")
    policy = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(policy)
    destination.mkdir(parents=True, exist_ok=True)
    for source in policy.public_files():
        relative = source.relative_to(ROOT)
        target = destination / relative
        target.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(source, target)
    print(f"Public files exported to {destination}. Profile.pdf is NOT included.")
