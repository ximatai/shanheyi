"""Stage all export files next to their destinations until rendering succeeds."""

import os
from contextlib import ExitStack, contextmanager
from pathlib import Path
from tempfile import TemporaryDirectory


@contextmanager
def export_files(page, targets, overwrite=False):
    seen = {page.resolve()}
    for target in targets:
        path = target.resolve()
        if path in seen:
            raise ValueError(f"输入或输出路径重复 {target}")
        seen.add(path)
        if target.is_dir():
            raise ValueError(f"输出不能是目录 {target}")
        if not overwrite and (target.exists() or target.is_symlink()):
            raise FileExistsError(f"目标已存在 {target}，请更换路径或显式使用 --overwrite")
    with ExitStack() as stack:
        staged = {}
        for target in targets:
            target.parent.mkdir(parents=True, exist_ok=True)
            folder = stack.enter_context(TemporaryDirectory(dir=target.parent))
            staged[target] = Path(folder) / target.name
        yield staged
        for target, source in staged.items():
            if overwrite:
                source.replace(target)
            else:
                # Fail safely if the file appeared while rendering.
                os.link(source, target)
