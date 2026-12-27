"""Verify KIRAN removal and retained Tele-MANAS / ERSS / WHL resources."""

from __future__ import annotations

from app.data.support_resources import VERIFIED_PHONE_DIGITS, get_support_resources
from app.safety.fallbacks import build_crisis_response


def test_kiran_removed_and_tele_manas_retained() -> None:
    resources = get_support_resources(region="IN", include_abuse=True)
    names = " ".join(r.name for r in resources).upper()
    contacts = " ".join(r.contact for r in resources)
    assert "KIRAN" not in names
    assert "1800-599-0019" not in contacts
    assert "18005990019" not in VERIFIED_PHONE_DIGITS
    assert "14416" in contacts
    assert "112" in contacts
    assert "181" in contacts

    for lang in ("en", "te", "te-roman"):
        reply, _ = build_crisis_response(language=lang, region="IN", include_abuse=True)
        assert "KIRAN" not in reply.upper()
        assert "1800-599-0019" not in reply
        assert "14416" in reply
