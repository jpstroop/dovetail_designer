from dataclasses import dataclass
from dataclasses import field

from pydantic import JsonValue
from pydantic import ValidationError

from dovetail_designer.config.design import Design
from dovetail_designer.config.json_dict import JsonDict
from dovetail_designer.config.layout_defaults import LayoutDefaults
from dovetail_designer.config.length import UNITS_CONTEXT
from dovetail_designer.config.length import Length
from dovetail_designer.config.loader import problems
from dovetail_designer.config.units import Units
from dovetail_designer.errors import DovetailError
from dovetail_designer.geometry.joint_frame import JointFrame
from dovetail_designer.wizard.prompts import Answer
from dovetail_designer.wizard.prompts import ask


@dataclass(slots=True)
class ConfigDraft:
    """A config being built one answer at a time.

    Attributes:
        units: The config's units, which every length answer is read in.
        fields: The config so far, holding only what differs from the defaults, with
            lengths as the text that was typed.
    """

    units: Units
    fields: JsonDict = field(default_factory=dict)

    def design(self) -> Design:
        """Validate the config so far, defaults filling in the rest.

        Returns:
            The design.

        Raises:
            DovetailError: If the answers do not make a valid config.
        """
        try:
            return Design.model_validate(self.fields, context={UNITS_CONTEXT: self.units})
        except ValidationError as error:
            raise DovetailError("; ".join(problems(error))) from error

    def problem_with(self, key: str, value: JsonValue, fitted: bool = False) -> str | None:
        """Check whether the config would still be valid with one more field.

        Args:
            key: The field.
            value: Its value.
            fitted: Also fit the joint's layout, for fields that depend on it.

        Returns:
            What would be wrong, or ``None`` if nothing would.
        """
        trial = ConfigDraft(self.units, {**self.fields, key: value})
        try:
            design = trial.design()
            if fitted:
                JointFrame.layout(design)
        except DovetailError as error:
            return str(error)
        return None

    def layout_defaults(self) -> LayoutDefaults:
        """The tails and pin width a layout gets for any it leaves out.

        Returns:
            The defaults for the config so far.
        """
        design = self.design()
        frame = JointFrame.of(design)
        span = frame.span_end - frame.span_start
        return LayoutDefaults.of(span, design.pin_board.thickness, self.units)

    def length(self, text: str) -> Length:
        """Read a length answer in the config's units.

        Args:
            text: Text that ``ask_length`` accepted.

        Returns:
            The length.
        """
        return Length.parse(text, self.units)

    def show(self, length: float) -> str:
        """Write a length in the config's units, as text that can be typed back in.

        Args:
            length: The length, in millimeters.

        Returns:
            Text such as ``3/16"`` or ``4.8 mm``, rounded without a ``~`` mark.
        """
        return Length(length).format(self.units).removeprefix("~")

    def ask_length(
        self,
        question: str,
        default: float | None = None,
        at_least: float | None = None,
        below: tuple[float, str] | None = None,
    ) -> Answer[str]:
        """Ask for a length, checking it against limits that depend on earlier answers.

        Args:
            question: The question.
            default: Length offered as the answer, in millimeters; ``None`` makes an
                answer required.
            at_least: The smallest answer allowed, in millimeters; ``None`` allows any
                length greater than zero.
            below: The answer must be less than this many millimeters, and the reason.

        Returns:
            The text typed, and whether it was the default.
        """

        def parse(text: str) -> str:
            length = self.length(text)
            if at_least is None and length <= 0:
                raise ValueError("enter a length greater than zero")
            if at_least is not None and length < at_least:
                raise ValueError(f"enter a length of at least {self.show(at_least)}")
            if below is not None and length >= below[0]:
                raise ValueError(f"enter a length less than {self.show(below[0])}: {below[1]}")
            return text

        return ask(question, parse, None if default is None else self.show(default))


__all__ = ["ConfigDraft"]
