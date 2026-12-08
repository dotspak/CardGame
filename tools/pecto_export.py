#!/usr/bin/env python3
"""Export Pecto sheets to one JSON card database. Requires Python 3.9+.

    python pecto_export.py --set set1 PectoSet1.csv --output cards.json
    python pecto_export.py --set set1 Set1.csv --set set2 Set2.csv

Each source can be a local CSV, a CSV export URL, or a Google Sheets link
that can be opened without signing in. A Google Sheets link uses its gid
when present and the default tab otherwise.
"""

import argparse
import csv
import io
import json
import re
import sys
from pathlib import Path
from tempfile import NamedTemporaryFile
from urllib.parse import parse_qs, urlencode, urlsplit
from urllib.request import urlopen


REQUIRED_COLUMNS = {
    "name", "lvl", "force", "attacker", "subtype", "keywords",
    "text", "skill", "art", "setnum",
}
ID_PART = re.compile(r"[a-z0-9][a-z0-9_-]*")


def read_csv(source):
    if not source.startswith(("http://", "https://")):
        return Path(source).read_text(encoding="utf-8-sig")

    url = urlsplit(source)
    # Turn ordinary Sheets links into CSV links. Published CSV URLs work as-is.
    sheet_path = re.match(r"^/spreadsheets/d/([A-Za-z0-9_-]{15,})(?:/|$)", url.path)
    if url.hostname == "docs.google.com" and sheet_path:
        query = parse_qs(url.query)
        fragment = parse_qs(url.fragment)
        export_params = {"format": "csv"}
        if gid := query.get("gid", fragment.get("gid")):
            export_params["gid"] = gid[0]
        if resource_key := query.get("resourcekey"):
            export_params["resourcekey"] = resource_key[0]
        source = (
            f"https://docs.google.com/spreadsheets/d/{sheet_path[1]}/export?"
            + urlencode(export_params)
        )

    with urlopen(source, timeout=30) as response:
        if response.headers.get_content_type() == "text/html":
            raise ValueError("the URL returned a web page. Download the tab as CSV and use that file.")
        return response.read().decode("utf-8-sig")


def cell(row, column):
    return (row.get(column) or "").strip()


def nonnegative_int(value, column):
    if not re.fullmatch(r"[0-9]+", value):
        raise ValueError(f"{column} must be a nonnegative integer (got {value!r})")
    return int(value)


def clean_card_text(value):
    # The sheet uses closing braces to mark the ends of styled lines.
    return re.sub(r"\}+[ \t]*(?=\n|$)", "", value).strip()


def list_cell(value, separator):
    return [part.strip() for part in value.split(separator) if part.strip()]


def convert_card(row, set_id):
    name = cell(row, "name")
    if not name:
        raise ValueError("missing card name")

    setnum = cell(row, "setnum")
    number_match = re.fullmatch(r"([0-9]+)(?:\s*/\s*[0-9]+)?", setnum)
    if not number_match or int(number_match[1]) < 1:
        raise ValueError(f"setnum must be a positive number or N/TOTAL (got {setnum!r})")
    number = int(number_match[1])

    # Optional id freezes the key independently of the collector number.
    local_id = cell(row, "id") or f"{number:03d}"
    if not ID_PART.fullmatch(local_id):
        raise ValueError(f"id must use lowercase letters, digits, underscores or hyphens (got {local_id!r})")
    if local_id.isdecimal():
        local_id = local_id.zfill(3)

    attacker = cell(row, "attacker").lower()
    if attacker not in {"", "n", "y"}:
        raise ValueError(f"attacker must be blank, y, or n (got {attacker!r})")

    return f"{set_id}:{local_id}", {
        "set": set_id,
        "number": number,
        "scenepath": cell(row, "scenepath"),
        "name": name,
        "lvl": nonnegative_int(cell(row, "lvl"), "lvl"),
        "force": nonnegative_int(cell(row, "force"), "force"),
        "canAttack": attacker != "n" or nonnegative_int(cell(row, "force"), "force") == 0,
        "types": list_cell(cell(row, "subtype").lower(), "/"),
        "keywords": list_cell(cell(row, "keywords").upper(), ","),
        "text": clean_card_text(cell(row, "text")),
        "activation": clean_card_text(cell(row, "skill")),
        "art": cell(row, "art"),
    }


def read_set(set_id, source):
    if not ID_PART.fullmatch(set_id):
        raise ValueError(f"invalid set ID {set_id!r}; use lowercase letters, digits, underscores or hyphens")
    raw_csv = read_csv(source)
    reader = csv.DictReader(io.StringIO(raw_csv, newline=None), strict=True)
    headers = [header.strip().lower() for header in reader.fieldnames or []]
    if len(headers) != len(set(headers)):
        raise ValueError(f"{set_id}: duplicate CSV column names")
    if missing := REQUIRED_COLUMNS.difference(headers):
        raise ValueError(f"{set_id}: missing CSV columns: {', '.join(sorted(missing))}")
    reader.fieldnames = headers

    cards = {}
    for row in reader:
        if None in row:
            raise ValueError(f"{set_id}, CSV line {reader.line_num}: more fields than headers")
        if not any(cell(row, column) for column in REQUIRED_COLUMNS | {"id", "scenepath"}):
            continue
        try:
            card_id, card = convert_card(row, set_id)
            if card_id in cards:
                raise ValueError(f"duplicate card ID {card_id!r}")
        except ValueError as exc:
            raise ValueError(f"{set_id}, CSV line {reader.line_num}: {exc}") from exc
        cards[card_id] = card

    if not cards:
        raise ValueError(f"{set_id}: the CSV has no cards")
    return cards


def write_database(output, cards):
    output.parent.mkdir(parents=True, exist_ok=True)
    temp_path = None
    try:
        with NamedTemporaryFile(
            mode="w", encoding="utf-8", newline="\n",
            dir=output.parent, suffix=".tmp", delete=False,
        ) as temp:
            temp_path = Path(temp.name)
            database = {"schema_version": 1, "cards": dict(sorted(cards.items()))}
            json.dump(database, temp, ensure_ascii=False, indent=2)
            temp.write("\n")
        temp_path.replace(output)
    finally:
        if temp_path is not None:
            temp_path.unlink(missing_ok=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument(
        "--set", action="append", nargs=2, required=True, metavar=("SET_ID", "CSV"),
        help="set ID and CSV file or URL (repeat for additional sets)",
    )
    parser.add_argument("--output", "-o", type=Path, default=Path("cards.json"))
    args = parser.parse_args()

    cards = {}
    sets_seen = set()
    try:
        for set_id, source in args.set:
            if set_id in sets_seen:
                raise ValueError(f"set {set_id!r} was given twice")
            cards.update(read_set(set_id, source))
            sets_seen.add(set_id)
        write_database(args.output, cards)
    except (OSError, ValueError, csv.Error) as exc:
        parser.exit(1, f"Export failed: {exc}\n")

    print(f"Exported {len(cards)} cards to {args.output}")


if __name__ == "__main__":
    main()
