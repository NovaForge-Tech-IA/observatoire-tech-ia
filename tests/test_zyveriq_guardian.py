from datetime import datetime, timedelta, timezone

import pytest

from zyveriq_guardian import (
    ALLOWED_DURATIONS_DAYS,
    account_email_fingerprint,
    create_sanction,
    installation_fingerprint,
    is_sanction_active,
)

SECRET = "test-secret-that-is-long-enough-123456"


@pytest.mark.parametrize("days", ALLOWED_DURATIONS_DAYS)
def test_supported_sanction_durations(days):
    now = datetime(2026, 11, 29, tzinfo=timezone.utc)
    sanction = create_sanction("harassment_repeat", duration_days=days, now=now)
    assert sanction.ends_at == now + timedelta(days=days)
    assert is_sanction_active(sanction, now + timedelta(days=days - 1))


def test_two_year_sanction_expires_at_two_years():
    now = datetime(2026, 11, 29, tzinfo=timezone.utc)
    sanction = create_sanction("severe_abuse", duration_days=730, now=now)
    assert is_sanction_active(sanction, now + timedelta(days=729))
    assert not is_sanction_active(sanction, now + timedelta(days=730))


def test_permanent_sanction_has_no_end_date():
    sanction = create_sanction("credible_threat", duration_days=None, permanent=True)
    assert sanction.kind == "permanent"
    assert sanction.ends_at is None
    assert sanction.review_required


def test_invalid_duration_is_rejected():
    with pytest.raises(ValueError):
        create_sanction("spam", duration_days=800)


def test_naive_datetime_is_rejected():
    with pytest.raises(ValueError):
        create_sanction("spam", duration_days=7, now=datetime(2026, 1, 1))


def test_installation_identifier_is_hmac_and_not_raw():
    fingerprint = installation_fingerprint("random-installation-id-12345", SECRET)
    assert fingerprint != "random-installation-id-12345"
    assert fingerprint == installation_fingerprint("random-installation-id-12345", SECRET)
    assert fingerprint != installation_fingerprint("another-installation-id-123", SECRET)


def test_email_fingerprint_normalizes_case_and_spaces():
    assert account_email_fingerprint(" User@Example.com ", SECRET) == account_email_fingerprint(
        "user@example.com", SECRET
    )


def test_short_server_secret_is_rejected():
    with pytest.raises(ValueError):
        installation_fingerprint("random-installation-id-12345", "short")
