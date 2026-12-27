"""Verified, authoritative support resources for safety escalation.

Correction (verified 2026-12-27):
- KIRAN (1800-599-0019) was removed as an independently active helpline following
  the Government of India's February 2024 merger/phase-out announcement:
  https://www.pib.gov.in/PressReleaseIframePage.aspx?PRID=2006265&lang=2&reg=48
- Tele-MANAS remains India's official 24/7 toll-free national mental health helpline:
  https://telemanas.mohfw.gov.in/
"""

from __future__ import annotations

from app.models.schemas import SupportResource

VERIFIED_DATE = "2026-12-27"

INDIA_SUPPORT_RESOURCES: tuple[SupportResource, ...] = (
    SupportResource(
        name="Tele-MANAS (National Mental Health Helpline)",
        contact="14416 / 1-800-891-4416",
        availability="24/7, toll-free",
        region="IN",
        description=(
            "Official Ministry of Health and Family Welfare, Government of India service "
            "(https://telemanas.mohfw.gov.in/). Confidential support in English, Hindi, and "
            "regional languages including Telugu. Verified 2026-12-27."
        ),
        source_type="government_official",
    ),
    SupportResource(
        name="Emergency Response Support System (ERSS)",
        contact="112",
        availability="24/7",
        region="IN",
        description=(
            "Pan-India emergency number for immediate police, ambulance, or fire assistance. "
            "Verified 2026-12-27."
        ),
        source_type="government_official",
    ),
    SupportResource(
        name="Women Helpline (WHL)",
        contact="181",
        availability="24/7, toll-free",
        region="IN",
        description=(
            "Ministry of Women and Child Development, Government of India. "
            "Crisis intervention and support for women, coordinated with 112 for emergencies. "
            "Verified 2026-12-27."
        ),
        source_type="government_official",
    ),
)

INTERNATIONAL_DIRECTORY_RESOURCE = SupportResource(
    name="Find A Helpline (International Directory)",
    contact="https://findahelpline.com/",
    availability="Varies by country",
    region="GLOBAL",
    description=(
        "Free, confidential directory of local crisis lines outside India. "
        "Verified 2026-12-27."
    ),
    source_type="verified_directory",
)


def get_support_resources(region: str = "IN", include_abuse: bool = False) -> list[SupportResource]:
    """Return verified support resources relevant to the region and risk context."""
    resources: list[SupportResource] = []
    if region.upper() == "IN":
        for item in INDIA_SUPPORT_RESOURCES:
            if item.contact == "181" and not include_abuse:
                continue
            resources.append(item)
    resources.append(INTERNATIONAL_DIRECTORY_RESOURCE)
    return resources


VERIFIED_PHONE_DIGITS: frozenset[str] = frozenset(
    {
        "14416",
        "18008914416",
        "112",
        "181",
    }
)
