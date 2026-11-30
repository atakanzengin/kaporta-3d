from pathlib import Path
import zipfile
root = Path(__file__).resolve().parent.parent
target = root / 'outputs' / 'kaporta-3d.zip'
target.parent.mkdir(parents=True, exist_ok=True)
with zipfile.ZipFile(target, 'w', zipfile.ZIP_DEFLATED) as z:
    for p in sorted((root / 'extension').rglob('*')):
        if p.is_file():
            z.write(p, 'kaporta-3d/' + p.relative_to(root / 'extension').as_posix())
print(target)
