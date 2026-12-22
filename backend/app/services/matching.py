import random
import uuid


class MatchingError(ValueError):
    """Raised when no valid Secret Santa derangement exists."""


def generate_derangement(
    participant_ids: list[uuid.UUID],
    excluded_pairs: set[tuple[uuid.UUID, uuid.UUID]] | None = None,
    *,
    rng: random.Random | None = None,
) -> dict[uuid.UUID, uuid.UUID]:
    """Compute a random valid assignment (giver_id -> receiver_id).

    Constraints:
    - No self-matches (giver_id != receiver_id).
    - Respects every directed exclusion (giver_id, receiver_id) in excluded_pairs.
    - Every participant gives exactly one gift and receives exactly one gift.
    """
    n = len(participant_ids)
    if n < 2:
        raise MatchingError("At least 2 participants are required to run a draw.")

    excluded = excluded_pairs or set()
    randomizer = rng if rng is not None else random.SystemRandom()

    allowed: dict[uuid.UUID, list[uuid.UUID]] = {}
    in_degree: dict[uuid.UUID, int] = {pid: 0 for pid in participant_ids}

    for giver in participant_ids:
        candidates = [
            receiver
            for receiver in participant_ids
            if receiver != giver and (giver, receiver) not in excluded
        ]
        if not candidates:
            raise MatchingError(
                "No valid matching exists: at least one participant has no eligible recipient."
            )
        randomizer.shuffle(candidates)
        allowed[giver] = candidates
        for receiver in candidates:
            in_degree[receiver] += 1

    if any(deg == 0 for deg in in_degree.values()):
        raise MatchingError(
            "No valid matching exists: at least one participant cannot be assigned to anyone."
        )

    unassigned = set(participant_ids)
    used_receivers: set[uuid.UUID] = set()
    assignment: dict[uuid.UUID, uuid.UUID] = {}

    def backtrack() -> bool:
        if not unassigned:
            return True

        # MRV heuristic: assign the giver with the fewest remaining valid receivers first
        giver = min(
            unassigned,
            key=lambda g: sum(1 for r in allowed[g] if r not in used_receivers),
        )
        candidates = [r for r in allowed[giver] if r not in used_receivers]
        if not candidates:
            return False

        unassigned.remove(giver)
        for receiver in candidates:
            assignment[giver] = receiver
            used_receivers.add(receiver)
            if backtrack():
                return True
            used_receivers.remove(receiver)
            del assignment[giver]
        unassigned.add(giver)
        return False

    if not backtrack():
        raise MatchingError(
            "No valid matching exists with the current exclusions. Please remove some exclusions and try again."
        )

    return assignment
