#!/usr/bin/env python3
"""Print one Pecto booster pack from a Google Sheet or its CSV export.

Run `python pecto_pack.py` or pass a source: `python pecto_pack.py cards.csv`.
Use a published CSV link for anonymous access. For a private Google Sheet,
set PECTO_SHEETS_TOKEN to a Google OAuth access token with Sheets read access.
"""

import argparse
from collections import Counter
import csv
from dataclasses import dataclass
import io
import json
from math import comb
import os
from pathlib import Path
import random
import sys
from urllib.error import HTTPError, URLError
from urllib.parse import parse_qs, urlencode, urlsplit
from urllib.request import Request, urlopen

import csvLink


# Change these settings to adjust the pack.
SHEET_SOURCE = csvLink.get_csv_url()
LVL_0_SLOTS = 2
LVL_1_SLOTS = 2
LVL_0_1_FLEX_SLOTS = 2
LVL_2_SLOTS = 4
ALL_LVL_FLEX_SLOTS = 2  # Every card in these slots is a foil.
LVL_3_FOIL_CHANCE = 0.25  # Per foil slot, when both pools have cards.
DIVINE_RATE = 1 / 96  # Average number of Divine pulls per pack, across all designs.
DIVINE_RARES = ["The Moon", "Abyssal Maw", "Crow Devourer"]  # Add exact card names from the sheet, e.g. ["Card A", "Card B"].


@dataclass(frozen=True)
class Card:
    name: str
    lvl: int


def card_key(name):
    return " ".join(name.split()).casefold()


def read_rows(source):
    url = urlsplit(source)
    if url.scheme not in ("http", "https"):
        with Path(source).open(encoding="utf-8-sig", newline="") as stream:
            return list(csv.reader(stream))

    parts = url.path.strip("/").split("/")
    if url.hostname == "docs.google.com" and parts[:2] == ["spreadsheets", "d"]:
        settings = parse_qs(url.fragment)
        settings.update(parse_qs(url.query))
        gid = int(settings.get("gid", ["0"])[0])
        if len(parts) >= 4 and (parts[2] == "e" or parts[3] in ("pub", "pubhtml")):
            query = urlencode({"output": "csv", "gid": gid, "single": "true"})
            published_id = "/".join(parts[2:4]) if parts[2] == "e" else parts[2]
            source = f"https://docs.google.com/spreadsheets/d/{published_id}/pub?{query}"
        elif len(parts) >= 3:
            sheet_id = parts[2]
            token = os.environ.get("PECTO_SHEETS_TOKEN")
            if token:
                endpoint = f"https://sheets.googleapis.com/v4/spreadsheets/{sheet_id}/values:batchGetByDataFilter"
                body = {"dataFilters": [{"gridRange": {"sheetId": gid}}]}
                request = Request(
                    endpoint,
                    data=json.dumps(body).encode("utf-8"),
                    headers={"Authorization": f"Bearer {token}", "Content-Type": "application/json"},
                )
                with urlopen(request, timeout=20) as response:
                    ranges = json.load(response).get("valueRanges", [])
                return ranges[0]["valueRange"].get("values", []) if ranges else []
            query = urlencode({"format": "csv", "gid": gid})
            source = f"https://docs.google.com/spreadsheets/d/{sheet_id}/export?{query}"

    with urlopen(source, timeout=20) as response:
        if response.headers.get_content_type() == "text/html":
            raise ValueError("The source returned a web page. Use a published Google Sheets CSV link or a downloaded CSV.")
        with io.TextIOWrapper(response, encoding="utf-8-sig", newline="") as stream:
            return list(csv.reader(stream))


def read_card_pool(rows):
    header = [str(cell).strip().casefold() for cell in rows[0]] if rows else []
    if "name" not in header or "lvl" not in header:
        raise ValueError("The sheet needs name and lvl column headers in its first row.")
    name_column, lvl_column = header.index("name"), header.index("lvl")
    cards = {}
    for number, row in enumerate(rows[1:], start=2):
        if len(row) <= name_column:
            continue
        name = str(row[name_column]).strip()
        if not name:
            continue
        lvl = str(row[lvl_column]).strip() if len(row) > lvl_column else ""
        if lvl not in {"0", "1", "2", "3"}:
            raise ValueError(f"Row {number}: {name!r} needs a LVL from 0 to 3.")
        card = Card(name, int(lvl))
        key = card_key(name)
        if key in cards and cards[key].lvl != card.lvl:
            raise ValueError(f"Row {number}: repeated card {name!r} has conflicting LVLs.")
        cards.setdefault(key, card)
    return cards


def get_foil_pool_sizes(cards):
    counts = Counter(card.lvl for card in cards.values())
    for lvl, slots in ((0, LVL_0_SLOTS), (1, LVL_1_SLOTS), (2, LVL_2_SLOTS)):
        if counts[lvl] < slots:
            raise ValueError(f"There are only {counts[lvl]} distinct LVL {lvl} cards for {slots} slots.")
    low_for_flex = counts[0] - LVL_0_SLOTS + counts[1] - LVL_1_SLOTS
    if low_for_flex < LVL_0_1_FLEX_SLOTS:
        raise ValueError("There are too few remaining LVL 0–1 cards for the low-LVL flex slots.")
    low_for_foils = low_for_flex - LVL_0_1_FLEX_SLOTS + counts[2] - LVL_2_SLOTS
    return counts, low_for_flex, low_for_foils


