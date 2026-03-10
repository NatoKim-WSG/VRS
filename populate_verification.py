import argparse
import base64
import json
import logging
import random
import string
import sys
from pathlib import Path
from typing import Any, Dict, Iterable, Optional
from urllib import error, request

# For verification we reuse the same position-to-folder mappings
# as in the other scripts, but we only need positions 1 and 2.
FINGER_FILES: Dict[str, str] = {
    "1": "Finger/pos_1_Right_Thumb",
    "2": "Finger/pos_2_Right_Index",
}

IRIS_FILES: Dict[str, str] = {
    "1": "Iris/pos_1_Left_Eye",
    "2": "Iris/pos_2_Right_Eye",
}


def build_arg_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        description="Populate Verification_All.json with biometrics and submit to backend."
    )
    parser.add_argument(
        "--template",
        "-t",
        default="Verification_All.json",
        help="Path to the JSON template that will be populated.",
    )
    parser.add_argument(
        "--output",
        "-o",
        help="Where to write the populated JSON. Defaults to overwriting the template.",
    )
    parser.add_argument(
        "--url",
        "-u",
        dest="url",
        help="Backend endpoint such as https://host/T5CloudService/1.0/processRequest.",
    )
    parser.add_argument(
        "--skip-post",
        action="store_true",
        help="Populate the JSON but do not perform the POST request.",
    )
    parser.add_argument(
        "--base-dir",
        default="Bio_Images",
        help="Directory that contains the biometric image folders (Face, Finger, Iris).",
    )
    parser.add_argument(
        "--log-level",
        default="INFO",
        help="Logging level (DEBUG, INFO, WARNING, ...).",
    )
    parser.add_argument(
        "--probe-face-dir",
        default="Face/F",
        help="Directory (under base-dir) containing the probe face image.",
    )
    return parser


def random_like(value: Any) -> str:
    if isinstance(value, int):
        digits = max(len(str(abs(value))), 6)
        lower = 10 ** (digits - 1)
        upper = (10**digits) - 1
        return str(random.randint(lower, upper))

    if isinstance(value, str) and value:
        if value.isdigit():
            return "".join(random.choices(string.digits, k=len(value)))
        if value.isalnum():
            alphabet = string.ascii_letters + string.digits
            return "".join(random.choices(alphabet, k=len(value)))
    return "".join(random.choices(string.ascii_lowercase + string.digits, k=16))


def read_image_as_base64(path: Path) -> Optional[str]:
    if path.is_dir():
        image_patterns = ("*.jpg", "*.jpeg", "*.png", "*.bmp", "*.jp2", "*.tif", "*.tiff")
        candidates = []
        for pattern in image_patterns:
            candidates.extend(sorted(path.glob(pattern)))
        if not candidates:
            logging.error("No image files found in %s.", path)
            return None
        path = candidates[0]

    try:
        raw = path.read_bytes()
    except FileNotFoundError:
        logging.error("Missing image file: %s", path)
        return None

    payload = base64.b64encode(raw).decode("ascii")
    logging.debug(
        "Loaded image %s (%d bytes) as base64 (%d chars).",
        path.name,
        len(raw),
        len(payload),
    )
    return payload


def populate_section(
    section: Optional[Iterable[Dict[str, Any]]],
    mapping: Dict[str, str],
    base_dir: Path,
    section_name: str,
) -> None:
    if not section:
        logging.warning("Section '%s' not found or empty in template.", section_name)
        return

    for entry in section:
        pos = str(entry.get("pos"))
        filename = mapping.get(pos)
        if not filename:
            logging.debug(
                "No mapping available for %s pos=%s. Leaving existing data untouched.",
                section_name,
                pos,
            )
            continue

        data = read_image_as_base64(base_dir / filename)
        if data is None:
            continue

        entry["data"] = data
        logging.info("Updated %s pos=%s using %s.", section_name, pos, filename)


def post_payload(url: str, payload: Dict[str, Any]) -> None:
    body = json.dumps(payload).encode("utf-8")
    req = request.Request(
        url,
        data=body,
        headers={"Content-Type": "application/json", "Accept": "application/json"},
        method="POST",
    )
    try:
        with request.urlopen(req, timeout=60) as resp:
            response_text = resp.read().decode("utf-8", errors="replace")
            logging.info("POST %s -> HTTP %s", url, getattr(resp, "status", "OK"))
            logging.info("Backend response body: %s", response_text)
    except error.HTTPError as exc:
        logging.error("POST %s failed: %s %s", url, exc.code, exc.reason)
        try:
            error_body = exc.read().decode("utf-8", errors="replace")
            logging.error("Backend error body: %s", error_body)
        except Exception:
            pass
    except error.URLError as exc:
        logging.error("POST %s failed: %s", url, exc.reason)
    except TimeoutError:
        logging.error("POST %s failed: request timed out.", url)


def main() -> int:
    parser = build_arg_parser()
    args = parser.parse_args()

    logging.basicConfig(
        level=getattr(logging, args.log_level.upper(), logging.INFO),
        format="%(levelname)s | %(message)s",
    )

    template_path = Path(args.template)
    output_path = Path(args.output) if args.output else template_path
    base_dir = Path(args.base_dir)

    try:
        data = json.loads(template_path.read_text(encoding="utf-8"))
    except FileNotFoundError:
        logging.error("Template %s does not exist.", template_path)
        return 1
    except json.JSONDecodeError as exc:
        logging.error("Template %s is not valid JSON: %s", template_path, exc)
        return 1

    original_tid = data.get("tid")
    data["tid"] = random_like(original_tid)
    logging.info("Updated tid from %s to %s.", original_tid, data["tid"])

    probe_face = data.get("probeFace")
    if isinstance(probe_face, dict):
        face_dir = base_dir / args.probe_face_dir
        face_b64 = read_image_as_base64(face_dir)
        if face_b64 is not None:
            probe_face["data"] = face_b64
            logging.info("Updated probeFace using %s.", face_dir)
        else:
            logging.warning("probeFace not updated because no image could be loaded.")

    # Populate probeFingers.live_scan_plain positions 1 and 2 using the same Finger folders.
    probe_fingers = data.get("probeFingers")
    if isinstance(probe_fingers, dict):
        populate_section(
            probe_fingers.get("live_scan_plain"),
            FINGER_FILES,
            base_dir,
            "probeFingers.live_scan_plain",
        )

    # Populate probeIris positions 1 and 2 using the same Iris folders.
    probe_iris_section = data.get("probeIris")
    if isinstance(probe_iris_section, list):
        populate_section(probe_iris_section, IRIS_FILES, base_dir, "probeIris")

    output_path.write_text(json.dumps(data, indent=2), encoding="utf-8")
    logging.info("Wrote populated template to %s.", output_path)

    if args.skip_post:
        logging.info("Skipping POST because --skip-post was provided.")
        return 0

    if not args.url:
        logging.error(
            "No backend URL provided. Supply --url {url}/T5CloudService/1.0/processRequest."
        )
        return 1

    post_payload(args.url, data)
    return 0


if __name__ == "__main__":
    sys.exit(main())
