import unittest
from python_lumen.lut_scopes_engine import (
    aces_fitted, grade_pixel, parse_cube, sample_cube, xy_to_cct
)
from python_lumen.film_emulation import film_response, look_recipe

class ColorParityTests(unittest.TestCase):
    def test_aces_is_bounded_and_monotonic(self):
        values=[aces_fitted(i/100) for i in range(801)]
        self.assertTrue(all(0 <= v <= 1 for v in values))
        self.assertEqual(values,sorted(values))
        self.assertAlmostEqual(aces_fitted(1.0),0.8038,places=3)

    def test_d65_cct_reference(self):
        self.assertLess(abs(xy_to_cct(0.3127,0.3290)-6500),150)

    def test_grade_pixel_returns_display_rgb(self):
        result=grade_pixel([0.4,0.5,0.6],{"exposure":0.5,"contrast":1.1})
        self.assertEqual(len(result),3)
        self.assertTrue(all(0 <= v <= 1 for v in result))

    def test_identity_cube_trilinear(self):
        rows=[]
        for b in range(2):
            for g in range(2):
                for r in range(2):
                    rows.append(f"{r} {g} {b}")
        cube=parse_cube('LUT_3D_SIZE 2\n'+'\n'.join(rows))
        result=sample_cube(cube,[0.25,0.5,0.75])
        for actual,expected in zip(result,[0.25,0.5,0.75]):
            self.assertAlmostEqual(actual,expected,places=7)

    def test_film_recipe_is_honestly_labelled(self):
        recipe=look_recipe("amber-hour")
        self.assertIn("inspired",recipe["provenance"])
        for toe, shoulder, contrast in ((0.12,0.82,1.0),(0.2,0.65,1.2),(0.08,0.9,0.85)):
            values=[film_response(i/100,toe=toe,shoulder=shoulder,contrast=contrast) for i in range(101)]
            self.assertTrue(all(0.0 <= value <= 1.0 for value in values))
            self.assertEqual(values,sorted(values))

if __name__ == "__main__":
    unittest.main()
