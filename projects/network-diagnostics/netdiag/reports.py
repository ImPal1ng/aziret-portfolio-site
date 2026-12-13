import csv
import json


def spreadsheet_cell(value):
    if isinstance(value, str) and value.lstrip().startswith(("=", "+", "-", "@")):
        return "'" + value
    return value


def write_report(rows, json_path, csv_path):
    if json_path:
        with json_path.open("x", encoding="utf-8") as file:
            json.dump(rows, file, indent=2, ensure_ascii=False)
            file.write("\n")
    if csv_path:
        with csv_path.open("x", encoding="utf-8", newline="") as file:
            writer = csv.DictWriter(file, fieldnames=rows[0].keys())
            writer.writeheader()
            for row in rows:
                writer.writerow({key: spreadsheet_cell(json.dumps(value, ensure_ascii=False)
                                 if isinstance(value, dict) else value)
                                 for key, value in row.items()})
