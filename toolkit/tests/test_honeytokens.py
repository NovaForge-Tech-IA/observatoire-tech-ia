from pathlib import Path
import runpy


def test_decoy_generator_creates_two_marked_fictional_files(tmp_path: Path):
    root = Path(__file__).resolve().parents[2]
    module = runpy.run_path(str(root / "forgekit" / "generate_decoys.py"))
    created = module["generate_decoys"](tmp_path)
    marker = module["MARKER"]
    assert len(created) == 2
    assert {path.name for path in created} == {
        "decoy-config.txt",
        "internal-decoy-note.txt",
    }
    for path in created:
        content = path.read_text(encoding="utf-8").splitlines()
        assert content
        assert all(line.startswith(marker) for line in content)
        assert "FAKE-NOT-A-SECRET" not in content[0]


def test_forgekit_flags_honeytoken_marker(tmp_path: Path):
    root = Path(__file__).resolve().parents[2]
    module = runpy.run_path(str(root / "forgekit" / "generate_decoys.py"))
    module["generate_decoys"](tmp_path)
    import sys
    sys.path.insert(0, str(root / "toolkit" / "src"))
    try:
        from forgekit.cli import check
        findings = check(tmp_path)
    finally:
        sys.path.pop(0)
    assert len(findings) >= 2
    assert all("Honeytoken détecté" in finding[1] for finding in findings)
