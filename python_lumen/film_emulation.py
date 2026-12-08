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
    base=x/(x+max(1e-6,float(toe)))
    # Normalize the shoulder as a monotonic remap of the toe-compressed value.
    shoulder_value=max(1e-6,float(shoulder))
    shaped=base/(base+shoulder_value*(1.0-base))
    # Match the JavaScript mirror: positive powers preserve monotonicity.
    exponent=1.0/max(1e-6,float(contrast))
    return max(0.0,min(1.0,shaped**exponent))

def look_recipe(name):
    """Return a copy of a named procedural recipe, never a claim of exact film stock."""
    if name not in LOOKS:
        raise KeyError("Unknown look recipe: "+name)
    return {**LOOKS[name], "label": name.replace("-", " ").title(), "provenance": "procedural film-response-inspired"}
