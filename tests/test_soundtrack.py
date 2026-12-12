import io
import tempfile
import unittest
from contextlib import redirect_stderr
from pathlib import Path

from tools.soundtrack import parse_options


class SoundtrackTest(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.dist = Path(tmp.name)
        self.movie = self.dist / "movie.mp4"
        self.movie.touch()
        self.music = self.dist / "test.wav"
        self.music.touch()

    def test_default_uses_rendered_titles(self):
        (self.dist / "guandu.wav").touch()
        (self.dist / "guandu.score.json").write_text(
            '{"story":"战役名","track":"曲名"}', encoding="utf-8"
        )
        opt = parse_options([], self.dist)
        self.assertEqual((opt.title, opt.track), ("战役名", "曲名"))
        self.assertEqual(opt.output.name, "guandu-scored.mp4")

    def test_custom_track_never_inherits_default_credits(self):
        args = ["--music", str(self.music)]
        with redirect_stderr(io.StringIO()), self.assertRaises(SystemExit):
            parse_options(args, self.dist)
        opt = parse_options(args + ["--title", "白马前奏", "--track", "序曲"], self.dist)
        self.assertEqual((opt.title, opt.track), ("白马前奏", "序曲"))
        self.assertEqual(opt.output.name, "movie-scored.mp4")

    def test_protect_existing_movie(self):
        with redirect_stderr(io.StringIO()), self.assertRaises(SystemExit):
            parse_options([
                "--music", str(self.music), "--title", "战役", "--track", "曲名",
                "--output", str(self.movie),
            ], self.dist)
