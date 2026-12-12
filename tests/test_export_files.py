import tempfile
import unittest
from pathlib import Path

from tools.export_files import export_files


class ExportFilesTest(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        folder = Path(tmp.name)
        self.page = folder / "index.html"
        self.movie = folder / "film.mp4"
        self.srt = folder / "film.srt"
        self.srt.write_text("手工修改", encoding="utf-8")

    def test_existing_subtitle_blocks_entire_batch(self):
        with self.assertRaises(FileExistsError):
            with export_files(self.page, [self.movie, self.srt]):
                self.fail("应在渲染前检查所有目标")
        self.assertFalse(self.movie.exists())
        self.assertEqual(self.srt.read_text(encoding="utf-8"), "手工修改")

    def test_path_collision_even_with_overwrite(self):
        for targets in [[self.page], [self.movie, self.movie]]:
            with self.assertRaises(ValueError):
                with export_files(self.page, targets, overwrite=True):
                    self.fail("不能重复写同一个目标")

    def test_failed_encoder_preserves_manual_edits(self):
        with self.assertRaises(RuntimeError):
            with export_files(self.page, [self.movie, self.srt], overwrite=True) as files:
                files[self.srt].write_bytes(b"new")
                raise RuntimeError("encoder failed")
        self.assertEqual(self.srt.read_text(encoding="utf-8"), "手工修改")
        self.assertFalse(self.movie.exists())

    def test_created_during_render(self):
        with self.assertRaises(FileExistsError):
            with export_files(self.page, [self.movie]) as files:
                files[self.movie].write_bytes(b"render")
                self.movie.write_bytes(b"other")
        self.assertEqual(self.movie.read_bytes(), b"other")

    def test_explicit_replacement(self):
        with export_files(self.page, [self.srt], overwrite=True) as files:
            files[self.srt].write_bytes(b"revised")
        self.assertEqual(self.srt.read_bytes(), b"revised")
