from pathlib import Path

from forgekit.cli import check, inspect, make_report


def test_inspect_counts_files(tmp_path: Path):
    (tmp_path / "hello.py").write_text("print('hi')", encoding="utf-8")
    result = inspect(tmp_path)
    assert result["file_count"] == 1
    assert result["extensions"][".py"] == 1


def test_check_flags_todo_without_modifying_file(tmp_path: Path):
    target = tmp_path / "sample.txt"
    target.write_text("TODO: review this", encoding="utf-8")
    before = target.read_text(encoding="utf-8")
    findings = check(tmp_path)
    assert findings and findings[0][1] == "TODO/FIXME à examiner"
    assert target.read_text(encoding="utf-8") == before


def test_report_warns_about_heuristic_limits(tmp_path: Path):
    report = make_report(tmp_path)
    assert "# Rapport ForgeKit" in report
    assert "revue humaine" in report
