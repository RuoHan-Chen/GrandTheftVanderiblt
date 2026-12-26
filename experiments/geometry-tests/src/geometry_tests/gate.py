"""Keep-only-if-better gate (Premise 2) with attempt cap."""
from __future__ import annotations

from dataclasses import dataclass


@dataclass(frozen=True)
class GateDecision:
    attempt: int
    kept: bool
    accepted: bool
    reason: str
    best_passed: int
    total_checks: int
    best_error: float


class KeepIfBetterGate:
    """Retains a revision only if it passes more checks (or ties with lower error)."""

    def __init__(self, max_attempts: int = 8) -> None:
        if max_attempts < 1:
            raise ValueError("max_attempts must be >= 1")
        self.max_attempts = max_attempts
        self.attempts = 0
        self.best_revision_id: str | None = None
        self.best_passed: int = -1
        self.best_total: int = 0
        self.best_error: float = float("inf")
        self.accepted: bool = False

    def submit(
        self,
        revision_id: str,
        passed_checks: int,
        total_checks: int,
        normalized_error: float,
    ) -> GateDecision:
        if self.attempts >= self.max_attempts:
            raise RuntimeError(f"Attempt cap ({self.max_attempts}) already reached")
        self.attempts += 1
        all_green = total_checks > 0 and passed_checks == total_checks

        improved = (
            passed_checks > self.best_passed
            or (passed_checks == self.best_passed and normalized_error < self.best_error - 1e-9)
        )
        if improved:
            self.best_revision_id = revision_id
            self.best_passed = passed_checks
            self.best_total = total_checks
            self.best_error = normalized_error
            if all_green:
                self.accepted = True
                reason = "accepted: all visible checks passed"
            else:
                reason = f"kept: improved to {passed_checks}/{total_checks} (err={normalized_error:.3f})"
        else:
            reason = (
                f"rejected: {passed_checks}/{total_checks} (err={normalized_error:.3f}) "
                f"did not beat best {self.best_passed}/{self.best_total} (err={self.best_error:.3f})"
            )

        return GateDecision(
            attempt=self.attempts,
            kept=improved,
            accepted=self.accepted,
            reason=reason,
            best_passed=self.best_passed,
            total_checks=total_checks,
            best_error=self.best_error,
        )
