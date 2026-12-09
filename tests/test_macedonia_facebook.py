from datetime import datetime, timezone
import json
from pathlib import Path
import sys
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
from macedonia_facebook import update_feed


class MacedoniaFacebookTest(unittest.TestCase):
    def test_only_public_page_links_and_failure_preserves_previous_feed(self):
        post = dict(id="123_456", created_time="2026-12-08T23:59:00+00:00",
                    permalink_url="https://www.facebook.com/RandonneursMacedonia/posts/456?tracking=private",
                    privacy={"value": "EVERYONE"}, message="Podaci samo u izvornom postu")
        rows = [post, dict(post, id="123_457", privacy={"value": "CUSTOM"}),
                dict(post, id="999_456"), dict(post, id="123_458", privacy={}),
                dict(post, id="123_459", permalink_url="https://www.facebook.com.other.invalid/")]
        now = datetime(2026, 12, 9, 12, tzinfo=timezone.utc)
        with TemporaryDirectory() as tmp:
            path = Path(tmp) / "hr-results.json"
            path.write_text('{"posts":[]}', encoding="utf-8")
            with patch("macedonia_facebook.fetch_posts", return_value=rows):
                update_feed(path, "123", "test-token", now)
            saved = path.read_text(encoding="utf-8")
            self.assertEqual(json.loads(saved)["macedoniaFacebook"]["posts"], [
                dict(id="123_456", date="2026-12-09",
                     url="https://www.facebook.com/RandonneursMacedonia/posts/456")])
            with patch("macedonia_facebook.fetch_posts", side_effect=TimeoutError):
                with self.assertRaises(TimeoutError):
                    update_feed(path, "123", "test-token", now)
            self.assertEqual(path.read_text(encoding="utf-8"), saved)