def divine_upgrade_chances(cards):
    """Give each eligible foil the same overall pull rate across all packs."""
    for value in (LVL_0_SLOTS, LVL_1_SLOTS, LVL_0_1_FLEX_SLOTS, LVL_2_SLOTS, ALL_LVL_FLEX_SLOTS):
        if type(value) is not int or value < 0:
            raise ValueError("Slot counts must be nonnegative integers.")
    if not 0 <= LVL_3_FOIL_CHANCE <= 1 or not 0 <= DIVINE_RATE <= 1:
        raise ValueError("Foil and Divine odds must be between 0 and 1.")

    counts, low_for_flex, low_for_foils = get_foil_pool_sizes(cards)
    foil_slots = ALL_LVL_FLEX_SLOTS
    three_chance = LVL_3_FOIL_CHANCE
    if low_for_foils + counts[3] < foil_slots:
        raise ValueError("There are too few remaining distinct cards to fill the foil slots.")
    if three_chance == 0 and low_for_foils < foil_slots:
        raise ValueError("There are too few LVL 0–2 foils with LVL 3 odds set to zero.")
    if three_chance == 1 and counts[3] < foil_slots:
        raise ValueError("There are too few LVL 3 foils with LVL 3 odds set to 100%.")

    divine_keys = {card_key(name) for name in DIVINE_RARES}
    if not divine_keys or DIVINE_RATE == 0:
        return {}
    unknown = sorted(name for name in DIVINE_RARES if card_key(name) not in cards)
    if unknown:
        raise ValueError("Divine names missing from the sheet: " + ", ".join(unknown))

    # A depleted foil pool sends rolls to the other pool. The actual count is
    # the number of LVL 3 rolls clipped to the counts the two pools can supply.
    min_threes = max(0, foil_slots - low_for_foils)
    max_threes = min(foil_slots, counts[3])
    expected_threes = sum(
        min(max_threes, max(min_threes, rolls))
        * comb(foil_slots, rolls) * three_chance ** rolls
        * (1 - three_chance) ** (foil_slots - rolls)
        for rolls in range(foil_slots + 1)
    )
    fixed_slots = (LVL_0_SLOTS, LVL_1_SLOTS, LVL_2_SLOTS)
    per_design = DIVINE_RATE / len(divine_keys)
    chances = {}
    for key in sorted(divine_keys):
        card = cards[key]
        if card.lvl == 3:
            foil_appearance = expected_threes / counts[3]
        else:
            # First survive the non-foil draws, then get picked from the foil pool.
            survives_fixed = 1 - fixed_slots[card.lvl] / counts[card.lvl]
            survives_flex = 1.0
            if card.lvl < 2 and low_for_flex:
                survives_flex -= LVL_0_1_FLEX_SLOTS / low_for_flex
            foil_appearance = 0.0
            if low_for_foils:
                foil_appearance = survives_fixed * survives_flex * (foil_slots - expected_threes) / low_for_foils
        if per_design > foil_appearance:
            print(f"{card.name} cannot reach the requested Divine rate with its current foil odds.", file=sys.stderr)
        chances[key] = min(1.0, per_design / foil_appearance) if foil_appearance else 0.0
    return chances


def make_pack(cards, upgrade_chances, rng):
    remaining = dict(cards)
    pack = []
    for count, lvls in (
        (LVL_0_SLOTS, (0,)),
        (LVL_1_SLOTS, (1,)),
        (LVL_0_1_FLEX_SLOTS, (0, 1)),
        (LVL_2_SLOTS, (2,)),
    ):
        keys = [key for key, card in remaining.items() if card.lvl in lvls]
        for key in rng.sample(keys, count):
            pack.append((remaining.pop(key), ""))

    lower_foils = [key for key, card in remaining.items() if card.lvl < 3]
    lvl_3_foils = [key for key, card in remaining.items() if card.lvl == 3]
    foils = []
    for _ in range(ALL_LVL_FLEX_SLOTS):
        if rng.random() < LVL_3_FOIL_CHANCE:
            pool = lvl_3_foils or lower_foils
        else:
            pool = lower_foils or lvl_3_foils
        key = rng.choice(pool)
        pool.remove(key)
        foils.append(key)

    # Divine is a printing upgrade, so the actual card and its LVL stay the same.
    for key in foils:
        is_divine = rng.random() < upgrade_chances.get(key, 0.0)
        pack.append((remaining.pop(key), "Divine Rare" if is_divine else "Foil"))
    return pack


def main():
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("source", nargs="?", default=SHEET_SOURCE, help="Google Sheets URL or local CSV file")
    args = parser.parse_args()
    try:
        cards = read_card_pool(read_rows(args.source))
        upgrade_chances = divine_upgrade_chances(cards)
        pack = make_pack(cards, upgrade_chances, random.Random())
    except HTTPError as error:
        if error.code in (401, 403):
            parser.exit(1, "Sheet access denied. Use a published CSV link, a downloaded CSV, or PECTO_SHEETS_TOKEN.\n")
        parser.exit(1, f"Could not download the sheet: HTTP {error.code}.\n")
    except (OSError, URLError, ValueError, csv.Error) as error:
        parser.exit(1, f"Could not generate a pack: {error}\n")

    for card, printing in pack:
        suffix = f" [{printing}]" if printing else ""
        print(f"LVL {card.lvl}  {card.name}{suffix}")


if __name__ == "__main__":
    main()
