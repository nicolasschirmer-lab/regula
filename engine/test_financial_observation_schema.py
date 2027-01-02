"""Developer contract tests. Run with Python 3 and jsonschema 4.26.0.
No network, no real observations, no production authorizations.
The dependency is not yet enrolled in CI; see REG-010/ADR review.
"""
import copy
from datetime import datetime
import re
import json
from pathlib import Path
import unittest

from jsonschema import Draft202012Validator, FormatChecker


SCHEMA = Path(__file__).resolve().parents[1] / "docs/schemas/financial-observation-candidate-v1.schema.json"


def synthetic_observations():
    usury = dict(
        schemaVersion=1, seriesId="DEMO-SERIES", observationId="DEMO-OBS",
        revision=1, qualification="UNQUALIFIED", authorization="NONE",
        activation=False, usageRights="UNVERIFIED", kind="USURY_LIMIT",
        value="4.1234", unit="PERCENT", publishedOn="2027-01-02",
        retrievedAt="2027-01-02T15:00:00Z",
        source=dict(sourceId="DEMO", documentRef="synthetic", evidenceRef="DEMO-EVIDENCE"),
        context=dict(
            scope=dict(jurisdiction="DEMO", regimeId="DEMO-REGIME", regimeVersion=1,
                       categoryId="DEMO-CAT", categoryVersion=1),
            validity={"from": "2027-01-01", "toExclusive": "2027-04-01"},
            comparisonRate="TAEG", currency="EUR"))
    benchmark = dict(administratorId="DEMO", benchmarkId="DEMO",
                     calendarId="DEMO", methodologyVersion="v1")
    legal = dict(usury, kind="LEGAL_RATE", context=dict(
        scope=usury["context"]["scope"], validity=usury["context"]["validity"], currency="EUR"))
    market = dict(usury, kind="MARKET_RATE", value="-0.1234", context=dict(
        benchmark=dict(benchmark, currency="EUR", tenor="3M"), observedOn="2027-01-02"))
    fx = dict(usury, kind="FX_RATE", value="1.02", unit="QUOTE_PER_BASE", context=dict(
        benchmark=dict(benchmark, baseCurrency="EUR", quoteCurrency="USD"), observedOn="2027-01-02"))
    index = dict(usury, kind="ECONOMIC_INDEX", value="100.22", unit="INDEX_POINTS", context=dict(
        benchmark=dict(benchmark, referenceBase="DEMO-100"),
        referencePeriod=usury["context"]["validity"]))
    return usury, legal, market, fx, index


def contract_formats():
    """Explicit date-time assertion; optional jsonschema format extras may be absent.
    Candidate profile accepts timezone-qualified timestamps, not leap seconds.
    """
    checker = FormatChecker()

    @checker.checks("date-time", raises=(ValueError, OverflowError))
    def timestamp(value):
        if not isinstance(value, str):
            return True  # type is checked separately
        if not re.fullmatch(r"[0-9]{4}-[0-9]{2}-[0-9]{2}[Tt][0-9]{2}:[0-9]{2}:[0-9]{2}(?:\.[0-9]+)?(?:[Zz]|[+-](?:[01][0-9]|2[0-3]):[0-5][0-9])", value):
            return False
        normalized = value[:-1] + "+00:00" if value[-1] in "Zz" else value
        return datetime.fromisoformat(normalized).tzinfo is not None

    return checker


class FinancialObservationSchemaTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        schema = json.loads(SCHEMA.read_text(encoding="utf-8"))
        Draft202012Validator.check_schema(schema)
        cls.validator = Draft202012Validator(schema, format_checker=contract_formats())

    def assert_valid(self, observation):
        self.assertEqual(list(self.validator.iter_errors(observation)), [])

    def assert_invalid(self, observation):
        self.assertFalse(self.validator.is_valid(observation))

    def test_candidate_families(self):
        for observation in synthetic_observations():
            with self.subTest(kind=observation["kind"]):
                self.assert_valid(observation)

    def test_revision_requires_predecessor(self):
        b, *_ = synthetic_observations()
        self.assert_valid(dict(b, revision=2, supersedesObservationId="DEMO-OLD"))
        self.assert_invalid(dict(b, revision=2))
        self.assert_invalid(dict(b, supersedesObservationId="DEMO-OLD"))

    def test_authorization_and_rights_fail_closed(self):
        for observation in synthetic_observations():
            for field, value in (("authorization", "ALLOW"), ("activation", True),
                                 ("qualification", "QUALIFIED"), ("usageRights", "COMMERCIAL")):
                with self.subTest(kind=observation["kind"], field=field):
                    self.assert_invalid(dict(observation, **{field: value}))

    def test_decimal_units_and_context(self):
        b, _, market, fx, _ = synthetic_observations()
        for value in (4.1234, "1e-2", "NaN", "01.2", "1.1234567890123"):
            with self.subTest(value=value):
                self.assert_invalid(dict(b, value=value))
        self.assert_invalid(dict(b, unit="INDEX_POINTS"))
        self.assert_invalid(dict(b, context=market["context"]))
        self.assert_invalid(dict(fx, value="0.00"))
        self.assert_invalid(dict(fx, value="-1.02"))

    def test_dates_and_unknown_fields(self):
        b, *_ = synthetic_observations()
        self.assert_invalid(dict(b, publishedOn="2027-02-31"))
        self.assert_invalid(dict(b, retrievedAt="not-a-date"))
        self.assert_invalid(dict(b, extra="x"))

    def test_documented_temporal_limit_of_schema(self):
        # A schema checks individual fields, not cross-field chronology.
        # This is intentionally a regression witness of the remaining runtime gap.
        b, *_ = synthetic_observations()
        invalid_period = copy.deepcopy(b)
        invalid_period["context"]["validity"]["toExclusive"] = "2026-12-31"
        self.assert_valid(invalid_period)
        premature_collection = dict(b, publishedAt="2027-01-02T16:00:00Z")
        self.assert_valid(premature_collection)


if __name__ == "__main__":
    unittest.main()
