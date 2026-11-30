import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


class RemovedCityTests(unittest.TestCase):
    def test_virtual_city_page_is_removed(self):
        self.assertFalse((ROOT / "site" / "ville-demo.html").exists())

    def test_public_dashboard_has_no_virtual_city_link(self):
        html = (ROOT / "site" / "espace.html").read_text(encoding="utf-8")
        self.assertNotIn("ville-demo.html", html)
        self.assertNotIn("Ville simulée 2D/3D", html)


if __name__ == "__main__":
    unittest.main()


class InteractiveCityRendererTests(unittest.TestCase):
    def test_public_city_page_offers_webgl_and_2d_fallback(self):
        html = (ROOT / "site" / "ville.html").read_text(encoding="utf-8")
        self.assertIn('id="city-3d"', html)
        self.assertIn('id="city-view-3d"', html)
        self.assertIn('id="city-view-2d"', html)
        self.assertIn('id="city-view-status"', html)
        self.assertIn('<svg viewBox="0 0 760 500"', html)
        self.assertIn('src="./ville-3d.js"', html)

    def test_webgl_renderer_is_local_accessible_and_has_safe_fallbacks(self):
        script = (ROOT / "site" / "ville-3d.js").read_text(encoding="utf-8")
        self.assertIn('getContext("webgl"', script)
        self.assertIn('setView("3d")', script)
        self.assertIn('setView("2d")', script)
        self.assertIn('webglcontextlost', script)
        self.assertIn('prefers-reduced-motion: reduce', script)
        self.assertIn('pointermove', script)
        self.assertIn('ArrowLeft', script)
        self.assertIn('ArrowRight', script)
        self.assertIn('gl.drawArrays(gl.TRIANGLES', script)
        self.assertNotIn("https://", script)

    def test_pwa_precaches_the_city_renderer_for_offline_use(self):
        service_worker = (ROOT / "site" / "sw.js").read_text(encoding="utf-8")
        self.assertIn('"./ville-3d.js"', service_worker)

    def test_frame_scheduler_queues_animation_without_recursive_calls(self):
        script = (ROOT / "site" / "ville-3d.js").read_text(encoding="utf-8")
        start = script.index("function scheduleDraw()")
        end = script.index("function draw(", start)
        scheduler = script[start:end]
        self.assertIn("requestAnimationFrame(draw)", scheduler)
        self.assertNotIn("scheduleDraw();", scheduler)
