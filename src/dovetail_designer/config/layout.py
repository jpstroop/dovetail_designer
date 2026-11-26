from typing import Annotated

from pydantic import Field

from dovetail_designer.config.custom_layout import CustomLayout
from dovetail_designer.config.even_layout import EvenLayout
from dovetail_designer.config.graduated_layout import GraduatedLayout
from dovetail_designer.config.london_layout import LondonLayout
from dovetail_designer.config.random_layout import RandomLayout

type Layout = Annotated[
    EvenLayout | GraduatedLayout | LondonLayout | RandomLayout | CustomLayout,
    Field(discriminator="type"),
]

__all__ = ["Layout"]
