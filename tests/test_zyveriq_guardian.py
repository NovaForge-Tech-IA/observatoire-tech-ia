"""Tests standard-library du module Zyveriq Guardian."""
import unittest
from datetime import UTC, datetime, timedelta

from zyveriq_guardian import (
    ALLOWED_DURATIONS_DAYS,
    account_email_fingerprint,
    create_sanction,
    installation_fingerprint,
    is_sanction_active,
)

_KEY_MATERIAL = "x" * 40


class GuardianTests(unittest.TestCase):
    def test_supported_sanction_durations(self):
        for days in ALLOWED_DURATIONS_DAYS:
            with self.subTest(days=days):
                now = datetime(2026, 11, 29, tzinfo=UTC)
                sanction = create_sanction("harassment_repeat", duration_days=days, now=now)
                self.assertEqual(sanction.ends_at, now + timedelta(days=days))
                self.assertTrue(is_sanction_active(sanction, now + timedelta(days=days - 1)))

    def test_two_year_sanction_expires_at_two_years(self):
        now = datetime(2026, 11, 29, tzinfo=UTC)
        sanction = create_sanction("severe_abuse", duration_days=730, now=now)
        self.assertTrue(is_sanction_active(sanction, now + timedelta(days=729)))
        self.assertFalse(is_sanction_active(sanction, now + timedelta(days=730)))

    def test_permanent_sanction_has_no_end_date(self):
        sanction = create_sanction("credible_threat", duration_days=None, permanent=True)
        self.assertEqual(sanction.kind, "permanent")
        self.assertIsNone(sanction.ends_at)
        self.assertTrue(sanction.review_required)

    def test_invalid_duration_is_rejected(self):
        with self.assertRaises(ValueError):
            create_sanction("spam", duration_days=800)

    def test_naive_datetime_is_rejected(self):
        with self.assertRaises(ValueError):
            create_sanction("spam", duration_days=7, now=datetime(2026, 1, 1))

    def test_installation_identifier_is_hmac_and_not_raw(self):
        fingerprint = installation_fingerprint("random-installation-id-12345", _KEY_MATERIAL)
        self.assertNotEqual(fingerprint, "random-installation-id-12345")
        self.assertEqual(
            fingerprint,
            installation_fingerprint("random-installation-id-12345", _KEY_MATERIAL),
        )
        self.assertNotEqual(
            fingerprint,
            installation_fingerprint("another-installation-id-123", _KEY_MATERIAL),
        )

    def test_email_fingerprint_normalizes_case_and_spaces(self):
        self.assertEqual(
            account_email_fingerprint(" User@Example.com ", _KEY_MATERIAL),
            account_email_fingerprint("user@example.com", _KEY_MATERIAL),
        )

    def test_short_server_key_is_rejected(self):
        with self.assertRaises(ValueError):
            installation_fingerprint("random-installation-id-12345", "short")


if __name__ == "__main__":
    unittest.main()
