"""Procedural, clearly labelled film-response-inspired looks."""
import math

LOOKS = {
    "neutral-print": {"exposure": 0.0, "contrast": 1.0, "saturation": 1.0, "warmth": 0.0},
    "amber-hour": {"exposure": 0.08, "contrast": 1.06, "saturation": 0.94, "warmth": 0.035},
    "silver-noir": {"exposure": -0.06, "contrast": 1.18, "saturation": 0.0, "warmth": 0.0},
    "soft-negative": {"exposure": 0.05, "contrast": 0.88, "saturation": 0.9, "warmth": -0.01},
    "vivid-chrome": {"exposure": 0.0, "contrast": 1.14, "saturation": 1.2, "warmth": 0.0},
}

def film_response(value, toe=0.12, shoulder=0.82, contrast=1.0):
    """Smooth toe/shoulder response; output is normalized display-referred light."""
    x=max(0.0,float(value))
    shaped=(x/(x+toe))*(1.0+shoulder)/(1.0+shoulder*x)
    # A positive power curve preserves monotonicity while changing contrast.
    exponent=1.0/max(1e-6,float(contrast))
    return max(0.0,min(1.0,shaped**exponent))

def look_recipe(name):
    """Return a copy of a named procedural recipe, never a claim of exact film stock."""
    if name not in LOOKS:
        raise KeyError("Unknown look recipe: "+name)
    return {**LOOKS[name], "label": name.replace("-", " ").title(), "provenance": "procedural film-response-inspired"}
