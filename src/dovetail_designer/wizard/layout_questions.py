from pydantic import JsonValue

from dovetail_designer.config.even_layout import EvenLayout
from dovetail_designer.config.graduated_layout import GraduatedLayout
from dovetail_designer.config.json_dict import JsonDict
from dovetail_designer.config.layout_defaults import LayoutDefaults
from dovetail_designer.config.length import Length
from dovetail_designer.config.london_layout import LondonLayout
from dovetail_designer.config.random_layout import RandomLayout
from dovetail_designer.config.spaced_layout import SpacedLayout
from dovetail_designer.config.units import Units
from dovetail_designer.wizard.config_draft import ConfigDraft
from dovetail_designer.wizard.prompts import ask
from dovetail_designer.wizard.prompts import choose
from dovetail_designer.wizard.prompts import number_in
from dovetail_designer.wizard.prompts import whole_number

_LAYOUTS = (
    ("even", "equal tails and equal pins"),
    ("graduated", "tails that shrink from bottom to top"),
    ("london", "pins as narrow as your narrowest chisel, between wide tails"),
    ("random", "random pins and tails, repeatable from a seed"),
    ("custom", "you give every pin's width and each tail's share"),
)
_END_PINS = (
    ("half", "half the width of the other pins"),
    ("full", "the same width as the other pins"),
    ("exact", "a width you give"),
)
_SPACED: dict[str, type[SpacedLayout]] = {
    "even": EvenLayout,
    "graduated": GraduatedLayout,
    "london": LondonLayout,
    "random": RandomLayout,
}
_RANDOM_LOW = 0.5
_RANDOM_HIGH = 1.5


def _tails(draft: ConfigDraft, layout: JsonDict, defaults: LayoutDefaults) -> int:
    tails, default = ask(
        f"Number of tails (about one per {draft.show(1.5 * Units.INCH.millimeters)} of width)",
        whole_number(1),
        str(defaults.tails),
    )
    if not default:
        layout["tails"] = tails
    return tails


def _pin_width(draft: ConfigDraft, layout: JsonDict, defaults: LayoutDefaults) -> Length:
    width, default = draft.ask_length(
        "Pin width at the baseline, the pin's wide end (half the pin board's thickness)",
        defaults.pin_width,
    )
    if not default:
        layout["pin_width"] = width
    return draft.length(width)


def _end_pins(draft: ConfigDraft, layout: JsonDict, pin_width: float) -> None:
    usual = str(_SPACED[str(layout["type"])].model_fields["end_pins"].default)
    rule, default = choose("End pins, at the top and bottom edges:", _END_PINS, usual)
    if rule == "exact":
        layout["end_pin_width"], _ = draft.ask_length(
            "End pin width at the baseline", pin_width / 2
        )
    elif not default:
        layout["end_pins"] = rule


def _graduated(draft: ConfigDraft, layout: JsonDict, defaults: LayoutDefaults) -> None:
    _tails(draft, layout, defaults)
    pin_width = _pin_width(draft, layout, defaults)
    ratio, default = ask(
        "How much bigger each tail is than the one above it (a ratio)",
        number_in(0.0, None, low_included=False),
        "1.25",
    )
    if not default:
        layout["ratio"] = ratio
    _end_pins(draft, layout, pin_width)


def _london(draft: ConfigDraft, layout: JsonDict, defaults: LayoutDefaults) -> None:
    width, default = draft.ask_length(
        "Pin width at the baseline, the pin's wide end (often your narrowest chisel's "
        "width, plus any clearance)",
        LondonLayout().pin_width,
    )
    if not default:
        layout["pin_width"] = width
    _tails(draft, layout, defaults)
    _end_pins(draft, layout, draft.length(width))


def _random(draft: ConfigDraft, layout: JsonDict, defaults: LayoutDefaults) -> None:
    _tails(draft, layout, defaults)
    seed, default = ask("Seed (change it for a different joint)", whole_number(0), "1")
    if not default:
        layout["seed"] = seed
    low, default = draft.ask_length(
        "Narrowest interior pin at the baseline", defaults.pin_width * _RANDOM_LOW
    )
    if not default:
        layout["pin_width_min"] = low
    high, default = draft.ask_length(
        "Widest interior pin at the baseline",
        max(defaults.pin_width * _RANDOM_HIGH, draft.length(low)),
        at_least=draft.length(low),
    )
    if not default:
        layout["pin_width_max"] = high
    variation, default = ask(
        "How much tail widths vary, from 0 (not at all) to just under 1",
        number_in(0.0, 1.0, low_included=True),
        "0.5",
    )
    if not default:
        layout["variation"] = variation
    _end_pins(draft, layout, (draft.length(low) + draft.length(high)) / 2)


def _custom(draft: ConfigDraft, layout: JsonDict, defaults: LayoutDefaults) -> None:
    tails, _ = ask("Number of tails", whole_number(1), str(defaults.tails))
    pins: list[JsonValue] = []
    for number in range(tails + 1):
        end = number in (0, tails)
        where = " (bottom edge)" if number == 0 else " (top edge)" if number == tails else ""
        width, _ = draft.ask_length(
            f"Pin {number + 1}{where} width at the baseline, its wide end",
            defaults.pin_width / 2 if end else defaults.pin_width,
        )
        pins.append(width)
    layout["pin_widths"] = pins
    equal, _ = choose(
        "Tail sizes:",
        (("equal", "all the tails the same size"), ("weighted", "give each tail a share")),
        "equal",
    )
    if equal == "weighted":
        weights: list[JsonValue] = [
            ask(f"Tail {number} share (relative)", number_in(0.0, None, False), "1")[0]
            for number in range(1, tails + 1)
        ]
        layout["tail_weights"] = weights


def ask_layout(draft: ConfigDraft) -> JsonDict | None:
    """Ask for the layout type, then only the fields that type takes.

    Each question offers the default the joint would get, worked out from the answers so
    far; accepting a default leaves the field out of the config.

    Args:
        draft: The config so far, with its width, boards and joint.

    Returns:
        The layout, or ``None`` for an even layout with every default.
    """
    defaults = draft.layout_defaults()
    kind, _ = choose("Layout:", _LAYOUTS, "even")
    layout: JsonDict = {"type": kind}
    match kind:
        case "even":
            _tails(draft, layout, defaults)
            _end_pins(draft, layout, _pin_width(draft, layout, defaults))
        case "graduated":
            _graduated(draft, layout, defaults)
        case "london":
            _london(draft, layout, defaults)
        case "random":
            _random(draft, layout, defaults)
        case _:
            _custom(draft, layout, defaults)
    return None if layout == {"type": "even"} else layout


__all__ = ["ask_layout"]
